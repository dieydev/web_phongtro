const express = require('express');
const router = express.Router();

const { asyncHandler, authUser, optionalAuthUser, authAdmin, authLandlordOnly } = require('../auth/checkAuth');

const controllerPosts = require('../controllers/posts.controller');

router.post('/api/create-post', authLandlordOnly, asyncHandler(controllerPosts.createPost));
router.post('/api/submit-draft-post', authLandlordOnly, asyncHandler(controllerPosts.submitDraftPost));
router.post('/api/cancel-pending-post', authLandlordOnly, asyncHandler(controllerPosts.cancelPendingPost));
router.post('/api/update-post', authLandlordOnly, asyncHandler(controllerPosts.updatePost));
router.post('/api/toggle-room-status', authLandlordOnly, asyncHandler(controllerPosts.toggleRoomStatus));
router.post('/api/toggle-post-visibility', authLandlordOnly, asyncHandler(controllerPosts.togglePostVisibility));
router.post('/api/update-available-rooms', authLandlordOnly, asyncHandler(controllerPosts.updateAvailableRooms));
router.post('/api/renew-post', authLandlordOnly, asyncHandler(controllerPosts.renewPost));
router.post('/api/upgrade-post-vip', authLandlordOnly, asyncHandler(controllerPosts.upgradeVipPost));

router.get('/api/get-posts', asyncHandler(controllerPosts.getPosts));
router.get('/api/get-post-by-id', optionalAuthUser, asyncHandler(controllerPosts.getPostById));
router.get('/api/get-post-by-user-id', authUser, asyncHandler(controllerPosts.getPostByUserId));
router.get('/api/get-new-post', asyncHandler(controllerPosts.getNewPost));
router.get('/api/get-post-vip', asyncHandler(controllerPosts.getPostVip));
router.post('/api/delete-post', authUser, asyncHandler(controllerPosts.deletePost));

router.get('/api/get-all-posts', authAdmin, asyncHandler(controllerPosts.getAllPosts));
router.post('/api/approve-post', authAdmin, asyncHandler(controllerPosts.approvePost));
router.post('/api/reject-post', authAdmin, asyncHandler(controllerPosts.rejectPost));
router.post('/api/admin/update-post', authAdmin, asyncHandler(controllerPosts.adminUpdatePost));
router.post('/api/admin/delete-post', authAdmin, asyncHandler(controllerPosts.adminDeletePost));

router.get('/api/post-suggest', optionalAuthUser, asyncHandler(controllerPosts.postSuggest));
router.get('/api/similar-posts/:id', asyncHandler(controllerPosts.getSimilarPosts));

module.exports = router;
