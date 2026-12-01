const modelReview = require('../models/review.model');
const modelBooking = require('../models/booking.model');
const modelPost = require('../models/post.model');
const { OK, Created } = require('../core/success.response');
const { BadRequestError } = require('../core/error.response');
const { createAndEmitNotification } = require('../services/notificationService');

class controllerReview {
    async createReview(req, res) {
        const { id: userId } = req.user;
        const { postId, rating, comment } = req.body;

        const numRating = Number(rating);
        if (!postId || !numRating || numRating < 1 || numRating > 5 || !comment?.trim()) {
            throw new BadRequestError('Vui lòng chọn số sao (1-5) và nhập nội dung đánh giá');
        }

        const post = await modelPost.findById(postId);
        if (!post || post.isDeleted) {
            throw new BadRequestError('Không tìm thấy bài viết');
        }
        if (String(post.userId) === String(userId)) {
            throw new BadRequestError('Bạn không thể tự đánh giá phòng trọ của mình');
        }

        // Mục 2: Chỉ cho phép đánh giá sau khi hoàn thành lịch hẹn xem phòng
        const completedVisit = await modelBooking.exists({
            postId,
            tenantId: userId,
            status: 'completed',
        });
        if (!completedVisit) {
            throw new BadRequestError('Bạn chỉ có thể đánh giá sau khi đã hoàn thành lịch hẹn xem phòng này');
        }

        const existing = await modelReview.findOne({ postId, userId });
        if (existing) {
            throw new BadRequestError('Bạn đã đánh giá phòng trọ này rồi');
        }

        const review = await modelReview.create({
            postId,
            userId,
            rating: numRating,
            comment: comment.trim(),
            verifiedVisit: true,
        });

        await createAndEmitNotification({
            userId: post.userId,
            title: 'Có đánh giá mới cho phòng trọ',
            content: `Phòng "${post.title}" vừa nhận đánh giá ${numRating} sao.`,
            type: 'post',
            link: `/chi-tiet-tin-dang/${postId}`,
        });

        return new Created({
            message: 'Gửi đánh giá thành công!',
            metadata: review,
        }).send(res);
    }

    async replyReview(req, res) {
        const { id: userId } = req.user;
        const { reviewId, reply } = req.body;
        if (!reviewId || !reply?.trim()) {
            throw new BadRequestError('Vui lòng nhập nội dung phản hồi');
        }

        const review = await modelReview.findById(reviewId).populate('postId', 'userId title');
        if (!review || !review.postId) {
            throw new BadRequestError('Không tìm thấy đánh giá');
        }
        if (String(review.postId.userId) !== String(userId)) {
            throw new BadRequestError('Chỉ chủ trọ sở hữu bài viết mới có quyền phản hồi đánh giá này');
        }

        const updated = await modelReview.findByIdAndUpdate(
            reviewId,
            { landlordReply: reply.trim(), repliedAt: new Date() },
            { new: true },
        );

        await createAndEmitNotification({
            userId: review.userId,
            title: 'Chủ trọ đã phản hồi đánh giá của bạn',
            content: `Chủ trọ vừa phản hồi đánh giá của bạn tại "${review.postId.title}".`,
            type: 'post',
            link: `/chi-tiet-tin-dang/${review.postId._id}`,
        });

        return new OK({
            message: 'Đã gửi phản hồi đánh giá',
            metadata: updated,
        }).send(res);
    }

    async getReviewsByPost(req, res) {
        const { postId } = req.params;
        const reviews = await modelReview
            .find({ postId })
            .populate('userId', 'fullName avatar')
            .sort({ createdAt: -1 });

        const total = reviews.length;
        const avgRating =
            total > 0 ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / total).toFixed(1)) : 0;

        return new OK({
            message: 'Lấy danh sách đánh giá thành công',
            metadata: {
                reviews,
                total,
                avgRating,
            },
        }).send(res);
    }
}

module.exports = new controllerReview();
