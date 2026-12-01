const express = require('express');
const router = express.Router();

const { asyncHandler, authUser, authLandlordOnly } = require('../auth/checkAuth');
const controllerReview = require('../controllers/review.controller');

router.post('/api/reviews', authUser, asyncHandler(controllerReview.createReview));
router.post('/api/reviews/reply', authLandlordOnly, asyncHandler(controllerReview.replyReview));
router.get('/api/reviews/:postId', asyncHandler(controllerReview.getReviewsByPost));

module.exports = router;
