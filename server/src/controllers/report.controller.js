const modelReport = require('../models/report.model');
const modelPost = require('../models/post.model');
const modelUser = require('../models/users.model');
const { OK, Created } = require('../core/success.response');
const { BadRequestError } = require('../core/error.response');
const { recordAuditLog } = require('../services/auditService');
const { createAndEmitNotification } = require('../services/notificationService');

class controllerReport {
    async createReport(req, res) {
        const { id: reporterId } = req.user;
        const { reportType = 'post', postId, reportedUserId, messageContent, reason, description } = req.body;

        if (!reason) {
            throw new BadRequestError('Vui lòng chọn lý do báo cáo');
        }

        if (reportType === 'message') {
            if (!reportedUserId) throw new BadRequestError('Thiếu thông tin người dùng bị báo cáo');
            const targetUser = await modelUser.findById(reportedUserId);
            if (!targetUser) throw new BadRequestError('Không tìm thấy tài khoản bị báo cáo');

            const existingMsgRep = await modelReport.findOne({
                reportType: 'message',
                reportedUserId,
                reporterId,
                status: 'pending',
            });
            if (existingMsgRep) {
                throw new BadRequestError('Bạn đã báo cáo tin nhắn từ người dùng này và đang chờ xử lý');
            }

            const report = await modelReport.create({
                reportType: 'message',
                reportedUserId,
                messageContent: messageContent || '',
                reporterId,
                reason,
                description: description || '',
            });

            if (global.io) {
                global.io.emit('newReportPending', {
                    _id: report._id,
                    postTitle: `Tin nhắn từ ${targetUser.fullName}`,
                    reason: report.reason,
                    createdAt: report.createdAt,
                });
            }

            return new Created({
                message: 'Đã gửi báo cáo tin nhắn vi phạm tới Quản trị viên',
                metadata: report,
            }).send(res);
        }

        if (!postId) {
            throw new BadRequestError('Vui lòng chọn bài viết cần báo cáo');
        }

        const post = await modelPost.findById(postId);
        if (!post || post.isDeleted) {
            throw new BadRequestError('Không tìm thấy bài viết');
        }

        const existing = await modelReport.findOne({ reportType: 'post', postId, reporterId, status: 'pending' });
        if (existing) {
            throw new BadRequestError('Bạn đã gửi báo cáo cho bài viết này và đang chờ xử lý');
        }

        const report = await modelReport.create({
            reportType: 'post',
            postId,
            reportedUserId: post.userId,
            reporterId,
            reason,
            description: description || '',
        });

        if (global.io) {
            global.io.emit('newReportPending', {
                _id: report._id,
                postId,
                postTitle: post.title,
                reason: report.reason,
                createdAt: report.createdAt,
            });
        }

        return new Created({
            message: 'Đã gửi báo cáo vi phạm tới Quản trị viên',
            metadata: report,
        }).send(res);
    }

    async getMyReports(req, res) {
        const { id: reporterId } = req.user;
        const reports = await modelReport
            .find({ reporterId, isDeleted: { $ne: true } })
            .populate('postId', 'title location price status')
            .populate('reportedUserId', 'fullName')
            .sort({ createdAt: -1 });

        return new OK({
            message: 'Lấy kết quả báo cáo của bạn thành công',
            metadata: reports,
        }).send(res);
    }

    async getAllReports(req, res) {
        const { status } = req.query;
        const filter = { isDeleted: { $ne: true }, ...(status && status !== 'all' ? { status } : {}) };
        const reports = await modelReport
            .find(filter)
            .populate('postId', 'title location price status roomStatus visibility images username phone')
            .populate('reportedUserId', 'fullName email phone isLocked')
            .populate('reporterId', 'fullName email phone')
            .sort({ createdAt: -1 });

        return new OK({
            message: 'Lấy danh sách báo cáo thành công',
            metadata: reports,
        }).send(res);
    }

    // Mục 5: Không tự động xóa vĩnh viễn bài đăng chỉ dựa trên số lượng báo cáo; Admin xem xét & tạm ẩn/xử lý mềm
    async handleReport(req, res) {
        const { id: adminId } = req.user;
        const { reportId, action, adminNote } = req.body;

        if (!reportId || !['hide_post', 'resolve', 'dismiss'].includes(action)) {
            throw new BadRequestError('Thao tác xử lý không hợp lệ');
        }

        const report = await modelReport.findById(reportId);
        if (!report) {
            throw new BadRequestError('Không tìm thấy báo cáo');
        }

        if (action === 'hide_post' && report.postId) {
            await modelPost.findByIdAndUpdate(report.postId, { status: 'cancel', visibility: 'hidden' });
        }

        const newStatus = action === 'dismiss' ? 'dismissed' : 'resolved';
        const updated = await modelReport.findByIdAndUpdate(
            reportId,
            {
                status: newStatus,
                adminNote: adminNote || '',
                resolvedBy: adminId,
                resolvedAt: new Date(),
            },
            { new: true },
        );

        await createAndEmitNotification({
            userId: report.reporterId,
            title: 'Kết quả xử lý báo cáo vi phạm',
            content: `Báo cáo "${report.reason}" của bạn đã được Admin xử lý (${newStatus === 'resolved' ? 'Đã xử lý' : 'Đã bỏ qua'}).`,
            type: 'report',
            link: '/trang-ca-nhan?tab=my-reports',
        });

        await recordAuditLog({
            actorId: adminId,
            actorName: req.currentUser?.fullName,
            actorRole: 'admin',
            category: 'moderation',
            action: `handle_report_${action}`,
            targetType: 'report',
            targetId: reportId,
            details: `Xử lý báo cáo (${report.reason}) -> ${action}. ${adminNote || ''}`,
        });

        return new OK({
            message:
                action === 'hide_post'
                    ? 'Đã ẩn bài viết vi phạm và xử lý báo cáo'
                    : action === 'resolve'
                      ? 'Đã đánh dấu xử lý báo cáo'
                      : 'Đã bỏ qua báo cáo',
            metadata: updated,
        }).send(res);
    }
}

module.exports = new controllerReport();
