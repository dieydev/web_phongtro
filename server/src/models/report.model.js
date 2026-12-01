const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const modelReport = new Schema(
    {
        reportType: {
            type: String,
            enum: ['post', 'message'],
            default: 'post',
        },
        postId: {
            type: Schema.Types.ObjectId,
            ref: 'posts',
            default: null,
        },
        reportedUserId: {
            type: Schema.Types.ObjectId,
            ref: 'user',
            default: null,
        },
        messageContent: {
            type: String,
            default: '',
        },
        reporterId: {
            type: Schema.Types.ObjectId,
            ref: 'user',
            required: true,
        },
        reason: { type: String, required: true },
        description: { type: String, default: '' },
        status: {
            type: String,
            enum: ['pending', 'resolved', 'dismissed'],
            default: 'pending',
        },
        adminNote: { type: String, default: '' },
        resolvedBy: { type: Schema.Types.ObjectId, ref: 'user' },
        resolvedAt: { type: Date },
        isDeleted: { type: Boolean, default: false },
    },
    { timestamps: true },
);

module.exports = mongoose.model('reports', modelReport);
