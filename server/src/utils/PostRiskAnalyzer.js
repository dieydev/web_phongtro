function normalizeText(str = '') {
    return String(str)
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function jaccardSimilarity(a, b) {
    const setA = new Set(normalizeText(a).split(' ').filter(Boolean));
    const setB = new Set(normalizeText(b).split(' ').filter(Boolean));
    if (setA.size === 0 || setB.size === 0) return 0;
    let intersection = 0;
    for (const token of setA) {
        if (setB.has(token)) intersection++;
    }
    const union = setA.size + setB.size - intersection;
    return union === 0 ? 0 : intersection / union;
}

const SUSPICIOUS_KEYWORDS = [
    'dat coc truoc',
    'chuyen khoan truoc',
    'coc giu phong',
    'coc truoc',
    'mien phi',
    'gia re bat ngo',
    'chuyen khoan ngay',
    'khong can xem phong',
];

function analyzePostRisk(post, allPosts = []) {
    const riskReasons = [];
    const duplicates = [];

    const normTitle = normalizeText(post.title);
    const normDesc = normalizeText(post.description);
    const normLoc = normalizeText(post.location);

    // 1. Phát hiện trùng lặp với bài khác
    for (const other of allPosts) {
        if (String(other._id) === String(post._id)) continue;
        const titleSim = jaccardSimilarity(post.title, other.title);
        const locSim = jaccardSimilarity(post.location, other.location);
        const samePhoneAndArea =
            post.phone &&
            other.phone === post.phone &&
            Number(other.price) === Number(post.price) &&
            Number(other.area) === Number(post.area) &&
            locSim >= 0.5;

        if (titleSim >= 0.78 || (locSim >= 0.8 && titleSim >= 0.5) || samePhoneAndArea) {
            duplicates.push({
                _id: other._id,
                title: other.title,
                username: other.username,
                similarity: Math.round(Math.max(titleSim, locSim) * 100),
            });
        }
    }

    if (duplicates.length > 0) {
        riskReasons.push(`Nghi trùng lặp với ${duplicates.length} bài đăng khác`);
    }

    // 2. Kiểm tra giá rẻ bất thường so với mặt bằng cùng phân khúc
    const sameCategoryPrices = allPosts
        .filter((p) => String(p._id) !== String(post._id) && p.category === post.category && Number(p.price) > 0)
        .map((p) => Number(p.price));

    if (sameCategoryPrices.length >= 2) {
        const avgPrice = sameCategoryPrices.reduce((s, v) => s + v, 0) / sameCategoryPrices.length;
        if (Number(post.price) > 0 && Number(post.price) < avgPrice * 0.4) {
            riskReasons.push(
                `Giá thấp bất thường (${Number(post.price).toLocaleString('vi-VN')}đ < 40% mức TB ${Math.round(avgPrice).toLocaleString('vi-VN')}đ)`,
            );
        }
    } else if (Number(post.price) > 0 && Number(post.price) < 400000) {
        riskReasons.push('Giá thuê quá thấp (< 400.000 VNĐ/tháng)');
    }

    // 3. Từ khóa có dấu hiệu lừa đảo đặt cọc
    const combinedText = `${normTitle} ${normDesc}`;
    const matchedKeywords = SUSPICIOUS_KEYWORDS.filter((kw) => combinedText.includes(kw));
    if (matchedKeywords.length > 0) {
        riskReasons.push('Chứa từ khóa nhạy cảm về đặt cọc / chuyển khoản trước');
    }

    // 4. Thiếu ảnh hoặc mô tả quá ngắn
    if (!Array.isArray(post.images) || post.images.length === 0) {
        riskReasons.push('Bài đăng chưa có hình ảnh thực tế');
    }
    if (normLoc.length < 8) {
        riskReasons.push('Địa chỉ quá ngắn hoặc không rõ ràng');
    }

    let riskLevel = 'low';
    if (matchedKeywords.length > 0 || (duplicates.length > 0 && riskReasons.length >= 2)) {
        riskLevel = 'high';
    } else if (riskReasons.length > 0) {
        riskLevel = 'medium';
    }

    return {
        riskLevel,
        riskReasons,
        duplicates: duplicates.slice(0, 5),
    };
}

module.exports = {
    analyzePostRisk,
};

