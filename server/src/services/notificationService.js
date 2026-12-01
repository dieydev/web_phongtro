const modelNotification = require('../models/notification.model');

async function createAndEmitNotification({ userId, title, content, type = 'system', link = '/trang-ca-nhan' }) {
    if (!userId) return null;
    try {
        const notif = await modelNotification.create({
            userId,
            title,
            content,
            type,
            link,
        });

        const targetSocket = global.usersMap?.get(String(userId));
        if (targetSocket) {
            targetSocket.emit('newUserNotification', notif);
        }
        return notif;
    } catch (error) {
        console.error('Notification error:', error.message);
        return null;
    }
}

module.exports = {
    createAndEmitNotification,
};

