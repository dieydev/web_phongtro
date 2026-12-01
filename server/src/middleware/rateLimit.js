const rateStore = new Map();

function createRateLimiter({ windowMs = 60 * 1000, max = 10, message = 'Thao tác quá nhanh, vui lòng thử lại sau ít phút' }) {
    return (req, res, next) => {
        const key = `${req.ip}:${req.path}:${req.body?.email || ''}`;
        const now = Date.now();
        const entry = rateStore.get(key) || { count: 0, resetAt: now + windowMs };

        if (now > entry.resetAt) {
            entry.count = 0;
            entry.resetAt = now + windowMs;
        }

        entry.count += 1;
        rateStore.set(key, entry);

        if (entry.count > max) {
            return res.status(429).json({
                success: false,
                message,
            });
        }
        next();
    };
}

module.exports = {
    createRateLimiter,
};

