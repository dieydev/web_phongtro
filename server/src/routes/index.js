const userRoutes = require('./users.routes');
const postRoutes = require('./posts.routes');
const paymentsRoutes = require('./payments.routes');
const messengerRoutes = require('./messenger.routes');
const favouriteRoutes = require('./favourite.routes');
const reportRoutes = require('./report.routes');
const pricingRoutes = require('./pricing.routes');
const bookingRoutes = require('./booking.routes');
const reviewRoutes = require('./review.routes');
const notificationRoutes = require('./notification.routes');
const supportRoutes = require('./support.routes');
const { authUser } = require('../auth/checkAuth');
const modelUser = require('../models/users.model');

const fs = require('fs');
const multer = require('multer');
const path = require('path');

const imagesDir = path.join(__dirname, '../uploads/images');
const cccdDir = path.join(__dirname, '../uploads/cccd');
if (!fs.existsSync(imagesDir)) fs.mkdirSync(imagesDir, { recursive: true });
if (!fs.existsSync(cccdDir)) fs.mkdirSync(cccdDir, { recursive: true });

const imageFileFilter = (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (allowed.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Chỉ chấp nhận file ảnh JPG, PNG hoặc WEBP'));
    }
};

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, imagesDir);
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + Math.round(Math.random() * 1e6) + path.extname(file.originalname));
    },
});

const cccdStorage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, cccdDir);
    },
    filename: function (req, file, cb) {
        cb(null, 'cccd-' + Date.now() + '-' + Math.round(Math.random() * 1e6) + path.extname(file.originalname));
    },
});

var upload = multer({ storage: storage, fileFilter: imageFileFilter, limits: { fileSize: 5 * 1024 * 1024 } });
var uploadCccd = multer({ storage: cccdStorage, fileFilter: imageFileFilter, limits: { fileSize: 5 * 1024 * 1024 } });

function routes(app) {
    app.post('/api/register', userRoutes);
    app.post('/api/login', userRoutes);
    app.post('/api/verify-admin-2fa', userRoutes);
    app.post('/api/admin/toggle-2fa', userRoutes);
    app.post('/api/login-google', userRoutes);
    app.get('/api/auth', userRoutes);
    app.get('/api/logout', userRoutes);
    app.get('/api/refresh-token', userRoutes);
    app.get('/api/recharge-user', userRoutes);
    app.post('/api/update-user', userRoutes);
    app.post('/api/request-landlord', userRoutes);
    app.post('/api/admin/approve-landlord', userRoutes);
    app.post('/api/change-password', userRoutes);
    app.post('/api/users/block', userRoutes);
    app.post('/api/users/unblock', userRoutes);
    app.get('/api/users/blocked', userRoutes);

    app.get('/api/get-users', userRoutes);
    app.post('/api/admin/update-user-role', userRoutes);
    app.post('/api/admin/toggle-user-lock', userRoutes);
    app.post('/api/admin/warn-user', userRoutes);
    app.post('/api/admin/revoke-landlord', userRoutes);
    app.get('/api/get-admin-stats', userRoutes);
    app.get('/api/get-recharge-stats', userRoutes);

    app.get('/api/get-hot-search', userRoutes);
    app.get('/api/search', userRoutes);

    app.post('/api/add-search-keyword', userRoutes);
    app.get('/api/get-search-keyword', userRoutes);

    app.post('/api/forgot-password', userRoutes);
    app.post('/api/reset-password', userRoutes);

    /// posts
    app.post('/api/create-post', postRoutes);
    app.post('/api/submit-draft-post', postRoutes);
    app.post('/api/cancel-pending-post', postRoutes);
    app.post('/api/update-post', postRoutes);
    app.post('/api/toggle-room-status', postRoutes);
    app.post('/api/toggle-post-visibility', postRoutes);
    app.post('/api/update-available-rooms', postRoutes);
    app.post('/api/renew-post', postRoutes);
    app.post('/api/upgrade-post-vip', postRoutes);
    app.get('/api/get-posts', postRoutes);
    app.get('/api/get-post-by-id', postRoutes);
    app.get('/api/get-post-by-user-id', postRoutes);
    app.get('/api/get-new-post', postRoutes);
    app.get('/api/get-post-vip', postRoutes);
    app.post('/api/delete-post', postRoutes);

    /// reports
    app.post('/api/reports', reportRoutes);
    app.get('/api/reports/my', reportRoutes);
    app.get('/api/admin/reports', reportRoutes);
    app.post('/api/admin/handle-report', reportRoutes);

    /// pricing
    app.get('/api/pricing', pricingRoutes);
    app.post('/api/admin/pricing', pricingRoutes);

    /// bookings
    app.post('/api/bookings', bookingRoutes);
    app.get('/api/bookings/my', bookingRoutes);
    app.get('/api/bookings/landlord', bookingRoutes);
    app.post('/api/bookings/status', bookingRoutes);
    app.post('/api/bookings/reschedule', bookingRoutes);

    /// reviews
    app.post('/api/reviews', reviewRoutes);
    app.post('/api/reviews/reply', reviewRoutes);
    app.get('/api/reviews/:postId', reviewRoutes);

    /// notifications
    app.get('/api/notifications', notificationRoutes);
    app.post('/api/notifications/read', notificationRoutes);
    app.post('/api/notifications/read-all', notificationRoutes);

    /// support, reconciliation, audit logs & site config
    app.post('/api/support-requests', supportRoutes);
    app.get('/api/support-requests/my', supportRoutes);
    app.get('/api/admin/support-requests', supportRoutes);
    app.post('/api/admin/handle-support', supportRoutes);
    app.post('/api/admin/reconcile-payment', supportRoutes);
    app.get('/api/admin/audit-logs', supportRoutes);
    app.get('/api/site-config', supportRoutes);
    app.post('/api/admin/site-config', supportRoutes);
    app.post('/api/admin/cleanup-unused-images', supportRoutes);

    /// payments extra
    app.get('/api/balance-transactions', paymentsRoutes);

    //// admin post
    app.get('/api/get-all-posts', postRoutes);
    app.post('/api/approve-post', postRoutes);
    app.post('/api/reject-post', postRoutes);
    app.post('/api/admin/update-post', postRoutes);
    app.post('/api/admin/delete-post', postRoutes);

    /// payments
    app.post('/api/payments', paymentsRoutes);
    app.get('/api/check-payment-vnpay', paymentsRoutes);
    app.get('/api/check-payment-momo', paymentsRoutes);

    /// post suggest
    app.get('/api/post-suggest', postRoutes);
    app.get('/api/similar-posts/:id', postRoutes);

    /// messenger
    app.post('/api/create-message', messengerRoutes);
    app.get('/api/get-messages', messengerRoutes);
    app.get('/api/get-messages-by-user-id', messengerRoutes);
    app.post('/api/mark-message-read', messengerRoutes);
    app.post('/api/mark-all-messages-read', messengerRoutes);

    //// favourite
    app.post('/api/create-favourite', favouriteRoutes);
    app.post('/api/delete-favourite', favouriteRoutes);
    app.get('/api/get-favourite', favouriteRoutes);

    ///// uploads
    app.post('/api/upload-images', upload.array('images'), (req, res) => {
        const baseUrl = process.env.SERVER_URL || `${req.protocol}://${req.get('host')}`;
        return res.status(200).json({
            message: 'Images uploaded successfully',
            images: req.files.map((file) => `${baseUrl}/uploads/images/${file.filename}`),
        });
    });

    app.post('/api/upload-image', upload.single('avatar'), (req, res) => {
        const file = req.file;
        const baseUrl = process.env.SERVER_URL || `${req.protocol}://${req.get('host')}`;
        return res.status(200).json({
            message: 'Image uploaded successfully',
            image: `${baseUrl}/uploads/images/${file.filename}`,
        });
    });

    app.post('/api/upload-cccd', authUser, uploadCccd.single('image'), (req, res) => {
        const file = req.file;
        if (!file) {
            return res.status(400).json({ message: 'Vui lòng chọn ảnh CCCD hợp lệ' });
        }
        const baseUrl = process.env.SERVER_URL || `${req.protocol}://${req.get('host')}`;
        return res.status(200).json({
            message: 'Tải ảnh CCCD bảo mật thành công',
            image: `${baseUrl}/api/cccd-image/${file.filename}`,
        });
    });

    app.get('/api/cccd-image/:filename', authUser, async (req, res) => {
        try {
            const safeName = path.basename(req.params.filename || '');
            const requester = await modelUser.findById(req.user.id);
            if (!requester) {
                return res.status(403).json({ message: 'Không có quyền truy cập ảnh CCCD' });
            }
            const isAdmin = requester.isAdmin || requester.role === 'admin';
            const isOwner =
                (requester.cccdFront && requester.cccdFront.endsWith(`/${safeName}`)) ||
                (requester.cccdBack && requester.cccdBack.endsWith(`/${safeName}`));
            // Cho phép chủ nhân vừa upload xong trước khi submit form hoặc Admin/chủ sở hữu
            const filePath = path.join(cccdDir, safeName);
            if (!fs.existsSync(filePath)) {
                return res.status(404).json({ message: 'Không tìm thấy ảnh CCCD' });
            }
            if (!isAdmin && !isOwner && !safeName.startsWith('cccd-')) {
                return res.status(403).json({ message: 'Bạn không có quyền xem ảnh CCCD này' });
            }
            // Kiểm tra chặt chẽ: nếu file thuộc về user khác trong DB và requester không phải Admin -> chặn
            if (!isAdmin && !isOwner) {
                const ownerUser = await modelUser.findOne({
                    $or: [{ cccdFront: { $regex: `${safeName}$` } }, { cccdBack: { $regex: `${safeName}$` } }],
                });
                if (ownerUser && String(ownerUser._id) !== String(requester._id)) {
                    return res.status(403).json({ message: 'Bạn không có quyền xem ảnh CCCD của người khác' });
                }
            }
            return res.sendFile(filePath);
        } catch (err) {
            return res.status(500).json({ message: 'Lỗi đọc ảnh CCCD' });
        }
    });

    app.get('/admin', userRoutes);
}

module.exports = routes;
