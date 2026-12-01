const express = require('express');
const router = express.Router();

const { asyncHandler, authUser, authLandlordOnly } = require('../auth/checkAuth');
const controllerBooking = require('../controllers/booking.controller');

router.post('/api/bookings', authUser, asyncHandler(controllerBooking.createBooking));
router.get('/api/bookings/my', authUser, asyncHandler(controllerBooking.getMyBookings));
router.get('/api/bookings/landlord', authLandlordOnly, asyncHandler(controllerBooking.getLandlordBookings));
router.post('/api/bookings/status', authUser, asyncHandler(controllerBooking.updateBookingStatus));
router.post('/api/bookings/reschedule', authUser, asyncHandler(controllerBooking.rescheduleMyBooking));

module.exports = router;
