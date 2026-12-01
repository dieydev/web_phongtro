# Danh sách Tính năng Hiện có, Người quản lý & Đề xuất Phát triển

> Tài liệu phân tích chi tiết toàn bộ tính năng đang hoạt động trên hệ thống **Phòng Trọ XH**, đối tượng sử dụng/quản lý tương ứng và các tính năng đề xuất mở rộng trong tương lai.

---

## 1. Bảng tổng hợp Tính năng hiện có & Người quản lý

Hệ thống gồm **4 nhóm đối tượng**:
- **Khách vãng lai**: Chưa đăng nhập.
- **Người thuê trọ (`user`)**: Tài khoản mặc định sau khi đăng ký.
- **Chủ trọ (`landlord`)**: Người thuê trọ đã gửi hồ sơ CCCD 2 mặt và được Admin duyệt nâng cấp.
- **Quản trị viên (`admin`)**: Toàn quyền quản lý hệ thống (`admin` / `isAdmin: true`).

| Nhóm tính năng | Tính năng chi tiết | Người sử dụng | Người quản lý / Kiểm soát |
| :--- | :--- | :--- | :--- |
| **Xác thực & Tài khoản** | Đăng ký, Đăng nhập thường, Đăng nhập Google OAuth | Khách vãng lai | Hệ thống (JWT + Cookie `httpOnly`) & **Admin** |
| | Quên mật khẩu & Đặt lại mật khẩu qua Email OTP | Tất cả tài khoản | Hệ thống (`Nodemailer`) |
| | Cập nhật thông tin cá nhân, Upload Avatar, Đổi mật khẩu | `user`, `landlord`, `admin` | Cá nhân chủ tài khoản |
| **Tìm kiếm & Xem tin** | Xem Trang chủ (Slider banner, Tin nổi bật, Tin mới, Gần bạn, Phân trang 9 tin/trang) | Tất cả | **Admin** (chỉ hiển thị tin `active` & chưa hết hạn) |
| | Tìm kiếm thường & Lọc đa tiêu chí (Từ khóa, Loại tin, Khu vực, Mức giá, Diện tích) | Tất cả | Hệ thống & **Admin** (thống kê từ khóa tìm kiếm) |
| | Tìm kiếm phòng trọ bằng AI (Hiểu ngôn ngữ tự nhiên + gợi ý trong tầm giá ±20%) | Tất cả | Hệ thống (Gemini AI + MongoDB) |
| | Chatbot AI hỗ trợ tư vấn (Giới hạn trong phạm vi Phòng Trọ XH) | Tất cả | Hệ thống (`chatbot.js`) |
| | Xem chi tiết bài đăng (Hình ảnh, giá điện/nước/internet, tiện nghi, bản đồ vị trí) | Tất cả | **Chủ trọ** (chủ bài) & **Admin** |
| **Tương tác Người thuê** | Lưu / Bỏ lưu tin yêu thích (Thả tim) | `user`, `landlord`, `admin` | Cá nhân người dùng |
| | Nhắn tin Real-time với Chủ trọ (Socket.IO, danh sách trò chuyện thu gọn trên Header, đếm tin chưa đọc) | `user`, `landlord`, `admin` | Cá nhân tham gia hội thoại |
| **Nâng cấp lên Chủ trọ** | Gửi yêu cầu trở thành Chủ trọ (Họ tên, SĐT, Số CCCD, Ảnh CCCD mặt trước & mặt sau, Địa chỉ trọ) | `user` | **Admin** (xem ảnh CCCD & Duyệt / Từ chối) |
| **Quản lý Tin đăng (Chủ trọ)** | Nạp tiền vào ví tài khoản (VNPay / MoMo) | `user`, `landlord` | Hệ thống cổng thanh toán & **Admin** (theo dõi lịch sử) |
| | Đăng tin cho thuê mới (Tự điền tên/SĐT, chọn gói VIP/Thường & thời hạn, upload nhiều ảnh, tự cập nhật bản đồ) | `landlord`, `admin` | **Admin** (bài mới mặc định `inactive`, chờ Admin duyệt) |
| | Sửa thông tin & ảnh bài đăng cá nhân, Xóa bài đăng cá nhân | `landlord` (bài của mình), `admin` | **Chủ trọ** (bài của mình) & **Admin** |
| **Quản trị Hệ thống (`/admin`)** | Dashboard Tổng quan (4 KPI + 4 biểu đồ: Tin đăng 7 ngày, Doanh thu 7 ngày, Tỷ lệ loại phòng, Phương thức nạp tiền) | `admin` | **Admin** |
| | Thông báo Real-time (Chuông + Popup khi có bài chờ duyệt hoặc yêu cầu Chủ trọ mới) | `admin` | **Admin** |
| | Quản lý & Duyệt bài đăng (Lọc Tất cả / Chờ duyệt / Đã duyệt / VIP; Duyệt, Từ chối kèm email, Xem, Sửa, Xóa mọi bài) | `admin` | **Admin** |
| | Quản lý Người dùng & Xét duyệt CCCD (Lọc Tất cả / Chủ trọ / Người thuê; Xem ảnh CCCD 2 mặt; Duyệt/Từ chối Chủ trọ; Đổi role) | `admin` | **Admin** |
| | Quản lý Giao dịch nạp tiền (Theo dõi lịch sử thanh toán VNPay / MoMo) | `admin` | **Admin** |
| | Quản lý Từ khóa tìm kiếm (Xem thống kê xu hướng tìm kiếm của người dùng) | `admin` | **Admin** |

---

## 2. Chi tiết Quyền quản lý theo từng Vai trò

### 2.1. Người thuê trọ (`user`)
- **Tự quản lý**: Hồ sơ cá nhân, mật khẩu, danh sách tin đã thích, lịch sử tin nhắn với chủ trọ.
- **Không được phép**: Đăng tin cho thuê phòng trực tiếp (phải gửi hồ sơ CCCD 2 mặt để Admin xác minh và cấp quyền `landlord`).

### 2.2. Chủ trọ (`landlord`)
- **Tự quản lý**: Toàn bộ quyền của `user` + Ví tiền cá nhân, tạo tin đăng mới, chỉnh sửa hoặc xóa các bài viết do chính mình tạo.
- **Chịu sự kiểm soát của Admin**: Mọi bài đăng mới đều phải qua bước Admin xét duyệt (`active` / `cancel`) trước khi hiển thị công khai.

### 2.3. Quản trị viên (`admin`)
- **Quản lý toàn diện**:
  - Kiểm duyệt nội dung bài đăng (duyệt, từ chối gửi mail thông báo, chỉnh sửa hoặc xóa bài vi phạm).
  - Xác minh danh tính Chủ trọ qua ảnh CCCD mặt trước/mặt sau và phân quyền người dùng (`user` / `landlord` / `admin`).
  - Giám sát doanh thu nạp tiền, thống kê bài đăng và từ khóa tìm kiếm trên Dashboard.

---

## 3. Đề xuất các Tính năng cần phát triển trong Tương lai

### 3.1. Nhóm tính năng cho Người thuê trọ
1. **Trang / Tab "Tin đã lưu" riêng biệt**:
   - Hiển thị danh sách các phòng đã thả tim ngay trong menu `Tài khoản` hoặc `Trang cá nhân` để người thuê dễ dàng so sánh và xem lại.
2. **Đánh giá, Bình luận & Báo cáo tin giả (`DetailPost`)**:
   - Cho phép người dùng đã đăng nhập chấm điểm sao, để lại nhận xét thực tế sau khi xem phòng.
   - Thêm nút **Báo cáo tin sai sự thật / lừa đảo** gửi thẳng về trang quản trị của Admin.
3. **Đặt lịch hẹn xem phòng trực tuyến**:
   - Người thuê chọn ngày giờ muốn đến xem phòng ngay trên bài đăng; hệ thống gửi thông báo/tin nhắn xác nhận cho Chủ trọ.
4. **So sánh 2–3 phòng trọ cạnh nhau**:
   - So sánh nhanh giá thuê, diện tích, giá điện nước, nội thất và khoảng cách.

### 3.2. Nhóm tính năng cho Chủ trọ
5. **Chuông thông báo Real-time cho Chủ trọ trên Web**:
   - Ngoài gửi email, hiển thị thông báo trực tiếp trên Header khi Admin duyệt/từ chối bài đăng, duyệt hồ sơ CCCD, hoặc sắp hết hạn tin đăng.
6. **Quản lý trạng thái "Còn phòng / Đã cho thuê" & Gia hạn tin nhanh**:
   - Cho phép Chủ trọ bật/tắt trạng thái hết phòng mà không cần xóa bài, hoặc gia hạn/đẩy tin VIP bằng số dư ví chỉ với 1 nút bấm.
7. **Thống kê lượt xem & lượt quan tâm từng bài đăng**:
   - Cho Chủ trọ biết bài đăng có bao nhiêu lượt xem, bao nhiêu người lưu tin và nhắn tin hỏi phòng.

### 3.3. Nhóm tính năng cho Admin & Hệ thống
8. **Quản lý Báo cáo vi phạm & Gỡ tin tự động**:
   - Mục riêng trong Sidebar Admin để xử lý các tin bị người dùng báo cáo lừa đảo, trùng lặp hoặc sai giá.
9. **Cấu hình Bảng giá gói đăng tin động**:
   - Cho phép Admin tùy chỉnh giá gói Thường/VIP và số ngày hiển thị trực tiếp từ giao diện thay vì hard-code.
10. **Lưu trữ ảnh đám mây (Cloudinary / AWS S3)**:
    - Chuyển ảnh bài đăng, avatar và ảnh CCCD từ thư mục cục bộ (`server/src/uploads/images/`) lên Cloud Storage để an toàn dữ liệu và sẵn sàng deploy lên Render/Railway/Vercel.
11. **Kiểm tra trùng lặp / Làm sạch dữ liệu mẫu & Tự động ẩn tin hết hạn**:
    - Bổ sung cron job tự động cập nhật trạng thái tin hết hạn (`endDate`) và dọn dẹp ảnh rác không còn sử dụng.

