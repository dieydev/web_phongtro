const modelAuditLog = require('../models/auditLog.model');

async function recordAuditLog({
    actorId,
    actorName = '',
    actorRole = '',
    category,
    action,
    targetType = '',
    targetId = '',
    details = '',
    metadata = {},
}) {
    if (!actorId || !category || !action) return null;
    try {
        return await modelAuditLog.create({
            actorId,
            actorName,
            actorRole,
            category,
            action,
            targetType,
            targetId: targetId ? String(targetId) : '',
            details,
            metadata,
        });
    } catch (error) {
        console.error('AuditLog error:', error.message);
        return null;
    }
}

module.exports = {
    recordAuditLog,
};

