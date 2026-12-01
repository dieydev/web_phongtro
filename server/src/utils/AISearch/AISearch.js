const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-3.5-flash-lite' });

const modelPost = require('../../models/post.model');

function extractBudgetFromQuery(text = '') {
    const lower = text.toLowerCase();
    // VD: "2 - 3 triệu", "từ 2 đến 4 triệu"
    const rangeMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*(?:-|đến|tới)\s*(\d+(?:[.,]\d+)?)\s*(?:triệu|tr|m)?/);
    if (rangeMatch) {
        const min = parseFloat(rangeMatch[1].replace(',', '.')) * 1000000;
        const max = parseFloat(rangeMatch[2].replace(',', '.')) * 1000000;
        return { min, max };
    }
    // VD: "dưới 3 triệu"
    const underMatch = lower.match(/dưới\s*(\d+(?:[.,]\d+)?)\s*(?:triệu|tr|m)?/);
    if (underMatch) {
        return { min: 0, max: parseFloat(underMatch[1].replace(',', '.')) * 1000000 };
    }
    // VD: "tầm 2.5 triệu", "khoảng 3 triệu"
    const approxMatch = lower.match(/(?:tầm|khoảng|giá)\s*(\d+(?:[.,]\d+)?)\s*(?:triệu|tr|m)/);
    if (approxMatch) {
        const val = parseFloat(approxMatch[1].replace(',', '.')) * 1000000;
        return { min: val * 0.8, max: val * 1.2 };
    }
    return null;
}

async function AiSearchKeyword(question) {
    try {
        const prompt = `
        Bạn là một trợ lý thông minh chuyên hỗ trợ tìm kiếm phòng trọ tại Việt Nam.

        Người dùng nhập: "${question}"

        Hãy phân tích và trả về **10 gợi ý tìm kiếm phù hợp nhất** dưới dạng mảng JSON, mỗi phần tử là một object có dạng:
        [
        { "title": "..." },
        { "title": "..." }
        ]

        Chỉ trả về đúng mảng JSON như trên, không thêm giải thích hay định dạng markdown nào.
        `;

        const result = await model.generateContent(prompt);
        let text = result.response.text();
        text = text.replace(/```json|```/g, '').trim();

        const suggestions = JSON.parse(text);
        return suggestions;
    } catch (error) {
        console.log('Lỗi khi gọi Gemini hoặc parse JSON:', error);
        return [];
    }
}

async function AiSearch(question) {
    console.log('AI Search question:', question);
    const posts = await modelPost
        .find({
            status: 'active',
            isDeleted: { $ne: true },
            visibility: { $ne: 'hidden' },
            roomStatus: { $ne: 'rented' },
            $or: [{ endDate: null }, { endDate: { $gte: new Date() } }],
        })
        .sort({ typeNews: -1, createdAt: -1 })
        .limit(40)
        .lean();

    if (posts.length === 0) return [];

    const budget = extractBudgetFromQuery(question);
    // Ưu tiên lọc các phòng đáp ứng đúng ngân sách từ DB trước
    let candidatePosts = posts;
    if (budget) {
        const exactBudget = posts.filter((p) => p.price >= budget.min && p.price <= budget.max);
        if (exactBudget.length > 0) {
            const nearBudget = posts.filter(
                (p) =>
                    (p.price < budget.min || p.price > budget.max) &&
                    p.price >= budget.min * 0.8 &&
                    p.price <= budget.max * 1.2,
            );
            candidatePosts = [...exactBudget, ...nearBudget].slice(0, 30);
        }
    }

    try {
        const compactPosts = candidatePosts.map((p) => ({
            _id: p._id.toString(),
            title: p.title,
            price: p.price,
            area: p.area,
            category: p.category,
            location: p.location,
            options: p.options,
            typeNews: p.typeNews,
        }));

        const prompt = `
Bạn là hệ thống tìm kiếm phòng trọ thông minh bằng AI.
Dưới đây là danh sách các phòng trọ CÒN PHÒNG hiện có trong hệ thống (JSON rút gọn):
${JSON.stringify(compactPosts)}

Yêu cầu của người dùng: "${question}"

Nhiệm vụ bắt buộc:
1. Chỉ chọn các "_id" CÓ THẬT trong danh sách JSON trên.
2. Ưu tiên tuyệt đối các phòng đáp ứng ĐÚNG tầm ngân sách người dùng yêu cầu, sau đó mới xét đến khu vực và tiện ích.
3. Chỉ trả về đúng một mảng JSON chứa các "_id" phù hợp nhất theo thứ tự ưu tiên giảm dần, ví dụ: ["id1", "id2"]. Không thêm giải thích hay markdown.
`;

        const result = await model.generateContent(prompt);
        const text = result.response
            .text()
            .replace(/```json|```/g, '')
            .trim();

        const matchedIds = JSON.parse(text);
        if (Array.isArray(matchedIds) && matchedIds.length > 0) {
            const postMap = new Map(candidatePosts.map((p) => [p._id.toString(), p]));
            const validResults = matchedIds.map((id) => postMap.get(String(id))).filter(Boolean);
            if (validResults.length > 0) {
                if (budget) {
                    validResults.sort((a, b) => {
                        const aIn = a.price >= budget.min && a.price <= budget.max ? 0 : 1;
                        const bIn = b.price >= budget.min && b.price <= budget.max ? 0 : 1;
                        return aIn - bIn;
                    });
                }
                return validResults;
            }
        }
    } catch (err) {
        console.error('Lỗi AI search:', err.message);
    }

    // Fallback an toàn chỉ dùng dữ liệu phòng trọ thật trong MongoDB
    return candidatePosts.slice(0, 10);
}

module.exports = { AiSearchKeyword, AiSearch };
