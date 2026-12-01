const modelPost = require('../models/post.model');
const modelUser = require('../models/users.model');
const modelFavourite = require('../models/favourite.model');

const { OK, Created } = require('../core/success.response');
const { BadRequestError } = require('../core/error.response');
const SendMailApprove = require('../utils/SendMail/SendMailApprove');
const SendMailReject = require('../utils/SendMail/SendMailReject');
const { ensureSeedPricing } = require('./pricing.controller');
const { createAndEmitNotification } = require('../services/notificationService');
const { analyzePostRisk } = require('../utils/PostRiskAnalyzer');
const { recordAuditLog } = require('../services/auditService');
const {
    holdBalanceForPost,
    commitHeldBalance,
    releaseHeldBalance,
    chargeWalletFee,
} = require('../services/balanceService');

async function getPackagePrice(typeNews, days) {
    const list = await ensureSeedPricing();
    const matched = list.find((item) => item.typeNews === typeNews && Number(item.days) === Number(days));
    if (matched) return matched.price;
    const fallbackVip = { 3: 50000, 7: 315000, 30: 1200000 };
    const fallbackNormal = { 3: 10000, 7: 60000, 30: 1000000 };
    return typeNews === 'vip' ? fallbackVip[days] || 0 : fallbackNormal[days] || 0;
}

const PUBLIC_ACTIVE_FILTER = () => ({
    isDeleted: { $ne: true },
    visibility: { $ne: 'hidden' },
    status: 'active',
    $and: [{ $or: [{ endDate: null }, { endDate: { $gte: new Date() } }] }],
});

class controllerPosts {
    async createPost(req, res) {
        const { id } = req.user;
        const {
            title,
            description,
            price,
            images,
            category,
            area,
            username,
            phone,
            options,
            location,
            typeNews = 'normal',
            dateEnd = 7,
            availableRooms = 1,
            saveAsDraft = false,
        } = req.body;

        if (!title || !description || !price || !category || !area || !username || !phone || !location) {
            throw new BadRequestError('Vui lòng nhập đầy đủ thông tin bắt buộc');
        }
        if (!saveAsDraft && (!Array.isArray(images) || images.length === 0)) {
            throw new BadRequestError('Vui lòng tải lên ít nhất 1 hình ảnh phòng trọ');
        }

        const durationDays = [3, 7, 30].includes(Number(dateEnd)) ? Number(dateEnd) : 7;
        const packageType = typeNews === 'vip' ? 'vip' : 'normal';
        const roomsCount = Math.max(0, Number(availableRooms ?? 1));

        const postData = {
            title,
            description,
            price: Number(price),
            location,
            images: Array.isArray(images) ? images : [],
            category,
            area: Number(area),
            username,
            phone,
            options: Array.isArray(options) ? options : [],
            userId: id,
            typeNews: packageType,
            durationDays,
            availableRooms: roomsCount,
            roomStatus: roomsCount === 0 ? 'rented' : 'available',
            endDate: null,
        };

        if (saveAsDraft) {
            const draft = await modelPost.create({
                ...postData,
                status: 'inactive',
                approvalStatus: 'draft',
                visibility: 'hidden',
                heldAmount: 0,
            });
            return new Created({
                message: 'Đã lưu bản nháp bài đăng',
                metadata: draft,
            }).send(res);
        }

        const packageCost = await getPackagePrice(packageType, durationDays);
        const post = await modelPost.create({
            ...postData,
            status: 'inactive',
            approvalStatus: 'pending',
            visibility: 'visible',
            heldAmount: packageCost,
        });

        try {
            await holdBalanceForPost({
                userId: id,
                amount: packageCost,
                postId: post._id,
                description: `Tạm giữ phí đăng tin ${packageType.toUpperCase()} (${durationDays} ngày): "${title}"`,
            });
        } catch (err) {
            await modelPost.findByIdAndDelete(post._id);
            throw err;
        }

        if (global.io) {
            global.io.emit('newPostPending', {
                _id: post._id,
                title: post.title,
                username: post.username,
                category: post.category,
                price: post.price,
                createdAt: post.createdAt,
            });
        }

        return new Created({
            message: 'Đã gửi bài đăng chờ Admin duyệt (số dư phí đăng tin được tạm giữ đến khi duyệt)',
            metadata: post,
        }).send(res);
    }

    async submitDraftPost(req, res) {
        const { id: userId } = req.user;
        const { id } = req.body;
        const post = await modelPost.findById(id);
        if (!post || post.isDeleted) throw new BadRequestError('Không tìm thấy bài viết');
        if (String(post.userId) !== String(userId)) throw new BadRequestError('Bạn không có quyền thao tác bài này');
        if (post.approvalStatus !== 'draft') throw new BadRequestError('Chỉ bài nháp mới có thể gửi duyệt');
        if (!Array.isArray(post.images) || post.images.length === 0) {
            throw new BadRequestError('Vui lòng cập nhật ít nhất 1 hình ảnh trước khi gửi duyệt');
        }

        const durationDays = [3, 7, 30].includes(Number(post.durationDays)) ? Number(post.durationDays) : 7;
        const packageCost = await getPackagePrice(post.typeNews, durationDays);

        await holdBalanceForPost({
            userId,
            amount: packageCost,
            postId: post._id,
            description: `Tạm giữ phí đăng tin chờ duyệt: "${post.title}"`,
        });

        const updated = await modelPost.findByIdAndUpdate(
            id,
            {
                approvalStatus: 'pending',
                status: 'inactive',
                visibility: 'visible',
                heldAmount: packageCost,
            },
            { new: true },
        );

        if (global.io) {
            global.io.emit('newPostPending', {
                _id: updated._id,
                title: updated.title,
                username: updated.username,
                category: updated.category,
                price: updated.price,
                createdAt: updated.updatedAt,
            });
        }

        return new OK({
            message: 'Đã gửi bản nháp lên Admin xét duyệt',
            metadata: updated,
        }).send(res);
    }

    async cancelPendingPost(req, res) {
        const { id: userId } = req.user;
        const { id } = req.body;
        const post = await modelPost.findById(id);
        if (!post || post.isDeleted) throw new BadRequestError('Không tìm thấy bài viết');
        if (String(post.userId) !== String(userId)) throw new BadRequestError('Bạn không có quyền hủy bài viết này');
        if (post.approvalStatus !== 'pending' && post.status !== 'inactive') {
            throw new BadRequestError('Chỉ có thể hủy yêu cầu đối với bài đang chờ duyệt');
        }

        if (post.heldAmount > 0) {
            await releaseHeldBalance({
                userId,
                amount: post.heldAmount,
                postId: post._id,
                description: `Hoàn trả số dư tạm giữ do hủy yêu cầu duyệt: "${post.title}"`,
            });
        }

        const updated = await modelPost.findByIdAndUpdate(
            id,
            {
                approvalStatus: 'cancelled',
                status: 'cancel',
                heldAmount: 0,
            },
            { new: true },
        );

        return new OK({
            message: 'Đã hủy yêu cầu đăng tin và hoàn lại số dư tạm giữ',
            metadata: updated,
        }).send(res);
    }

    async getPosts(req, res) {
        const { category, priceRange, areaRange, typeNews, keyword, roomStatus } = req.query;

        const base = PUBLIC_ACTIVE_FILTER();
        const andConditions = [...base.$and];

        if (keyword && keyword.trim()) {
            const regex = new RegExp(keyword.trim(), 'i');
            andConditions.push({ $or: [{ title: regex }, { location: regex }] });
        }

        const filter = {
            ...base,
            $and: andConditions,
        };

        if (roomStatus && ['available', 'rented'].includes(roomStatus)) {
            filter.roomStatus = roomStatus;
        }
        if (category) filter.category = category;
        if (typeNews) filter.typeNews = typeNews;

        if (priceRange) {
            const priceConditions = {
                'duoi-1-trieu': { $lt: 1000000 },
                'tu-1-2-trieu': { $gte: 1000000, $lt: 2000000 },
                'tu-2-3-trieu': { $gte: 2000000, $lt: 3000000 },
                'tu-3-5-trieu': { $gte: 3000000, $lt: 5000000 },
                'tu-5-7-trieu': { $gte: 5000000, $lt: 7000000 },
                'tu-7-10-trieu': { $gte: 7000000, $lt: 10000000 },
                'tu-10-15-trieu': { $gte: 10000000, $lt: 15000000 },
                'tren-15-trieu': { $gte: 15000000 },
            };
            if (priceConditions[priceRange]) {
                filter.price = priceConditions[priceRange];
            }
        }

        if (areaRange) {
            const areaConditions = {
                'duoi-20': { $lt: 20 },
                'tu-20-30': { $gte: 20, $lt: 30 },
                'tu-30-50': { $gte: 30, $lt: 50 },
                'tu-50-70': { $gte: 50, $lt: 70 },
                'tu-70-90': { $gte: 70, $lt: 90 },
                'tren-90': { $gte: 90 },
            };
            if (areaConditions[areaRange]) {
                filter.area = areaConditions[areaRange];
            }
        }

        const dataPost = await modelPost.find(filter).sort({ typeNews: -1, createdAt: -1 });
        const data = await Promise.all(
            dataPost.map(async (post) => {
                const user = await modelUser.findById(post.userId).select('fullName avatar');
                return {
                    ...post.toObject(),
                    user: user ? { _id: user._id, fullName: user.fullName, avatar: user.avatar } : null,
                };
            }),
        );

        return new OK({
            message: 'Posts fetched successfully',
            metadata: data,
        }).send(res);
    }

    async getPostById(req, res) {
        const { id } = req.query;
        const postDoc = await modelPost.findById(id);
        if (!postDoc || postDoc.isDeleted) {
            throw new BadRequestError('Không tìm thấy bài viết');
        }

        const isOwner = req.user && String(postDoc.userId) === String(req.user.id);
        const isAdmin = req.currentUser && (req.currentUser.isAdmin || req.currentUser.role === 'admin');

        if (!isOwner && !isAdmin && (postDoc.status !== 'active' || postDoc.visibility === 'hidden')) {
            throw new BadRequestError('Bài viết hiện không khả dụng hoặc đang ẩn');
        }

        const data = await modelPost.findByIdAndUpdate(id, { $inc: { views: 1 } }, { new: true });
        const findUser = await modelUser.findById(data.userId);
        const findFavourite = await modelFavourite.find({ postId: id });
        const userFavourite = findFavourite.map((item) => item.userId);
        const lengthPost = await modelPost.countDocuments({ userId: data.userId, isDeleted: { $ne: true } });

        const socket = global.usersMap?.get(findUser?._id?.toString());
        const statusUser = socket ? 'Đang hoạt động' : 'Đang offline';

        const rawPhone = findUser?.phone || data?.phone || '';
        const maskedPhone = rawPhone
            ? rawPhone.length > 6
                ? `${rawPhone.slice(0, 4)}***${rawPhone.slice(-2)}`
                : `${rawPhone.slice(0, 3)}***`
            : '';

        const dataUser = {
            _id: findUser?._id,
            username: findUser?.fullName || data.username,
            avatar: findUser?.avatar,
            createdAt: findUser?.createdAt,
            phone: req.user ? rawPhone : maskedPhone,
            isPhoneHidden: !req.user,
            lengthPost,
            status: statusUser,
        };

        return new OK({
            message: 'Post fetched successfully',
            metadata: {
                data,
                dataUser,
                userFavourite,
            },
        }).send(res);
    }

    async getPostByUserId(req, res) {
        const { id } = req.user;
        const data = await modelPost.find({ userId: id, isDeleted: { $ne: true } }).sort({ createdAt: -1 });
        return new OK({
            message: 'Post fetched successfully',
            metadata: data,
        }).send(res);
    }

    async getNewPost(req, res) {
        const fiveDaysAgo = new Date();
        fiveDaysAgo.setDate(fiveDaysAgo.getDate() - 5);

        const base = PUBLIC_ACTIVE_FILTER();
        const data = await modelPost
            .find({
                ...base,
                createdAt: { $gte: fiveDaysAgo },
            })
            .sort({ createdAt: -1 })
            .limit(8);

        return new OK({
            message: 'Post fetched successfully',
            metadata: data,
        }).send(res);
    }

    async getPostVip(req, res) {
        const base = PUBLIC_ACTIVE_FILTER();
        const data = await modelPost
            .find({
                ...base,
                typeNews: 'vip',
            })
            .sort({ createdAt: -1 })
            .limit(5);
        return new OK({
            message: 'Post fetched successfully',
            metadata: data,
        }).send(res);
    }

    async updatePost(req, res) {
        const { id: userId } = req.user;
        const { id, title, description, price, area, location, category, phone, images, availableRooms } = req.body;
        if (!id) throw new BadRequestError('Thiếu ID bài viết');

        const findPost = await modelPost.findById(id);
        if (!findPost || findPost.isDeleted) throw new BadRequestError('Không tìm thấy bài viết');
        if (String(findPost.userId) !== String(userId)) {
            throw new BadRequestError('Bạn không có quyền chỉnh sửa bài viết này');
        }

        const nextApprovalStatus = findPost.approvalStatus === 'draft' ? 'draft' : 'pending';
        let nextHeldAmount = findPost.heldAmount || 0;

        // Nếu bài trước đó đã bị từ chối hoặc đã hủy (đã hoàn tiền tạm giữ), gửi duyệt lại sẽ tạm giữ phí mới
        if (
            nextApprovalStatus === 'pending' &&
            ['rejected', 'cancelled'].includes(findPost.approvalStatus) &&
            nextHeldAmount === 0
        ) {
            const days = [3, 7, 30].includes(Number(findPost.durationDays)) ? Number(findPost.durationDays) : 7;
            const fee = await getPackagePrice(findPost.typeNews, days);
            await holdBalanceForPost({
                userId,
                amount: fee,
                postId: findPost._id,
                description: `Tạm giữ lại phí duyệt bài: "${title || findPost.title}"`,
            });
            nextHeldAmount = fee;
        }

        const updatedPost = await modelPost.findByIdAndUpdate(
            id,
            {
                ...(title !== undefined && { title }),
                ...(description !== undefined && { description }),
                ...(price !== undefined && { price: Number(price) }),
                ...(area !== undefined && { area: Number(area) }),
                ...(location !== undefined && { location }),
                ...(category !== undefined && { category }),
                ...(phone !== undefined && { phone }),
                ...(images !== undefined && { images }),
                ...(availableRooms !== undefined && {
                    availableRooms: Math.max(0, Number(availableRooms)),
                    roomStatus: Number(availableRooms) === 0 ? 'rented' : 'available',
                }),
                approvalStatus: nextApprovalStatus,
                status: 'inactive',
                rejectReason: '',
                heldAmount: nextHeldAmount,
            },
            { new: true },
        );

        if (nextApprovalStatus === 'pending' && global.io) {
            global.io.emit('newPostPending', {
                _id: updatedPost._id,
                title: updatedPost.title,
                username: updatedPost.username,
                category: updatedPost.category,
                price: updatedPost.price,
                createdAt: updatedPost.updatedAt,
            });
        }

        return new OK({
            message:
                nextApprovalStatus === 'draft'
                    ? 'Đã cập nhật bản nháp'
                    : 'Cập nhật bài viết thành công, đang chờ Admin kiểm duyệt lại',
            metadata: updatedPost,
        }).send(res);
    }

    async toggleRoomStatus(req, res) {
        const { id: userId } = req.user;
        const { id, roomStatus } = req.body;
        if (!id) throw new BadRequestError('Thiếu ID bài viết');

        const findPost = await modelPost.findById(id);
        if (!findPost || findPost.isDeleted) throw new BadRequestError('Không tìm thấy bài viết');
        if (String(findPost.userId) !== String(userId)) {
            throw new BadRequestError('Bạn không có quyền cập nhật trạng thái phòng này');
        }

        const nextStatus =
            roomStatus && ['available', 'rented'].includes(roomStatus)
                ? roomStatus
                : findPost.roomStatus === 'rented'
                  ? 'available'
                  : 'rented';

        const updatedPost = await modelPost.findByIdAndUpdate(
            id,
            {
                roomStatus: nextStatus,
                availableRooms: nextStatus === 'rented' ? 0 : Math.max(1, findPost.availableRooms || 1),
            },
            { new: true },
        );
        return new OK({
            message: nextStatus === 'rented' ? 'Đã chuyển sang trạng thái Đã cho thuê' : 'Đã mở lại trạng thái Còn phòng',
            metadata: updatedPost,
        }).send(res);
    }

    async togglePostVisibility(req, res) {
        const { id: userId } = req.user;
        const { id } = req.body;
        const findPost = await modelPost.findById(id);
        if (!findPost || findPost.isDeleted) throw new BadRequestError('Không tìm thấy bài viết');
        if (String(findPost.userId) !== String(userId)) {
            throw new BadRequestError('Bạn không có quyền thay đổi hiển thị bài viết này');
        }
        if (findPost.approvalStatus !== 'approved' && findPost.status !== 'active' && findPost.visibility !== 'hidden') {
            throw new BadRequestError('Chỉ bài viết đã được duyệt mới có thể tạm ẩn hoặc hiển thị lại');
        }

        const nextVisibility = findPost.visibility === 'hidden' ? 'visible' : 'hidden';
        const updatedPost = await modelPost.findByIdAndUpdate(
            id,
            {
                visibility: nextVisibility,
                status: nextVisibility === 'visible' ? 'active' : 'inactive',
            },
            { new: true },
        );

        return new OK({
            message: nextVisibility === 'hidden' ? 'Đã tạm ẩn bài đăng' : 'Đã hiển thị lại bài đăng',
            metadata: updatedPost,
        }).send(res);
    }

    async updateAvailableRooms(req, res) {
        const { id: userId } = req.user;
        const { id, availableRooms } = req.body;
        const roomsCount = Number(availableRooms);
        if (!id || isNaN(roomsCount) || roomsCount < 0) {
            throw new BadRequestError('Số lượng phòng còn trống phải lớn hơn hoặc bằng 0');
        }

        const findPost = await modelPost.findById(id);
        if (!findPost || findPost.isDeleted) throw new BadRequestError('Không tìm thấy bài viết');
        if (String(findPost.userId) !== String(userId)) {
            throw new BadRequestError('Bạn không có quyền cập nhật bài viết này');
        }

        const updatedPost = await modelPost.findByIdAndUpdate(
            id,
            {
                availableRooms: roomsCount,
                roomStatus: roomsCount === 0 ? 'rented' : 'available',
            },
            { new: true },
        );

        return new OK({
            message: 'Cập nhật số lượng phòng còn trống thành công',
            metadata: updatedPost,
        }).send(res);
    }

    async renewPost(req, res) {
        const { id: userId } = req.user;
        const { id, days } = req.body;
        const numDays = Number(days);
        if (!id || ![3, 7, 30].includes(numDays)) {
            throw new BadRequestError('Thông tin gia hạn không hợp lệ (chọn 3, 7 hoặc 30 ngày)');
        }
        const findPost = await modelPost.findById(id);
        if (!findPost || findPost.isDeleted) throw new BadRequestError('Không tìm thấy bài viết');
        if (String(findPost.userId) !== String(userId)) {
            throw new BadRequestError('Bạn không có quyền gia hạn bài viết này');
        }
        if (findPost.approvalStatus === 'draft' || findPost.approvalStatus === 'rejected') {
            throw new BadRequestError('Bài viết chưa được duyệt hoặc đang ở bản nháp, không thể gia hạn');
        }

        const cost = await getPackagePrice(findPost.typeNews, numDays);
        await chargeWalletFee({
            userId,
            amount: cost,
            postId: findPost._id,
            type: 'renew_fee',
            description: `Gia hạn bài "${findPost.title}" thêm ${numDays} ngày`,
        });

        const now = new Date();
        const baseDate = findPost.endDate && new Date(findPost.endDate) > now ? new Date(findPost.endDate) : now;
        const newEndDate = new Date(baseDate.getTime() + numDays * 24 * 60 * 60 * 1000);
        const updatedPost = await modelPost.findByIdAndUpdate(id, { endDate: newEndDate }, { new: true });

        return new OK({
            message: `Gia hạn thêm ${numDays} ngày thành công!`,
            metadata: updatedPost,
        }).send(res);
    }

    async upgradeVipPost(req, res) {
        const { id: userId } = req.user;
        const { id, days = 7 } = req.body;
        const numDays = Number(days);
        if (!id || ![3, 7, 30].includes(numDays)) {
            throw new BadRequestError('Vui lòng chọn gói nâng cấp VIP hợp lệ (3, 7 hoặc 30 ngày)');
        }

        const findPost = await modelPost.findById(id);
        if (!findPost || findPost.isDeleted) throw new BadRequestError('Không tìm thấy bài viết');
        if (String(findPost.userId) !== String(userId)) {
            throw new BadRequestError('Bạn không có quyền nâng cấp bài viết này');
        }

        const vipCost = await getPackagePrice('vip', numDays);
        await chargeWalletFee({
            userId,
            amount: vipCost,
            postId: findPost._id,
            type: 'vip_fee',
            description: `Nâng cấp VIP (${numDays} ngày) cho bài "${findPost.title}"`,
        });

        const now = new Date();
        const minEndDate = new Date(now.getTime() + numDays * 24 * 60 * 60 * 1000);
        const nextEndDate = findPost.endDate && new Date(findPost.endDate) > minEndDate ? findPost.endDate : minEndDate;

        const updatedPost = await modelPost.findByIdAndUpdate(
            id,
            { typeNews: 'vip', endDate: nextEndDate },
            { new: true },
        );

        return new OK({
            message: `Nâng cấp lên Tin VIP (${numDays} ngày) thành công!`,
            metadata: updatedPost,
        }).send(res);
    }

    async deletePost(req, res) {
        const { id: userId } = req.user;
        const { id } = req.body;
        const findPost = await modelPost.findById(id);
        if (!findPost || findPost.isDeleted) {
            throw new BadRequestError('Không tìm thấy bài viết');
        }
        const isAdmin = req.currentUser?.isAdmin || req.currentUser?.role === 'admin';
        if (!isAdmin && String(findPost.userId) !== String(userId)) {
            throw new BadRequestError('Bạn không có quyền xóa bài viết này');
        }

        if (findPost.heldAmount > 0 && findPost.approvalStatus === 'pending') {
            await releaseHeldBalance({
                userId: findPost.userId,
                amount: findPost.heldAmount,
                postId: findPost._id,
                description: `Hoàn trả tiền tạm giữ khi xóa bài chờ duyệt: "${findPost.title}"`,
            });
        }

        // Soft delete để bảo toàn đối soát
        await modelPost.findByIdAndUpdate(id, {
            isDeleted: true,
            deletedAt: new Date(),
            status: 'cancel',
            visibility: 'hidden',
            heldAmount: 0,
        });
        await modelFavourite.deleteMany({ postId: id });
        return new OK({
            message: 'Xoá bài viết thành công',
            metadata: findPost,
        }).send(res);
    }

    async getAllPosts(req, res) {
        const { status } = req.query;
        const allPosts = await modelPost.find({ isDeleted: { $ne: true } }).sort({ createdAt: -1 });
        const filtered = status && status !== 'all' ? allPosts.filter((p) => p.status === status) : allPosts;
        const enriched = filtered.map((post) => {
            const obj = post.toObject();
            obj.riskAnalysis = analyzePostRisk(obj, allPosts);
            return obj;
        });
        return new OK({
            message: 'Posts fetched successfully',
            metadata: enriched,
        }).send(res);
    }

    async getSimilarPosts(req, res) {
        const { id } = req.params;
        const current = await modelPost.findById(id);
        if (!current || current.isDeleted) {
            return new OK({ message: 'No similar posts', metadata: [] }).send(res);
        }
        const base = PUBLIC_ACTIVE_FILTER();
        const minPrice = Math.round(Number(current.price || 0) * 0.65);
        const maxPrice = Math.round(Number(current.price || 0) * 1.35);

        const similar = await modelPost
            .find({
                ...base,
                _id: { $ne: current._id },
                roomStatus: { $ne: 'rented' },
                category: current.category,
                price: { $gte: minPrice, $lte: maxPrice },
            })
            .sort({ typeNews: -1, createdAt: -1 })
            .limit(4);

        return new OK({
            message: 'Similar posts fetched successfully',
            metadata: similar,
        }).send(res);
    }

    // Mục 5: Admin KHÔNG được tự ý sửa giá thuê hoặc thông tin thực tế của chủ trọ (chỉ điều chỉnh trạng thái kiểm duyệt/hiển thị)
    async adminUpdatePost(req, res) {
        const { id, status, visibility } = req.body;
        if (!id) throw new BadRequestError('Thiếu ID bài viết');

        const findPost = await modelPost.findById(id);
        if (!findPost || findPost.isDeleted) throw new BadRequestError('Không tìm thấy bài viết');

        const updatePayload = {};
        if (visibility && ['visible', 'hidden'].includes(visibility)) {
            updatePayload.visibility = visibility;
            updatePayload.status = visibility === 'visible' && findPost.approvalStatus === 'approved' ? 'active' : 'inactive';
        }
        if (status && ['active', 'inactive', 'cancel'].includes(status)) {
            updatePayload.status = status;
        }

        const updatedPost = await modelPost.findByIdAndUpdate(id, updatePayload, { new: true });

        await recordAuditLog({
            actorId: req.user.id,
            actorName: req.currentUser?.fullName,
            actorRole: 'admin',
            category: 'moderation',
            action: 'admin_update_post_visibility',
            targetType: 'post',
            targetId: id,
            details: `Admin cập nhật trạng thái hiển thị bài "${findPost.title}"`,
            metadata: updatePayload,
        });

        return new OK({
            message: 'Cập nhật trạng thái hiển thị bài viết thành công',
            metadata: updatedPost,
        }).send(res);
    }

    async adminDeletePost(req, res) {
        const { id } = req.body;
        const findPost = await modelPost.findById(id);
        if (!findPost || findPost.isDeleted) {
            throw new BadRequestError('Không tìm thấy bài viết');
        }
        if (findPost.heldAmount > 0 && findPost.approvalStatus === 'pending') {
            await releaseHeldBalance({
                userId: findPost.userId,
                amount: findPost.heldAmount,
                postId: findPost._id,
                description: `Hoàn trả tiền tạm giữ khi Admin gỡ bài chờ duyệt: "${findPost.title}"`,
            });
        }
        await modelPost.findByIdAndUpdate(id, {
            isDeleted: true,
            deletedAt: new Date(),
            status: 'cancel',
            visibility: 'hidden',
            heldAmount: 0,
        });

        await recordAuditLog({
            actorId: req.user.id,
            actorName: req.currentUser?.fullName,
            actorRole: 'admin',
            category: 'moderation',
            action: 'admin_soft_delete_post',
            targetType: 'post',
            targetId: id,
            details: `Admin gỡ mềm bài viết "${findPost.title}"`,
        });

        return new OK({
            message: 'Đã gỡ bài viết (Soft Delete)',
            metadata: findPost,
        }).send(res);
    }

    async approvePost(req, res) {
        const { id } = req.body;
        const findPost = await modelPost.findById(id);
        if (!findPost || findPost.isDeleted) {
            throw new BadRequestError('Không tìm thấy bài viết');
        }

        // Khấu trừ số dư tạm giữ khi bài đăng được duyệt
        if (findPost.heldAmount > 0) {
            await commitHeldBalance({
                userId: findPost.userId,
                amount: findPost.heldAmount,
                postId: findPost._id,
                description: `Khấu trừ phí đăng tin khi Admin duyệt: "${findPost.title}"`,
            });
        }

        // Thời hạn đăng tin bắt đầu từ thời điểm được duyệt
        const now = new Date();
        const durationDays = [3, 7, 30].includes(Number(findPost.durationDays)) ? Number(findPost.durationDays) : 7;
        const endDate =
            findPost.endDate && new Date(findPost.endDate) > now
                ? findPost.endDate
                : new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);

        const updatedPost = await modelPost.findByIdAndUpdate(
            id,
            {
                status: 'active',
                approvalStatus: 'approved',
                visibility: 'visible',
                approvedAt: now,
                endDate,
                heldAmount: 0,
                rejectReason: '',
            },
            { new: true },
        );

        const findUser = await modelUser.findById(findPost.userId);
        if (findUser?.email) {
            SendMailApprove(findUser.email, findPost).catch(() => {});
        }
        await createAndEmitNotification({
            userId: findPost.userId,
            title: 'Bài đăng đã được duyệt',
            content: `Bài viết "${findPost.title}" đã được Admin duyệt và bắt đầu tính thời hạn ${durationDays} ngày.`,
            type: 'post',
            link: `/chi-tiet-tin-dang/${findPost._id}`,
        });

        await recordAuditLog({
            actorId: req.user.id,
            actorName: req.currentUser?.fullName,
            actorRole: 'admin',
            category: 'moderation',
            action: 'approve_post',
            targetType: 'post',
            targetId: id,
            details: `Duyệt bài "${findPost.title}" (khấu trừ ${findPost.heldAmount || 0} VNĐ)`,
        });

        return new OK({
            message: 'Duyệt bài viết thành công',
            metadata: updatedPost,
        }).send(res);
    }

    async rejectPost(req, res) {
        const { id, reason } = req.body;
        const findPost = await modelPost.findById(id);
        if (!findPost || findPost.isDeleted) {
            throw new BadRequestError('Không tìm thấy bài viết');
        }

        // Giải phóng số dư tạm giữ về ví chủ trọ
        if (findPost.heldAmount > 0) {
            await releaseHeldBalance({
                userId: findPost.userId,
                amount: findPost.heldAmount,
                postId: findPost._id,
                description: `Hoàn trả số dư tạm giữ do bài bị từ chối: "${findPost.title}"`,
            });
        }

        const updatedPost = await modelPost.findByIdAndUpdate(
            id,
            {
                status: 'cancel',
                approvalStatus: 'rejected',
                rejectReason: reason || 'Không đạt tiêu chuẩn kiểm duyệt',
                heldAmount: 0,
            },
            { new: true },
        );

        const findUser = await modelUser.findById(findPost.userId);
        if (findUser?.email) {
            SendMailReject(findUser.email, findPost, reason).catch(() => {});
        }
        await createAndEmitNotification({
            userId: findPost.userId,
            title: 'Bài đăng bị từ chối',
            content: `Bài viết "${findPost.title}" đã bị từ chối${reason ? ` (${reason})` : ''}. Phí tạm giữ đã được hoàn lại vào ví.`,
            type: 'post',
            link: '/trang-ca-nhan?tab=posts',
        });

        await recordAuditLog({
            actorId: req.user.id,
            actorName: req.currentUser?.fullName,
            actorRole: 'admin',
            category: 'moderation',
            action: 'reject_post',
            targetType: 'post',
            targetId: id,
            details: `Từ chối bài "${findPost.title}" — Lý do: ${reason || 'Không có'}`,
        });

        return new OK({
            message: 'Từ chối bài viết thành công (đã hoàn tiền tạm giữ cho chủ trọ)',
            metadata: updatedPost,
        }).send(res);
    }

    async postSuggest(req, res) {
        const base = PUBLIC_ACTIVE_FILTER();
        const findUser = req.user?.id ? await modelUser.findById(req.user.id) : null;
        const address = findUser?.address;

        if (address) {
            const addressParts = address.split(',');
            const districtCity = addressParts.slice(-2).join(',').trim();

            const data = await modelPost.find({
                ...base,
                location: { $regex: new RegExp(districtCity, 'i') },
            });

            return new OK({
                message: 'Post fetched successfully',
                metadata: data.length
                    ? data
                    : await modelPost.find(base).sort({ createdAt: -1 }).limit(8),
            }).send(res);
        } else {
            const data = await modelPost.find(base).sort({ createdAt: -1 }).limit(8);
            return new OK({
                message: 'Post fetched successfully',
                metadata: data,
            }).send(res);
        }
    }
}

module.exports = new controllerPosts();
