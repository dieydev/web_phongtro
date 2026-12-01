const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const modelPost = new Schema(
    {
        title: { type: String, required: true },
        price: { type: Number, required: true },
        description: { type: String, required: true },
        images: { type: Array, required: true },
        userId: { type: String, required: true },
        category: { type: String, required: true },
        location: { type: String, required: true },
        phone: { type: String, required: true },
        username: { type: String, required: true },
        area: { type: Number, required: true },
        options: { type: mongoose.Schema.Types.Mixed, required: true },
        // Trạng thái tương thích cũ ('active', 'inactive', 'cancel') + 4 trạng thái tách biệt theo nghiệp vụ:
        status: {
            type: String,
            required: true,
            enum: ['active', 'inactive', 'cancel'],
        },
        approvalStatus: {
            type: String,
            enum: ['draft', 'pending', 'approved', 'rejected', 'cancelled'],
            default: 'pending',
        },
        visibility: {
            type: String,
            enum: ['visible', 'hidden'],
            default: 'visible',
        },
        roomStatus: {
            type: String,
            enum: ['available', 'rented'],
            default: 'available',
        },
        availableRooms: {
            type: Number,
            default: 1,
            min: 0,
        },
        typeNews: {
            type: String,
            required: true,
            enum: ['vip', 'normal'],
        },
        durationDays: {
            type: Number,
            default: 7,
        },
        heldAmount: {
            type: Number,
            default: 0,
        },
        rejectReason: {
            type: String,
            default: '',
        },
        approvedAt: {
            type: Date,
            default: null,
        },
        endDate: {
            type: Date,
            default: null,
        },
        views: {
            type: Number,
            default: 0,
        },
        isDeleted: {
            type: Boolean,
            default: false,
        },
        deletedAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    },
);

module.exports = mongoose.model('posts', modelPost);
