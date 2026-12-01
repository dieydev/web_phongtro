const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const modelReview = new Schema(
    {
        postId: { type: Schema.Types.ObjectId, ref: 'posts', required: true },
        userId: { type: Schema.Types.ObjectId, ref: 'user', required: true },
        rating: { type: Number, required: true, min: 1, max: 5 },
        comment: { type: String, required: true },
        verifiedVisit: { type: Boolean, default: false },
        landlordReply: { type: String, default: '' },
        repliedAt: { type: Date, default: null },
    },
    { timestamps: true },
);

module.exports = mongoose.model('reviews', modelReview);
