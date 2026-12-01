const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const modelSupportRequest = new Schema(
    {
        userId: { type: Schema.Types.ObjectId, ref: 'user', required: true },
        rechargeId: { type: Schema.Types.ObjectId, ref: 'rechargeuser', default: null },
        type: {
            type: String,
            enum: ['payment_support', 'refund', 'account_delete'],
            required: true,
        },
        amount: { type: Number, default: 0 },
        subject: { type: String, required: true },
        description: { type: String, required: true },
        status: {
            type: String,
            enum: ['pending', 'approved', 'rejected', 'resolved'],
            default: 'pending',
        },
        adminNote: { type: String, default: '' },
        handledBy: { type: Schema.Types.ObjectId, ref: 'user', default: null },
        handledAt: { type: Date, default: null },
    },
    { timestamps: true },
);

module.exports = mongoose.model('support_requests', modelSupportRequest);

