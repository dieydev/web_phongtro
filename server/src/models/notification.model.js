const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const modelNotification = new Schema(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'user',
            required: true,
        },
        title: {
            type: String,
            required: true,
        },
        content: {
            type: String,
            required: true,
        },
        type: {
            type: String,
            enum: ['post', 'landlord', 'booking', 'report', 'system'],
            default: 'system',
        },
        link: {
            type: String,
            default: '/trang-ca-nhan',
        },
        isRead: {
            type: Boolean,
            default: false,
        },
    },
    { timestamps: true },
);

module.exports = mongoose.model('notifications', modelNotification);

