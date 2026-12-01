const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const modelAuditLog = new Schema(
    {
        actorId: { type: Schema.Types.ObjectId, ref: 'user', required: true },
        actorName: { type: String, default: '' },
        actorRole: { type: String, default: '' },
        category: {
            type: String,
            enum: ['moderation', 'role_change', 'user_control', 'pricing', 'config', 'support', 'security'],
            required: true,
        },
        action: { type: String, required: true },
        targetType: { type: String, default: '' },
        targetId: { type: String, default: '' },
        details: { type: String, default: '' },
        metadata: { type: Schema.Types.Mixed, default: {} },
    },
    { timestamps: true },
);

module.exports = mongoose.model('audit_logs', modelAuditLog);

