const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const modelPricing = new Schema(
    {
        typeNews: {
            type: String,
            enum: ['vip', 'normal'],
            required: true,
        },
        days: {
            type: Number,
            enum: [3, 7, 30],
            required: true,
        },
        price: {
            type: Number,
            required: true,
            min: 0,
        },
    },
    { timestamps: true },
);

modelPricing.index({ typeNews: 1, days: 1 }, { unique: true });

module.exports = mongoose.model('pricing', modelPricing);

