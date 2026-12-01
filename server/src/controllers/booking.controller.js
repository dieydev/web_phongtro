const modelBooking = require('../models/booking.model');
const modelPost = require('../models/post.model');
const { OK, Created } = require('../core/success.response');
const { BadRequestError } = require('../core/error.response');
const { createAndEmitNotification } = require('../services/notificationService');
const dayjs = require('dayjs');

async function hasSlotConflict({ postId, landlordId, visitDate, timeSlot, excludeBookingId = null }) {
    const startOfDay = dayjs(visitDate).startOf('day').toDate();
    const endOfDay = dayjs(visitDate).endOf('day').toDate();

    const query = {
        landlordId,
        visitDate: { $gte: startOfDay, $lte: endOfDay },
        timeSlot,
        status: { $in: ['pending', 'confirmed'] },
        ...(excludeBookingId ? { _id: { $ne: excludeBookingId } } : {}),
    };
    const conflict = await modelBooking.findOne(query);
    return conflict;
}

class controllerBooking {
    async createBooking(req, res) {
        const { id: tenantId } = req.user;
        const { postId, visitDate, timeSlot, phone, note } = req.body;

        if (!postId || !visitDate || !timeSlot || !phone) {
            throw new BadRequestError('Vui lòng nhập đầy đủ ngày giờ xem phòng và số điện thoại');
        }

        const post = await modelPost.findById(postId);
        if (!post || post.isDeleted) {
            throw new BadRequestError('Không tìm thấy bài đăng');
        }
        if (String(post.userId) === String(tenantId)) {
            throw new BadRequestError('Bạn không thể đặt lịch xem phòng của chính mình');
        }
        if (post.roomStatus === 'rented') {
            throw new BadRequestError('Phòng này đã được cho thuê');
        }

        // Kiểm tra trùng lịch của chính người thuê trong cùng khung giờ
        const tenantSameSlot = await modelBooking.findOne({
            tenantId,
            postId,
            visitDate: {
                $gte: dayjs(visitDate).startOf('day').toDate(),
                $lte: dayjs(visitDate).endOf('day').toDate(),
            },
            timeSlot,
            status: { $in: ['pending', 'confirmed'] },
        });
        if (tenantSameSlot) {
            throw new BadRequestError('Bạn đã đặt khung giờ này cho phòng trọ này rồi');
        }

        // Kiểm tra chủ trọ bị trùng lịch đã xác nhận ở cùng khung giờ
        const landlordConflict = await modelBooking.findOne({
            landlordId: post.userId,
            visitDate: {
                $gte: dayjs(visitDate).startOf('day').toDate(),
                $lte: dayjs(visitDate).endOf('day').toDate(),
            },
            timeSlot,
            status: 'confirmed',
        });
        if (landlordConflict) {
            throw new BadRequestError('Khung giờ này chủ trọ đã có lịch hẹn được xác nhận. Vui lòng chọn khung giờ khác!');
        }

        const booking = await modelBooking.create({
            postId,
            tenantId,
            landlordId: post.userId,
            visitDate: new Date(visitDate),
            timeSlot,
            phone,
            note: note || '',
        });

        await createAndEmitNotification({
            userId: post.userId,
            title: 'Có lịch hẹn xem phòng mới',
            content: `Khách có SĐT ${phone} đặt lịch xem "${post.title}" vào ${timeSlot} ngày ${dayjs(visitDate).format('DD/MM/YYYY')}.`,
            type: 'booking',
            link: '/trang-ca-nhan?tab=bookings',
        });

        return new Created({
            message: 'Đặt lịch xem phòng thành công! Vui lòng chờ chủ trọ xác nhận.',
            metadata: booking,
        }).send(res);
    }

    async getMyBookings(req, res) {
        const { id: tenantId } = req.user;
        const list = await modelBooking
            .find({ tenantId })
            .populate('postId', 'title price location images phone roomStatus')
            .populate('landlordId', 'fullName phone avatar')
            .sort({ createdAt: -1 });

        return new OK({
            message: 'Lấy danh sách lịch hẹn thành công',
            metadata: list,
        }).send(res);
    }

    async getLandlordBookings(req, res) {
        const { id: landlordId } = req.user;
        const list = await modelBooking
            .find({ landlordId })
            .populate('postId', 'title price location images roomStatus')
            .populate('tenantId', 'fullName email phone avatar')
            .sort({ createdAt: -1 });

        // Gắn cờ cảnh báo trùng lịch giữa các lịch pending/confirmed cùng ngày & khung giờ
        const enriched = list.map((b) => {
            const obj = b.toObject();
            const dayStr = dayjs(b.visitDate).format('YYYY-MM-DD');
            const overlaps = list.filter(
                (other) =>
                    String(other._id) !== String(b._id) &&
                    ['pending', 'confirmed'].includes(other.status) &&
                    dayjs(other.visitDate).format('YYYY-MM-DD') === dayStr &&
                    other.timeSlot === b.timeSlot,
            );
            obj.hasConflict = overlaps.length > 0;
            obj.conflictCount = overlaps.length;
            return obj;
        });

        return new OK({
            message: 'Lấy lịch hẹn khách xem phòng thành công',
            metadata: enriched,
        }).send(res);
    }

    async updateBookingStatus(req, res) {
        const { id: userId } = req.user;
        const { bookingId, status, landlordNote, proposedDate, proposedTimeSlot } = req.body;

        if (!bookingId || !['confirmed', 'rejected', 'reschedule_proposed', 'completed', 'cancelled'].includes(status)) {
            throw new BadRequestError('Trạng thái lịch hẹn không hợp lệ');
        }

        const booking = await modelBooking.findById(bookingId).populate('postId', 'title');
        if (!booking) {
            throw new BadRequestError('Không tìm thấy lịch hẹn');
        }

        const isLandlord = String(booking.landlordId) === String(userId);
        const isTenant = String(booking.tenantId) === String(userId);

        if (status === 'cancelled' && !isTenant && !isLandlord) {
            throw new BadRequestError('Bạn không có quyền hủy lịch hẹn này');
        }
        if (['rejected', 'completed', 'reschedule_proposed'].includes(status) && !isLandlord) {
            throw new BadRequestError('Chỉ chủ trọ mới có quyền thực hiện thao tác này');
        }
        if (status === 'confirmed') {
            // Người thuê có thể chấp nhận đề xuất dời lịch của chủ trọ; hoặc chủ trọ xác nhận lịch ban đầu
            if (!isLandlord && !(isTenant && booking.status === 'reschedule_proposed')) {
                throw new BadRequestError('Bạn không có quyền xác nhận lịch hẹn này');
            }
            const targetDate = isTenant && booking.proposedDate ? booking.proposedDate : booking.visitDate;
            const targetSlot = isTenant && booking.proposedTimeSlot ? booking.proposedTimeSlot : booking.timeSlot;
            const conflict = await hasSlotConflict({
                postId: booking.postId?._id,
                landlordId: booking.landlordId,
                visitDate: targetDate,
                timeSlot: targetSlot,
                excludeBookingId: booking._id,
            });
            if (conflict && conflict.status === 'confirmed') {
                throw new BadRequestError(`Khung giờ ${targetSlot} ngày ${dayjs(targetDate).format('DD/MM/YYYY')} đã có lịch hẹn xác nhận khác!`);
            }
        }

        const updateFields = {
            status,
            ...(landlordNote !== undefined && { landlordNote }),
        };

        if (status === 'reschedule_proposed') {
            if (!proposedDate || !proposedTimeSlot) {
                throw new BadRequestError('Vui lòng chọn ngày và khung giờ đề xuất mới');
            }
            updateFields.proposedDate = new Date(proposedDate);
            updateFields.proposedTimeSlot = proposedTimeSlot;
        }
        if (status === 'confirmed' && isTenant && booking.status === 'reschedule_proposed') {
            updateFields.visitDate = booking.proposedDate;
            updateFields.timeSlot = booking.proposedTimeSlot;
            updateFields.proposedDate = null;
            updateFields.proposedTimeSlot = '';
        }

        const updated = await modelBooking.findByIdAndUpdate(bookingId, updateFields, { new: true });

        const statusLabelMap = {
            confirmed: 'đã được xác nhận',
            rejected: 'đã bị từ chối',
            reschedule_proposed: `có đề xuất đổi sang ${proposedTimeSlot} ngày ${dayjs(proposedDate).format('DD/MM/YYYY')}`,
            completed: 'đã hoàn thành xem phòng',
            cancelled: 'đã bị hủy',
        };

        const notifyTarget = isLandlord ? booking.tenantId : booking.landlordId;
        await createAndEmitNotification({
            userId: notifyTarget,
            title: 'Cập nhật lịch hẹn xem phòng',
            content: `Lịch xem "${booking.postId?.title || 'phòng trọ'}" ${statusLabelMap[status]}.`,
            type: 'booking',
            link: isLandlord ? '/trang-ca-nhan?tab=my-bookings' : '/trang-ca-nhan?tab=bookings',
        });

        return new OK({
            message: 'Cập nhật lịch hẹn thành công',
            metadata: updated,
        }).send(res);
    }

    async rescheduleMyBooking(req, res) {
        const { id: tenantId } = req.user;
        const { bookingId, visitDate, timeSlot, note } = req.body;
        if (!bookingId || !visitDate || !timeSlot) {
            throw new BadRequestError('Vui lòng chọn ngày và khung giờ mới');
        }

        const booking = await modelBooking.findById(bookingId).populate('postId', 'title');
        if (!booking) throw new BadRequestError('Không tìm thấy lịch hẹn');
        if (String(booking.tenantId) !== String(tenantId)) {
            throw new BadRequestError('Bạn không có quyền thay đổi lịch hẹn này');
        }
        if (['completed', 'cancelled', 'rejected'].includes(booking.status)) {
            throw new BadRequestError('Không thể đổi lịch hẹn đã kết thúc hoặc đã hủy');
        }

        const conflict = await modelBooking.findOne({
            landlordId: booking.landlordId,
            visitDate: {
                $gte: dayjs(visitDate).startOf('day').toDate(),
                $lte: dayjs(visitDate).endOf('day').toDate(),
            },
            timeSlot,
            status: 'confirmed',
            _id: { $ne: booking._id },
        });
        if (conflict) {
            throw new BadRequestError('Khung giờ mới đã có lịch xác nhận khác của chủ trọ. Vui lòng chọn giờ khác!');
        }

        const updated = await modelBooking.findByIdAndUpdate(
            bookingId,
            {
                visitDate: new Date(visitDate),
                timeSlot,
                ...(note !== undefined && { note }),
                status: 'pending',
                proposedDate: null,
                proposedTimeSlot: '',
            },
            { new: true },
        );

        await createAndEmitNotification({
            userId: booking.landlordId,
            title: 'Khách thay đổi lịch xem phòng',
            content: `Khách đã đổi lịch xem "${booking.postId?.title}" sang ${timeSlot} ngày ${dayjs(visitDate).format('DD/MM/YYYY')}.`,
            type: 'booking',
            link: '/trang-ca-nhan?tab=bookings',
        });

        return new OK({
            message: 'Đã cập nhật lịch hẹn mới và gửi lại cho chủ trọ xác nhận',
            metadata: updated,
        }).send(res);
    }
}

module.exports = new controllerBooking();
