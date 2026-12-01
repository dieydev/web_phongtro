const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const modelUser = new Schema(
    {
        fullName: { type: String, require: true },
        email: { type: String, require: true },
        password: { type: String, require: true },
        address: { type: String, require: true },
        avatar: { type: String, require: true },
        phone: { type: String, require: true },
        isAdmin: { type: Boolean, default: false },
        role: { type: String, enum: ['user', 'landlord', 'admin'], default: 'user' },
        landlordStatus: {
            type: String,
            enum: ['none', 'pending', 'need_more_info', 'approved', 'rejected', 'revoked'],
            default: 'none',
        },
        landlordNote: { type: String, default: '' },
        landlordAdminReason: { type: String, default: '' },
        cccdNumber: { type: String, default: '' },
        cccdFront: { type: String, default: '' },
        cccdBack: { type: String, default: '' },
        isActive: { type: Boolean, default: false },
        balance: { type: Number, default: 0 },
        heldBalance: { type: Number, default: 0 },
        typeLogin: { type: String, enum: ['email', 'google'] },
        isLocked: { type: Boolean, default: false },
        lockReason: { type: String, default: '' },
        warnings: [
            {
                message: String,
                createdBy: { type: Schema.Types.ObjectId, ref: 'user' },
                createdAt: { type: Date, default: Date.now },
            },
        ],
        blockedUsers: [{ type: Schema.Types.ObjectId, ref: 'user' }],
        failedLoginAttempts: { type: Number, default: 0 },
        lockUntil: { type: Date, default: null },
        twoFactorEnabled: { type: Boolean, default: false },
        deleteRequestStatus: {
            type: String,
            enum: ['none', 'pending', 'approved'],
            default: 'none',
        },
        deleteReason: { type: String, default: '' },
        isDeleted: { type: Boolean, default: false },
        deletedAt: { type: Date, default: null },
    },
    {
        timestamps: true,
    },
);

module.exports = mongoose.model('user', modelUser);
