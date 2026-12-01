const express = require('express');
const router = express.Router();

const { asyncHandler, authUser } = require('../auth/checkAuth');
const controllerNotification = require('../controllers/notification.controller');

router.get('/api/notifications', authUser, asyncHandler(controllerNotification.getMyNotifications));
router.post('/api/notifications/read', authUser, asyncHandler(controllerNotification.markAsRead));
router.post('/api/notifications/read-all', authUser, asyncHandler(controllerNotification.markAllRead));

module.exports = router;

