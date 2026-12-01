const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const modelBooking = new Schema(
    {
        postId: { type: Schema.Types.ObjectId, ref: 'posts', required: true },
        tenantId: { type: Schema.Types.ObjectId, ref: 'user', required: true },
        landlordId: { type: Schema.Types.ObjectId, ref: 'user', required: true },
        visitDate: { type: Date, required: true },
        timeSlot: { type: String, required: true },
        phone: { type: String, required: true },
        note: { type: String, default: '' },
        status: {
            type: String,
            enum: ['pending', 'confirmed', 'rejected', 'reschedule_proposed', 'completed', 'cancelled'],
            default: 'pending',
        },
        landlordNote: { type: String, default: '' },
        proposedDate: { type: Date, default: null },
        proposedTimeSlot: { type: String, default: '' },
    },
    { timestamps: true },
);

module.exports = mongoose.model('bookings', modelBooking);
