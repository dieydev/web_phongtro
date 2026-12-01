import axios from 'axios';

import cookies from 'js-cookie';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const request = axios.create({
    baseURL: API_URL,
    withCredentials: true,
});

export const requestAddSearch = async (data) => {
    const res = await request.post('/api/add-search-keyword', data);
    return res.data;
};

export const requestResetPassword = async (data) => {
    const res = await request.post('/api/reset-password', data);
    return res.data;
};

export const requestForgotPassword = async (data) => {
    const res = await request.post('/api/forgot-password', data);
    return res.data;
};

export const requestGetHotSearch = async () => {
    const res = await request.get('/api/get-search-keyword');
    return res.data;
};

export const requestSearch = async (keyword) => {
    const res = await request.get('/api/search', { params: { keyword } });
    return res.data;
};

export const requestChatbot = async (data) => {
    const res = await request.post('/chat', data);
    return res.data;
};

export const requestPostSuggest = async () => {
    const res = await request.get('/api/post-suggest');
    return res.data;
};

export const requestAISearch = async (question) => {
    const res = await request.get('/ai-search', { params: { question } });
    return res.data;
};

export const requestRegister = async (data) => {
    const response = await request.post('/api/register', data);
    return response.data;
};

export const requestLoginGoogle = async (data) => {
    const res = await request.post('/api/login-google', data);
    return res.data;
};

export const requestGetAdmin = async () => {
    const res = await request.get('/admin');
    return res.data;
};

export const requestLogin = async (data) => {
    const res = await request.post('/api/login', data);
    return res.data;
};

export const requestAuth = async () => {
    const res = await request.get('/api/auth');
    return res.data;
};

export const requestLogout = async () => {
    const res = await request.get('/api/logout');
    return res.data;
};

export const requestRefreshToken = async () => {
    const res = await request.get('/api/refresh-token');
    return res.data;
};

export const requestUpdateUser = async (data) => {
    const res = await request.post('/api/update-user', data);
    return res.data;
};

export const requestBecomeLandlord = async (data) => {
    const res = await request.post('/api/request-landlord', data);
    return res.data;
};

export const requestApproveLandlord = async (data) => {
    const res = await request.post('/api/admin/approve-landlord', data);
    return res.data;
};

export const requestChangePassword = async (data) => {
    const res = await request.post('/api/change-password', data);
    return res.data;
};

export const requestGetUsers = async () => {
    const res = await request.get('/api/get-users');
    return res.data;
};

export const requestAdminUpdateUserRole = async (data) => {
    const res = await request.post('/api/admin/update-user-role', data);
    return res.data;
};

export const requestGetAdminStats = async () => {
    const res = await request.get('/api/get-admin-stats');
    return res.data;
};

export const requestGetRechargeStats = async () => {
    const res = await request.get('/api/get-recharge-stats');
    return res.data;
};

//// posts

export const requestUploadImages = async (data) => {
    const res = await request.post('/api/upload-images', data);
    return res.data;
};

export const requestAdminUpdatePost = async (data) => {
    const res = await request.post('/api/admin/update-post', data);
    return res.data;
};

export const requestAdminDeletePost = async (data) => {
    const res = await request.post('/api/admin/delete-post', data);
    return res.data;
};

export const requestCreatePost = async (data) => {
    const res = await request.post('/api/create-post', data);
    return res.data;
};

export const requestUpdatePost = async (data) => {
    const res = await request.post('/api/update-post', data);
    return res.data;
};

export const requestGetNewPost = async () => {
    const res = await request.get('/api/get-new-post');
    return res.data;
};

export const requestGetPostVip = async () => {
    const res = await request.get('/api/get-post-vip');
    return res.data;
};

export const requestRejectPost = async (data) => {
    const res = await request.post('/api/reject-post', data);
    return res.data;
};

export const requestDeletePost = async (data) => {
    const res = await request.post('/api/delete-post', data);
    return res.data;
};

export const requestGetAllPosts = async (data) => {
    const res = await request.get('/api/get-all-posts', { params: data });
    return res.data;
};

export const requestApprovePost = async (data) => {
    const res = await request.post('/api/approve-post', data);
    return res.data;
};

//// favourite

export const requestCreateFavourite = async (data) => {
    const res = await request.post('/api/create-favourite', data);
    return res.data;
};

export const requestDeleteFavourite = async (data) => {
    const res = await request.post('/api/delete-favourite', data);
    return res.data;
};

export const requestGetFavourite = async () => {
    const res = await request.get('/api/get-favourite');
    return res.data;
};

export const requestGetPosts = async (params) => {
    // Filter out parameters with empty string values
    const filteredParams = Object.entries(params)
        .filter(([key, value]) => value !== '')
        .reduce((acc, [key, value]) => {
            acc[key] = value;
            return acc;
        }, {});

    const res = await request.get('/api/get-posts', { params: filteredParams });
    return res.data;
};

export const requestGetPostById = async (id) => {
    const res = await request.get(`/api/get-post-by-id`, { params: { id } });
    return res.data;
};

export const requestPayments = async (data) => {
    const res = await request.post('/api/payments', data);
    return res.data;
};

export const requestGetRechargeUser = async () => {
    const res = await request.get('/api/recharge-user');
    return res.data;
};

export const requestGetPostByUserId = async () => {
    const res = await request.get('/api/get-post-by-user-id');
    return res.data;
};

//// messenger

export const requestCreateMessage = async (data) => {
    const res = await request.post('/api/create-message', data);
    return res.data;
};

export const requestGetMessages = async (data) => {
    const res = await request.get('/api/get-messages', { params: data });
    return res.data;
};

export const requestGetMessagesByUserId = async () => {
    const res = await request.get('/api/get-messages-by-user-id');
    return res.data;
};

export const requestMarkMessageRead = async (data) => {
    const res = await request.post('/api/mark-message-read', data);
    return res.data;
};

export const requestMarkAllMessagesRead = async (data) => {
    const res = await request.post('/api/mark-all-messages-read', data);
    return res.data;
};

export const requestUploadImage = async (data) => {
    const res = await request.post('/api/upload-image', data);
    return res.data;
};

export const requestUploadCccd = async (data) => {
    const res = await request.post('/api/upload-cccd', data);
    return res.data;
};

export const requestToggleRoomStatus = async (data) => {
    const res = await request.post('/api/toggle-room-status', data);
    return res.data;
};

export const requestRenewPost = async (data) => {
    const res = await request.post('/api/renew-post', data);
    return res.data;
};

export const requestCreateReport = async (data) => {
    const res = await request.post('/api/reports', data);
    return res.data;
};

export const requestAdminGetReports = async (params) => {
    const res = await request.get('/api/admin/reports', { params });
    return res.data;
};

export const requestAdminHandleReport = async (data) => {
    const res = await request.post('/api/admin/handle-report', data);
    return res.data;
};

export const requestGetPricing = async () => {
    const res = await request.get('/api/pricing');
    return res.data;
};

export const requestAdminUpdatePricing = async (data) => {
    const res = await request.post('/api/admin/pricing', data);
    return res.data;
};

export const requestUpgradeVipPost = async (data) => {
    const res = await request.post('/api/upgrade-post-vip', data);
    return res.data;
};

export const requestCreateBooking = async (data) => {
    const res = await request.post('/api/bookings', data);
    return res.data;
};

export const requestGetMyBookings = async () => {
    const res = await request.get('/api/bookings/my');
    return res.data;
};

export const requestGetLandlordBookings = async () => {
    const res = await request.get('/api/bookings/landlord');
    return res.data;
};

export const requestUpdateBookingStatus = async (data) => {
    const res = await request.post('/api/bookings/status', data);
    return res.data;
};

export const requestCreateReview = async (data) => {
    const res = await request.post('/api/reviews', data);
    return res.data;
};

export const requestGetReviewsByPost = async (postId) => {
    const res = await request.get(`/api/reviews/${postId}`);
    return res.data;
};

export const requestGetNotifications = async () => {
    const res = await request.get('/api/notifications');
    return res.data;
};

export const requestMarkNotificationRead = async (data) => {
    const res = await request.post('/api/notifications/read', data);
    return res.data;
};

export const requestMarkAllNotificationsRead = async () => {
    const res = await request.post('/api/notifications/read-all');
    return res.data;
};

export const requestGetSimilarPosts = async (postId) => {
    const res = await request.get(`/api/similar-posts/${postId}`);
    return res.data;
};

export const requestSubmitDraftPost = async (data) => {
    const res = await request.post('/api/submit-draft-post', data);
    return res.data;
};

export const requestCancelPendingPost = async (data) => {
    const res = await request.post('/api/cancel-pending-post', data);
    return res.data;
};

export const requestTogglePostVisibility = async (data) => {
    const res = await request.post('/api/toggle-post-visibility', data);
    return res.data;
};

export const requestUpdateAvailableRooms = async (data) => {
    const res = await request.post('/api/update-available-rooms', data);
    return res.data;
};

export const requestRescheduleMyBooking = async (data) => {
    const res = await request.post('/api/bookings/reschedule', data);
    return res.data;
};

export const requestReplyReview = async (data) => {
    const res = await request.post('/api/reviews/reply', data);
    return res.data;
};

export const requestGetMyReports = async () => {
    const res = await request.get('/api/reports/my');
    return res.data;
};

export const requestVerifyAdmin2FA = async (data) => {
    const res = await request.post('/api/verify-admin-2fa', data);
    return res.data;
};

export const requestToggleAdmin2FA = async (data) => {
    const res = await request.post('/api/admin/toggle-2fa', data);
    return res.data;
};

export const requestBlockUser = async (data) => {
    const res = await request.post('/api/users/block', data);
    return res.data;
};

export const requestUnblockUser = async (data) => {
    const res = await request.post('/api/users/unblock', data);
    return res.data;
};

export const requestGetBlockedUsers = async () => {
    const res = await request.get('/api/users/blocked');
    return res.data;
};

export const requestAdminToggleUserLock = async (data) => {
    const res = await request.post('/api/admin/toggle-user-lock', data);
    return res.data;
};

export const requestAdminWarnUser = async (data) => {
    const res = await request.post('/api/admin/warn-user', data);
    return res.data;
};

export const requestAdminRevokeLandlord = async (data) => {
    const res = await request.post('/api/admin/revoke-landlord', data);
    return res.data;
};

export const requestGetBalanceTransactions = async () => {
    const res = await request.get('/api/balance-transactions');
    return res.data;
};

export const requestCreateSupportRequest = async (data) => {
    const res = await request.post('/api/support-requests', data);
    return res.data;
};

export const requestGetMySupportRequests = async () => {
    const res = await request.get('/api/support-requests/my');
    return res.data;
};

export const requestAdminGetSupportRequests = async () => {
    const res = await request.get('/api/admin/support-requests');
    return res.data;
};

export const requestAdminHandleSupport = async (data) => {
    const res = await request.post('/api/admin/handle-support', data);
    return res.data;
};

export const requestAdminReconcilePayment = async (data) => {
    const res = await request.post('/api/admin/reconcile-payment', data);
    return res.data;
};

export const requestAdminGetAuditLogs = async (params) => {
    const res = await request.get('/api/admin/audit-logs', { params });
    return res.data;
};

export const requestGetSiteConfig = async () => {
    const res = await request.get('/api/site-config');
    return res.data;
};

export const requestAdminUpdateSiteConfig = async (data) => {
    const res = await request.post('/api/admin/site-config', data);
    return res.data;
};

export const requestAdminCleanupUnusedImages = async () => {
    const res = await request.post('/api/admin/cleanup-unused-images');
    return res.data;
};

let isRefreshing = false;
let failedRequestsQueue = [];

request.interceptors.response.use(
    (response) => response, // Trả về nếu không có lỗi
    async (error) => {
        const originalRequest = error.config;

        // Nếu lỗi 401 (Unauthorized) và request chưa từng thử refresh
        if (error.response?.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;

            if (!isRefreshing) {
                isRefreshing = true;

                try {
                    // Gửi yêu cầu refresh token
                    const token = cookies.get('logged');
                    if (!token) {
                        isRefreshing = false;
                        return Promise.reject(error);
                    }
                    await requestRefreshToken();

                    // Xử lý lại tất cả các request bị lỗi 401 trước đó
                    failedRequestsQueue.forEach((req) => req.resolve());
                    failedRequestsQueue = [];
                } catch (refreshError) {
                    // Nếu refresh thất bại, đăng xuất
                    failedRequestsQueue.forEach((req) => req.reject(refreshError));
                    failedRequestsQueue = [];
                    localStorage.clear();
                    window.location.href = '/login'; // Chuyển về trang đăng nhập
                } finally {
                    isRefreshing = false;
                }
            }

            // Trả về một Promise để retry request sau khi token mới được cập nhật
            return new Promise((resolve, reject) => {
                failedRequestsQueue.push({
                    resolve: () => {
                        resolve(request(originalRequest));
                    },
                    reject: (err) => reject(err),
                });
            });
        }

        return Promise.reject(error);
    },
);
