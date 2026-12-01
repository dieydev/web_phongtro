const modelNotification = require('../models/notification.model');
const { OK } = require('../core/success.response');

class controllerNotification {
    async getMyNotifications(req, res) {
        const { id: userId } = req.user;
        const list = await modelNotification.find({ userId }).sort({ createdAt: -1 }).limit(30);
        const unreadCount = await modelNotification.countDocuments({ userId, isRead: false });

        return new OK({
            message: 'Lấy thông báo thành công',
            metadata: {
                notifications: list,
                unreadCount,
            },
        }).send(res);
    }

    async markAsRead(req, res) {
        const { id: userId } = req.user;
        const { notificationId } = req.body;
        await modelNotification.findOneAndUpdate({ _id: notificationId, userId }, { isRead: true });
        return new OK({ message: 'Đã đánh dấu đã đọc' }).send(res);
    }

    async markAllRead(req, res) {
        const { id: userId } = req.user;
        await modelNotification.updateMany({ userId, isRead: false }, { isRead: true });
        return new OK({ message: 'Đã đọc tất cả thông báo' }).send(res);
    }
}

module.exports = new controllerNotification();

