const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const modelBalanceTransaction = new Schema(
    {
        userId: { type: Schema.Types.ObjectId, ref: 'user', required: true },
        postId: { type: Schema.Types.ObjectId, ref: 'posts', default: null },
        rechargeId: { type: Schema.Types.ObjectId, ref: 'rechargeuser', default: null },
        type: {
            type: String,
            enum: ['recharge', 'hold', 'release_hold', 'post_fee', 'renew_fee', 'vip_fee', 'refund'],
            required: true,
        },
        amount: { type: Number, required: true },
        balanceBefore: { type: Number, required: true },
        balanceAfter: { type: Number, required: true },
        heldBefore: { type: Number, default: 0 },
        heldAfter: { type: Number, default: 0 },
        description: { type: String, required: true },
    },
    { timestamps: true },
);

module.exports = mongoose.model('balance_transactions', modelBalanceTransaction);

