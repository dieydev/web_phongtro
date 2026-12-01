const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const modelSiteConfig = new Schema(
    {
        key: {
            type: String,
            enum: ['categories', 'amenities', 'banners', 'terms', 'privacy'],
            required: true,
            unique: true,
        },
        value: { type: Schema.Types.Mixed, required: true },
        updatedBy: { type: Schema.Types.ObjectId, ref: 'user', default: null },
    },
    { timestamps: true },
);

module.exports = mongoose.model('site_configs', modelSiteConfig);

