const { GoogleGenerativeAI } = require('@google/generative-ai');

require('dotenv').config();

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-3.5-flash-lite' });

const modelPost = require('../../models/post.model');

const categoryLabels = {
    'phong-tro': 'Phòng trọ',
    'nha-nguyen-can': 'Nhà nguyên căn',
    'can-ho-chung-cu': 'Căn hộ chung cư',
    'can-ho-mini': 'Căn hộ mini',
};

async function askQuestion(question) {
    try {
        const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
        const products = await modelPost
            .find({
                status: 'active',
                isDeleted: { $ne: true },
                visibility: { $ne: 'hidden' },
                roomStatus: { $ne: 'rented' },
                $or: [{ endDate: null }, { endDate: { $gte: new Date() } }],
            })
            .sort({ typeNews: -1, createdAt: -1 })
            .limit(30);

        const productData = products
            .map((product, index) => {
                const firstImg =
                    Array.isArray(product.images) && product.images.length > 0 ? product.images[0] : '';
                const postLink = `${clientUrl}/chi-tiet-tin-dang/${product._id}`;
                const formattedPrice = product.price
                    ? Number(product.price).toLocaleString('vi-VN') + ' VNĐ/tháng'
                    : 'Thoả thuận';
                const optionsText =
                    Array.isArray(product.options) && product.options.length > 0
                        ? product.options.join(', ')
                        : 'Cơ bản';

                return `[Phòng ${index + 1}]
- Tên phòng: ${product.title}
- Loại hình: ${categoryLabels[product.category] || product.category || 'Phòng trọ'}
- Giá thuê: ${formattedPrice}
- Diện tích: ${product.area ? `${product.area} m²` : 'Chưa cập nhật'}
- Địa chỉ: ${product.location || 'Chưa cập nhật'}
- Tiện ích: ${optionsText}
- Đường dẫn: ${postLink}
- Hình ảnh: ${firstImg || 'Không có'}`;
            })
            .join('\n\n');

        const prompt = `
Bạn là Trợ lý AI chính thức của hệ thống tìm kiếm & cho thuê phòng trọ Phòng Trọ XH.

THÔNG TIN HỆ THỐNG PHÒNG TRỌ XH:
- Chức năng chính: Tìm kiếm phòng trọ, nhà nguyên căn, căn hộ chung cư, căn hộ mini; Tìm kiếm thông minh bằng AI; Đặt lịch xem phòng miễn phí; Nhắn tin trực tiếp với chủ trọ; Lưu tin & so sánh phòng trọ.
- Vai trò tài khoản: Người thuê trọ (xem, lưu tin, nhắn tin, đặt lịch xem phòng miễn phí) và Chủ trọ (xác minh CCCD, nạp tiền qua VNPay/MoMo để đăng tin cho thuê, tin sẽ được Admin duyệt trước khi hiển thị).
- Liên hệ hỗ trợ: Hotline 0909 123 456, Email hotro@phongtroxh.vn, Khu vực Thủ Dầu Một, Bình Dương.

DANH SÁCH PHÒNG TRỌ CÒN PHÒNG ĐANG HOẠT ĐỘNG HIỆN CÓ:
${productData || 'Hiện chưa có phòng nào đang hoạt động.'}

CÂU HỎI CỦA NGƯỜI DÙNG: "${question}"

QUY TẮC BẮT BUỘC (PHẢI TUÂN THỦ TUYỆT ĐỐI):
1. PHẠM VI TRẢ LỜI: CHỈ trả lời các câu hỏi liên quan đến Phòng Trọ XH (tìm phòng, giá thuê, diện tích, địa chỉ, tiện ích, cách đăng ký/đăng nhập, cách đăng tin Chủ trọ, nạp tiền VNPay/MoMo, liên hệ hỗ trợ).
2. TỪ CHỐI NGOÀI PHẠM VI: Nếu câu hỏi KHÔNG liên quan đến phòng trọ hoặc hệ thống Phòng Trọ XH, chỉ đáp ngắn gọn: "Xin lỗi, tôi là trợ lý của Phòng Trọ XH nên chỉ hỗ trợ các thông tin liên quan đến tìm kiếm, thuê và đăng tin phòng trọ trên hệ thống."
3. TRUNG THỰC DỮ LIỆU THẬT: Chỉ sử dụng dữ liệu phòng trọ có trong danh sách trên, ưu tiên phòng khớp đúng ngân sách, tuyệt đối không bịa thêm phòng, giá hoặc link khác. Nhắc người dùng đăng nhập để xem số điện thoại và đặt lịch xem phòng.
4. ĐỊNH DẠNG KHI GỢI Ý PHÒNG: Với mỗi phòng gợi ý, ghi rõ:
   - Tên phòng: <Tên phòng trọ>
   - Giá thuê: <Giá thuê>
   - Địa chỉ: <Địa chỉ>
   - Đường dẫn chi tiết: <Link đường dẫn chính xác từ danh sách>
   - Hình ảnh: <Link hình ảnh chính xác từ danh sách nếu có>
5. TUYỆT ĐỐI KHÔNG sử dụng ký tự in đậm "**" trong câu trả lời.
`;

        const result = await model.generateContent(prompt);
        let answer = result.response.text();

        answer = answer.replace(/\*\*/g, '').trim();

        return answer;
    } catch (error) {
        console.log('Lỗi chatbot:', error);
        return 'Xin lỗi, hiện tại tôi chưa thể xử lý yêu cầu. Vui lòng thử lại sau.';
    }
}

module.exports = { askQuestion };
