const express = require('express');
const router = express.Router();

const { asyncHandler, authUser, authAdmin } = require('../auth/checkAuth');
const { createRateLimiter } = require('../middleware/rateLimit');

const controllerUsers = require('../controllers/users.controller');

const authRateLimit = createRateLimiter({
    windowMs: 60 * 1000,
    max: 15,
    message: 'Thao tác đăng nhập quá nhanh, vui lòng thử lại sau 1 phút',
});

const otpRateLimit = createRateLimiter({
    windowMs: 60 * 1000,
    max: 3,
    message: 'Vui lòng chờ 60 giây trước khi yêu cầu gửi lại mã OTP',
});

router.post('/api/register', asyncHandler(controllerUsers.register));
router.post('/api/login', authRateLimit, asyncHandler(controllerUsers.login));
router.post('/api/verify-admin-2fa', authRateLimit, asyncHandler(controllerUsers.verifyAdmin2FA));
router.post('/api/admin/toggle-2fa', authAdmin, asyncHandler(controllerUsers.toggleAdmin2FA));
router.post('/api/login-google', asyncHandler(controllerUsers.loginGoogle));
router.get('/api/auth', authUser, asyncHandler(controllerUsers.authUser));
router.get('/api/logout', authUser, asyncHandler(controllerUsers.logout));
router.get('/api/refresh-token', asyncHandler(controllerUsers.refreshToken));
router.get('/api/recharge-user', authUser, asyncHandler(controllerUsers.getRechargeUser));
router.post('/api/update-user', authUser, asyncHandler(controllerUsers.updateUser));
router.post('/api/request-landlord', authUser, asyncHandler(controllerUsers.requestLandlord));
router.post('/api/admin/approve-landlord', authAdmin, asyncHandler(controllerUsers.approveLandlord));
router.post('/api/change-password', authUser, asyncHandler(controllerUsers.changePassword));
router.post('/api/forgot-password', otpRateLimit, asyncHandler(controllerUsers.forgotPassword));
router.post('/api/reset-password', otpRateLimit, asyncHandler(controllerUsers.resetPassword));

router.post('/api/users/block', authUser, asyncHandler(controllerUsers.blockUser));
router.post('/api/users/unblock', authUser, asyncHandler(controllerUsers.unblockUser));
router.get('/api/users/blocked', authUser, asyncHandler(controllerUsers.getBlockedUsers));

router.get('/api/get-users', authAdmin, asyncHandler(controllerUsers.getUsers));
router.post('/api/admin/update-user-role', authAdmin, asyncHandler(controllerUsers.adminUpdateUserRole));
router.post('/api/admin/toggle-user-lock', authAdmin, asyncHandler(controllerUsers.toggleUserLock));
router.post('/api/admin/warn-user', authAdmin, asyncHandler(controllerUsers.warnUser));
router.post('/api/admin/revoke-landlord', authAdmin, asyncHandler(controllerUsers.revokeLandlord));
router.get('/api/get-admin-stats', authAdmin, asyncHandler(controllerUsers.getAdminStats));
router.get('/api/get-recharge-stats', authAdmin, asyncHandler(controllerUsers.getRechargeStats));

router.get('/api/get-hot-search', asyncHandler(controllerUsers.getHotSearch));
router.get('/api/search', asyncHandler(controllerUsers.searchKeyword));

router.post('/api/add-search-keyword', asyncHandler(controllerUsers.addSearchKeyword));
router.get('/api/get-search-keyword', asyncHandler(controllerUsers.searchKeyword));

router.get('/admin', authAdmin, (req, res) => {
    return res.status(200).json({ message: true });
});

module.exports = router;
