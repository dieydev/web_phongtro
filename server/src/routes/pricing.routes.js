const express = require('express');
const router = express.Router();

const { asyncHandler, authAdmin } = require('../auth/checkAuth');
const controllerPricing = require('../controllers/pricing.controller');

router.get('/api/pricing', asyncHandler(controllerPricing.getPricing));
router.post('/api/admin/pricing', authAdmin, asyncHandler(controllerPricing.updatePricing));

module.exports = router;

