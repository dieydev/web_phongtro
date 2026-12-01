const express = require('express');
const router = express.Router();

const { asyncHandler, authUser, authAdmin } = require('../auth/checkAuth');
const controllerReport = require('../controllers/report.controller');

router.post('/api/reports', authUser, asyncHandler(controllerReport.createReport));
router.get('/api/reports/my', authUser, asyncHandler(controllerReport.getMyReports));
router.get('/api/admin/reports', authAdmin, asyncHandler(controllerReport.getAllReports));
router.post('/api/admin/handle-report', authAdmin, asyncHandler(controllerReport.handleReport));

module.exports = router;
