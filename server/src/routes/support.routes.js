const express = require('express');
const router = express.Router();

const { asyncHandler, authUser, authAdmin } = require('../auth/checkAuth');
const controllerSupport = require('../controllers/support.controller');

router.post('/api/support-requests', authUser, asyncHandler(controllerSupport.createSupportRequest));
router.get('/api/support-requests/my', authUser, asyncHandler(controllerSupport.getMySupportRequests));

router.get('/api/admin/support-requests', authAdmin, asyncHandler(controllerSupport.adminGetSupportRequests));
router.post('/api/admin/handle-support', authAdmin, asyncHandler(controllerSupport.adminHandleSupportRequest));
router.post('/api/admin/reconcile-payment', authAdmin, asyncHandler(controllerSupport.adminReconcilePayment));
router.get('/api/admin/audit-logs', authAdmin, asyncHandler(controllerSupport.getAuditLogs));

router.get('/api/site-config', asyncHandler(controllerSupport.getSiteConfig));
router.post('/api/admin/site-config', authAdmin, asyncHandler(controllerSupport.adminUpdateSiteConfig));
router.post('/api/admin/cleanup-unused-images', authAdmin, asyncHandler(controllerSupport.adminCleanupUnusedImages));

module.exports = router;

