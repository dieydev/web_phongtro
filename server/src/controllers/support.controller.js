const fs = require('fs');
const path = require('path');
const modelSupportRequest = require('../models/supportRequest.model');
const modelRechargeUser = require('../models/RechargeUser.model');
const modelAuditLog = require('../models/auditLog.model');
const modelSiteConfig = require('../models/siteConfig.model');
const modelUser = require('../models/users.model');
const modelPost = require('../models/post.model');

const { OK, Created } = require('../core/success.response');
const { BadRequestError } = require('../core/error.response');
const { creditWallet } = require('../services/balanceService');
const { createAndEmitNotification } = require('../services/notificationService');
const { recordAuditLog } = require('../services/auditService');

const DEFAULT_CONFIGS = {
    categories: [
        { key: 'phong-tro', label: 'Phòng trọ', active: true },
        { key: 'nha-nguyen-can', label: 'Nhà nguyên căn', active: true },
        { key: 'can-ho-chung-cu', label: 'Căn hộ chung cư', active: true },
        { key: 'can-ho-mini', label: 'Căn hộ mini', active: true },
    ],
    amenities: [
        'Đầy đủ nội thất',
        'Có gác',
        'Có kệ bếp',
        'Có máy lạnh',
        'Có máy giặt',
        'Có tủ lạnh',
        'Có thang máy',
        'Không chung chủ',
        'Giờ giấc tự do',
        'Có bảo vệ 24/24',
        'Có hầm để xe',
    ],
    banners: [
        { title: 'Tìm phòng trọ nhanh chóng, minh bạch', subtitle: 'Hơn 1.000+ phòng trọ kiểm duyệt kỹ lưỡng', active: true },
        { title: 'Hỗ trợ tìm phòng thông minh bằng AI', subtitle: 'Gợi ý chính xác theo ngân sách và khu vực', active: true },
        { title: 'Đặt lịch xem phòng hoàn toàn miễn phí', subtitle: 'Nhắn tin trực tiếp với chủ trọ đã xác minh CCCD', active: true },
    ],
    terms: '1. Người thuê trọ được tìm kiếm, nhắn tin và đặt lịch xem phòng hoàn toàn miễn phí.\n2. Chỉ tài khoản Chủ trọ đã xác minh CCCD mới được nạp số dư và đăng tin cho thuê.\n3. Hệ thống không dùng ví số dư để thu tiền thuê nhà hoặc tiền cọc phòng.\n4. Mọi tin đăng vi phạm, lừa đảo hoặc sai giá thực tế sẽ bị từ chối hoặc khóa tài khoản.',
    privacy: '1. Ảnh CCCD được lưu trữ tại vùng truy cập riêng tư, chỉ chính chủ và Quản trị viên xét duyệt mới có quyền xem.\n2. Số điện thoại chủ trọ được ẩn một phần với khách vãng lai chưa đăng nhập.\n3. Người dùng có quyền gửi yêu cầu xóa tài khoản; dữ liệu đối soát tài chính được lưu giữ theo quy định.',
};

async function ensureDefaultSiteConfigs() {
    const entries = Object.entries(DEFAULT_CONFIGS);
    for (const [key, value] of entries) {
        const exists = await modelSiteConfig.findOne({ key });
        if (!exists) {
            await modelSiteConfig.create({ key, value });
        }
    }
    return modelSiteConfig.find();
}

class controllerSupport {
    async createSupportRequest(req, res) {
        const { id: userId } = req.user;
        const { type, rechargeId, amount, subject, description } = req.body;
        if (!['payment_support', 'refund', 'account_delete'].includes(type) || !subject || !description) {
            throw new BadRequestError('Vui lòng nhập đầy đủ loại yêu cầu, tiêu đề và nội dung');
        }
        if (type === 'refund' && (!amount || Number(amount) <= 0)) {
            throw new BadRequestError('Vui lòng nhập số tiền cần hoàn trả hợp lệ');
        }

        const item = await modelSupportRequest.create({
            userId,
            rechargeId: rechargeId || null,
            type,
            amount: Number(amount || 0),
            subject,
            description,
        });

        if (type === 'account_delete') {
            await modelUser.findByIdAndUpdate(userId, {
                deleteRequestStatus: 'pending',
                deleteReason: description,
            });
        }

        return new Created({
            message: 'Đã gửi yêu cầu tới Quản trị viên',
            metadata: item,
        }).send(res);
    }

    async getMySupportRequests(req, res) {
        const { id: userId } = req.user;
        const list = await modelSupportRequest
            .find({ userId })
            .populate('rechargeId', 'amount typePayment transactionRef status createdAt')
            .sort({ createdAt: -1 });
        return new OK({ message: 'Lấy danh sách yêu cầu thành công', metadata: list }).send(res);
    }

    async adminGetSupportRequests(req, res) {
        const list = await modelSupportRequest
            .find()
            .populate('userId', 'fullName email phone role balance heldBalance')
            .populate('rechargeId', 'amount typePayment transactionRef status reconcileStatus createdAt')
            .sort({ createdAt: -1 });
        return new OK({ message: 'Lấy yêu cầu hỗ trợ & hoàn tiền thành công', metadata: list }).send(res);
    }

    async adminHandleSupportRequest(req, res) {
        const { id: adminId } = req.user;
        const { requestId, action, adminNote } = req.body;
        if (!requestId || !['approved', 'rejected', 'resolved'].includes(action)) {
            throw new BadRequestError('Thao tác xử lý không hợp lệ');
        }

        const ticket = await modelSupportRequest.findById(requestId);
        if (!ticket) throw new BadRequestError('Không tìm thấy yêu cầu');
        if (ticket.status !== 'pending') throw new BadRequestError('Yêu cầu này đã được xử lý trước đó');

        if (action === 'approved' && ticket.type === 'refund' && ticket.amount > 0) {
            await creditWallet({
                userId: ticket.userId,
                amount: ticket.amount,
                rechargeId: ticket.rechargeId,
                type: 'refund',
                description: `Hoàn tiền theo chính sách (${ticket.subject})`,
            });
        }

        if (action === 'approved' && ticket.type === 'account_delete') {
            await modelUser.findByIdAndUpdate(ticket.userId, {
                deleteRequestStatus: 'approved',
                isDeleted: true,
                deletedAt: new Date(),
                isLocked: true,
                lockReason: 'Tài khoản đã được xóa theo yêu cầu người dùng',
            });
            await modelPost.updateMany(
                { userId: String(ticket.userId) },
                { visibility: 'hidden', status: 'cancel' },
            );
        }

        const updated = await modelSupportRequest.findByIdAndUpdate(
            requestId,
            {
                status: action,
                adminNote: adminNote || '',
                handledBy: adminId,
                handledAt: new Date(),
            },
            { new: true },
        );

        await createAndEmitNotification({
            userId: ticket.userId,
            title: 'Cập nhật yêu cầu hỗ trợ',
            content: `Yêu cầu "${ticket.subject}" đã được cập nhật trạng thái: ${action === 'approved' ? 'Đã chấp thuận' : action === 'rejected' ? 'Từ chối' : 'Đã xử lý'}.`,
            type: 'system',
            link: '/trang-ca-nhan?tab=recharge',
        });

        await recordAuditLog({
            actorId: adminId,
            actorName: req.currentUser?.fullName,
            actorRole: 'admin',
            category: 'support',
            action: `handle_support_${ticket.type}_${action}`,
            targetType: 'support_request',
            targetId: requestId,
            details: `${ticket.subject} (${ticket.amount || 0} VNĐ) -> ${action}. ${adminNote || ''}`,
        });

        return new OK({ message: 'Xử lý yêu cầu thành công', metadata: updated }).send(res);
    }

    async adminReconcilePayment(req, res) {
        const { id: adminId } = req.user;
        const { rechargeId, reconcileStatus, reconcileNote } = req.body;
        if (!rechargeId || !['pending', 'matched', 'mismatch'].includes(reconcileStatus)) {
            throw new BadRequestError('Thông tin đối soát không hợp lệ');
        }

        const updated = await modelRechargeUser.findByIdAndUpdate(
            rechargeId,
            { reconcileStatus, reconcileNote: reconcileNote || '' },
            { new: true },
        );
        if (!updated) throw new BadRequestError('Không tìm thấy giao dịch nạp tiền');

        await recordAuditLog({
            actorId: adminId,
            actorName: req.currentUser?.fullName,
            actorRole: 'admin',
            category: 'support',
            action: 'reconcile_payment',
            targetType: 'recharge',
            targetId: rechargeId,
            details: `Đối soát giao dịch ${updated.transactionRef || rechargeId}: ${reconcileStatus}`,
        });

        return new OK({ message: 'Cập nhật đối soát giao dịch thành công', metadata: updated }).send(res);
    }

    async getAuditLogs(req, res) {
        const { category } = req.query;
        const filter = category && category !== 'all' ? { category } : {};
        const logs = await modelAuditLog.find(filter).sort({ createdAt: -1 }).limit(150);
        return new OK({ message: 'Lấy nhật ký hoạt động thành công', metadata: logs }).send(res);
    }

    async getSiteConfig(req, res) {
        const rows = await ensureDefaultSiteConfigs();
        const configObj = {};
        rows.forEach((r) => {
            configObj[r.key] = r.value;
        });
        return new OK({ message: 'Lấy cấu hình hệ thống thành công', metadata: configObj }).send(res);
    }

    async adminUpdateSiteConfig(req, res) {
        const { id: adminId } = req.user;
        const { key, value } = req.body;
        if (!['categories', 'amenities', 'banners', 'terms', 'privacy'].includes(key)) {
            throw new BadRequestError('Khóa cấu hình không hợp lệ');
        }

        const updated = await modelSiteConfig.findOneAndUpdate(
            { key },
            { value, updatedBy: adminId },
            { upsert: true, new: true },
        );

        await recordAuditLog({
            actorId: adminId,
            actorName: req.currentUser?.fullName,
            actorRole: 'admin',
            category: 'config',
            action: `update_site_config_${key}`,
            targetType: 'site_config',
            targetId: key,
            details: `Cập nhật cấu hình hệ thống: ${key}`,
        });

        return new OK({ message: 'Cập nhật cấu hình thành công', metadata: updated }).send(res);
    }

    async adminCleanupUnusedImages(req, res) {
        const { id: adminId } = req.user;
        const imagesDir = path.join(__dirname, '../uploads/images');
        if (!fs.existsSync(imagesDir)) {
            return new OK({ message: 'Thư mục ảnh trống', metadata: { removedCount: 0 } }).send(res);
        }

        const posts = await modelPost.find().select('images');
        const users = await modelUser.find().select('avatar');
        const usedFiles = new Set();

        posts.forEach((p) => {
            (p.images || []).forEach((url) => {
                if (typeof url === 'string' && url.includes('/uploads/images/')) {
                    usedFiles.add(path.basename(url));
                }
            });
        });
        users.forEach((u) => {
            if (typeof u.avatar === 'string' && u.avatar.includes('/uploads/images/')) {
                usedFiles.add(path.basename(u.avatar));
            }
        });

        const files = fs.readdirSync(imagesDir);
        const now = Date.now();
        const oneDayMs = 24 * 60 * 60 * 1000;
        let removedCount = 0;

        for (const file of files) {
            if (usedFiles.has(file)) continue;
            const fullPath = path.join(imagesDir, file);
            const stat = fs.statSync(fullPath);
            if (now - stat.mtimeMs > oneDayMs) {
                fs.unlinkSync(fullPath);
                removedCount++;
            }
        }

        await recordAuditLog({
            actorId: adminId,
            actorName: req.currentUser?.fullName,
            actorRole: 'admin',
            category: 'config',
            action: 'cleanup_unused_images',
            targetType: 'storage',
            details: `Dọn dẹp an toàn ${removedCount} file ảnh không còn sử dụng (>24h)`,
        });

        return new OK({
            message: `Đã dọn dẹp an toàn ${removedCount} ảnh rác (chỉ xóa ảnh không gắn với bài viết/avatar và cũ hơn 24h)`,
            metadata: { removedCount, totalScanned: files.length },
        }).send(res);
    }
}

module.exports = new controllerSupport();

