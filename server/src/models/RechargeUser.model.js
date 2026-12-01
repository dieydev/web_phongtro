const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const modelRechargeUser = new Schema(
    {
        userId: { type: String, require: true, ref: 'user' },
        amount: { type: Number, require: true },
        typePayment: { type: String, require: true },
        status: { type: String, require: true },
        transactionRef: { type: String, unique: true, sparse: true },
        gatewayVerified: { type: Boolean, default: false },
        reconcileStatus: {
            type: String,
            enum: ['pending', 'matched', 'mismatch'],
            default: 'pending',
        },
        reconcileNote: { type: String, default: '' },
    },
    {
        timestamps: true,
    },
);

module.exports = mongoose.model('rechargeuser', modelRechargeUser);
