# BÁO CÁO GIAI ĐOẠN 4: RÀ SOÁT VÀ HOÀN THIỆN HỆ THỐNG PHÒNG TRỌ XH

> Thời điểm hoàn thành & kiểm thử: `2026-11-30`

---

## 1. Phân loại trạng thái rà soát ban đầu (Trước Giai đoạn 4)

### 1.1. Đã hoàn thành và hoạt động chính xác
- Đăng ký / Đăng nhập thường, Google OAuth, Quên mật khẩu OTP, JWT + Cookie `httpOnly` + Refresh Token.
- Tìm kiếm thường đa tiêu chí, phân trang 9 tin/trang, trang chi tiết bài đăng, luồng khách vãng lai xem tự do và chỉ yêu cầu đăng nhập khi liên hệ.
- So sánh nhiều phòng trọ (`CompareBar`), gợi ý phòng tương tự (`GET /api/similar-posts/:id`), xuất CSV/Excel (`exportToCsv`), phân tích xu hướng từ khóa tìm kiếm, phát hiện bài trùng lặp & rủi ro (`PostRiskAnalyzer`).

### 1.2. Đã có nhưng chưa hoàn thiện
- **Hồ sơ Chủ trọ (KYC CCCD)**: Thiếu trạng thái yêu cầu bổ sung (`need_more_info`), thu hồi quyền (`revoked`), xác minh lại CCCD, phát hiện CCCD trùng lặp và hiển thị lý do từ Admin.
- **Lịch hẹn xem phòng**: Thiếu đổi lịch của người thuê, đề xuất giờ mới từ chủ trọ, và kiểm tra trùng khung giờ.
- **Đánh giá phòng trọ**: Chưa ràng buộc phải hoàn thành lịch hẹn mới được đánh giá và chưa có phản hồi đánh giá từ chủ trọ.
- **Quản trị & Đối soát**: Chưa có nhật ký kiểm duyệt/phân quyền (`AuditLog`), khóa/cảnh báo tài khoản, quản lý danh mục/tiện nghi/banner/chính sách, hỗ trợ & hoàn tiền, đối soát giao dịch và 2FA Admin.

### 1.3. Đã có nhưng sai nghiệp vụ (Đã sửa ở Giai đoạn 4)
- **Nạp tiền & Đăng bài**: Trước đây `user` thường và `admin` đều gọi được API nạp tiền/đăng bài; `createPost` trừ thẳng ví khi chờ duyệt và không hoàn lại khi từ chối; thời hạn `endDate` tính ngay khi gửi bài thay vì khi được duyệt; `adminUpdatePost` cho phép Admin tự sửa giá thuê/địa chỉ của chủ trọ; `deletePost` dùng xóa cứng thay vì Soft Delete.
- **Thanh toán VNPay/MoMo**: Callback `/api/check-payment-vnpay` và `/api/check-payment-momo` trước đây không xác thực chữ ký HMAC/checksum và không kiểm tra giao dịch trùng lặp (`transactionRef`), dễ bị replay hoặc giả mạo URL.
- **Chatbot & AI Search**: Chatbot cũ chưa lọc phòng `roomStatus !== 'rented'`, `visibility !== 'hidden'`, `isDeleted !== true` và `endDate >= now`.

### 1.4. Chưa triển khai (Đã bổ sung ở Giai đoạn 4)
- Chặn người dùng & báo cáo tin nhắn vi phạm; theo dõi kết quả xử lý báo cáo của người thuê; yêu cầu xóa tài khoản.
- Lưu bản nháp, xem trước bài đăng, hủy bài chờ duyệt hoàn tiền tạm giữ, tạm ẩn/hiển thị lại bài đã duyệt, quản lý số lượng phòng còn trống, lịch sử biến động số dư, gửi yêu cầu hỗ trợ giao dịch & hoàn tiền.
- Tách riêng 4 chỉ số tài chính trên Dashboard (Tổng tiền nạp / Số dư khả dụng / Số dư tạm giữ / Doanh thu phí dịch vụ thực thu / Hoàn tiền).
- Rate-limit OTP & khóa tạm sau 5 lần đăng nhập sai liên tiếp; Admin 2FA.

---

## 2. Danh sách chức năng được bổ sung & sửa đổi nghiệp vụ

### 2.1. Người thuê trọ (`user`)
- Theo dõi đầy đủ trạng thái hồ sơ Chủ trọ (`none`, `pending`, `need_more_info`, `rejected`, `revoked`, `approved`) kèm lý do từ Admin và nút **Bổ sung & gửi lại hồ sơ**.
- Tab **Báo cáo của tôi** (`MyReports`) theo dõi kết quả xử lý báo cáo bài đăng & tin nhắn.
- **Chặn người dùng** & **Báo cáo tin nhắn vi phạm** ngay trong cửa sổ chat `Messager`; quản lý danh sách đã chặn tại tab **Chặn & Tài khoản** (`AccountSecurity`).
- **Thay đổi / hủy lịch hẹn** xem phòng (`POST /api/bookings/reschedule`), đồng ý lịch đề xuất từ chủ trọ.
- Ràng buộc **chỉ đánh giá sau khi hoàn thành lịch hẹn** (`booking.status === 'completed'`).
- Gửi **Yêu cầu xóa tài khoản** (Soft Delete sau khi Admin phê duyệt đối soát) và xem Điều khoản/Chính sách bảo mật động.

### 2.2. Chủ trọ (`landlord`)
- **Lưu bản nháp** (`approvalStatus: 'draft'`) miễn phí và **Xem trước bài đăng** trước khi gửi duyệt.
- **Tạm giữ số dư** khi gửi bài chờ duyệt -> **Khấu trừ** & **bắt đầu tính thời hạn** khi Admin duyệt -> **Hoàn trả số dư tạm giữ** nếu bị từ chối hoặc chủ trọ tự hủy bài đang chờ duyệt.
- Hiển thị lý do từ chối (`rejectReason`), chỉnh sửa & gửi duyệt lại.
- Tách riêng trạng thái **Kiểm duyệt / Hiển thị / Tình trạng phòng (`availableRooms`) / Gói tin**, cho phép **Tạm ẩn / Hiển thị lại** bài đã duyệt mà không mất phí duyệt lại.
- Xem **Lịch sử biến động số dư** (`BalanceTransaction`), gửi **Yêu cầu hỗ trợ giao dịch / hoàn tiền**.
- Kiểm tra & cảnh báo **Lịch hẹn bị trùng**, hỗ trợ **Đề xuất đổi giờ xem phòng** (`reschedule_proposed`), **Phản hồi đánh giá**, và **Xác minh lại định danh CCCD** khi cần.

### 2.3. Quản trị viên (`admin`) & Bảo mật
- Khóa/mở khóa, gửi cảnh báo vi phạm, thu hồi quyền Chủ trọ, yêu cầu bổ sung hồ sơ CCCD, cảnh báo **trùng lặp số CCCD** giữa các tài khoản.
- Khóa quyền **Admin không tự đăng tin, không nạp ví đăng tin, không tự ý sửa giá thuê hoặc thông tin thực tế của chủ trọ** (chỉ điều chỉnh hiển thị/kiểm duyệt).
- Quản lý **Bảng giá gói dịch vụ**, **Danh mục loại phòng**, **Tiện nghi**, **Banner trang chủ**, **Điều khoản & Chính sách bảo mật**, dọn dẹp ảnh rác (>24h không gắn dữ liệu).
- **Đối soát giao dịch**, **Xử lý yêu cầu hỗ trợ & hoàn tiền**, **Nhật ký hoạt động & Lịch sử kiểm duyệt/phân quyền (`AuditLog`)**.
- **Xác thực hai lớp (2FA)** cho tài khoản Admin (có nút bật/tắt trên Header Admin), giới hạn tốc độ OTP/đăng nhập (`rateLimit.js` + khóa 15 phút sau 5 lần sai mật khẩu).
- **Xác thực chữ ký VNPay/MoMo** & chống replay bằng `transactionRef` unique; cập nhật số dư nguyên tử; **Soft Delete** bảo toàn dữ liệu đối soát.

---

## 3. Danh sách File đã thêm / sửa đổi (Giai đoạn 4)

### Backend (`server/src/`)
- **Models**: `users.model.js`, `post.model.js`, `RechargeUser.model.js`, `booking.model.js`, `review.model.js`, `report.model.js`, `balanceTransaction.model.js` *(mới)*, `supportRequest.model.js` *(mới)*, `auditLog.model.js` *(mới)*, `siteConfig.model.js` *(mới)*.
- **Auth & Middleware & Services**: `auth/checkAuth.js`, `middleware/rateLimit.js` *(mới)*, `services/auditService.js` *(mới)*, `services/balanceService.js` *(mới)*.
- **Controllers & Routes & Utils**: `payments.controller.js`, `payments.routes.js`, `posts.controller.js`, `posts.routes.js`, `users.controller.js`, `users.routes.js`, `booking.controller.js`, `booking.routes.js`, `review.controller.js`, `review.routes.js`, `report.controller.js`, `report.routes.js`, `messager.controller.js`, `support.controller.js` *(mới)*, `support.routes.js` *(mới)*, `routes/index.js`, `utils/AISearch/AISearch.js`, `utils/Chatbot/chatbot.js`.

### Frontend (`client/src/`)
- `config/request.jsx`, `Components/Header/Header.jsx`, `Components/HomePage/HomePage.jsx`, `utils/Messager/Messager.jsx`, `Pages/LoginUser/LoginUser.jsx`, `Pages/DetailPost/DetailPost.jsx`.
- `Pages/InfoUser/InfoUser.jsx`, `Pages/InfoUser/Components/BookingManager/BookingManager.jsx`, `Pages/InfoUser/Components/ManagerPost/AddPostForm.jsx`, `Pages/InfoUser/Components/ManagerPost/ManagerPost.jsx`, `Pages/InfoUser/Components/RechargeUser/RechargeUser.jsx`, `Pages/InfoUser/Components/MyReports/MyReports.jsx` *(mới)*, `Pages/InfoUser/Components/AccountSecurity/AccountSecurity.jsx` *(mới)*.
- `Pages/Admin/Index.jsx`, `Admin/Components/Dashborad/Dashborad.jsx`, `Admin/Components/ManagerUser/ManagerUser.jsx`, `Admin/Components/ManagerPost/ManagerPost.jsx`, `Admin/Components/ManagerRechange/ManagerRechange.jsx`, `Admin/Components/ManagerSupport/ManagerSupport.jsx` *(mới)*, `Admin/Components/ManagerSiteConfig/ManagerSiteConfig.jsx` *(mới)*, `Admin/Components/ManagerAuditLogs/ManagerAuditLogs.jsx` *(mới)*.

---

## 4. Kết quả kiểm thử thực tế (Đã chạy sau chỉnh sửa cuối cùng)

- **Kiểm tra cú pháp toàn bộ Backend (`node -c` trên mọi file `server/src/**/*.js`)**: Đạt `100%` (`exit code 0`).
- **Build Production Frontend (`npm run build` tại `client/`)**: Đạt `100%` (`✓ 6926 modules transformed`, `exit code 0`).
- **Kiểm thử tích hợp API đa vai trò thực tế (`phase4_e2e_test.mjs` trên `http://localhost:3000` + MongoDB)**: **17/17 ca đạt**:
  1. Guest xem tin công khai, gợi ý, cấu hình, bảng giá thành công (`200`), bị che SĐT (`***`), bị chặn các API liên hệ/CCCD.
  2. Đăng ký không thể tự nâng quyền `admin`.
  3. Tenant bị chặn nạp tiền, bị chặn đăng bài, bị chặn `/admin`.
  4. Admin bị chặn tự đăng bài và tự nạp ví đăng tin.
  5. KYC CCCD kiểm tra đủ 12 số, hỗ trợ `need_more_info` -> gửi lại -> duyệt lên `landlord`.
  6. Callback VNPay/MoMo giả mạo chữ ký bị từ chối (`redirect payment_status=failed`), không cộng tiền.
  7. Thiếu số dư bị chặn gửi duyệt, nhưng lưu bản nháp miễn phí thành công.
  8. Yêu cầu hoàn tiền được Admin duyệt cộng ví nguyên tử & ghi `BalanceTransaction`.
  9. Gửi duyệt giữ số dư -> Từ chối hoàn giữ -> Gửi lại giữ phí -> Duyệt khấu trừ & bắt đầu đếm hạn `endDate`.
  10. Admin gọi `adminUpdatePost` không thể thay đổi giá thuê (`price` giữ nguyên), chỉ đổi `visibility`/`status`.
  11. Chủ trọ cập nhật `availableRooms` & tạm ẩn/hiện lại bài viết hoạt động chính xác.
  12. Đánh giá bị chặn trước khi hoàn thành lịch hẹn; chống đặt trùng khung giờ đã xác nhận; cho phép đánh giá & chủ trọ phản hồi sau khi hoàn thành lịch hẹn.
  13. Chặn người dùng ngăn gửi tin nhắn; theo dõi báo cáo của tôi hoạt động chính xác.
  14. Chỉ số tài chính tách biệt (`totalServiceFee`, `totalUnusedBalance`, `totalHeldBalance`), `AuditLog` ghi nhận đầy đủ, Soft Delete hoạt động chính xác.

---

## 5. Giới hạn / Điểm cần lưu ý khi đưa lên Production
1. **Thanh toán VNPay/MoMo**: Hiện đang dùng thông số Sandbox mặc định ở môi trường dev; khi deploy Production cần điền đầy đủ biến môi trường thật (`MOMO_*`, `VNPAY_*`, `SERVER_URL`, `CLIENT_URL`). Hiện chưa kiểm thử giao dịch tiền thật với cổng VNPay/MoMo Production.
2. **Email SMTP & 2FA Admin**: Tài khoản `admin` mặc định đang để `twoFactorEnabled: false` và dùng username `admin` (không phải email `@`); Admin cần cập nhật email thật và cấu hình OAuth2 Gmail (`EMAIL_USER`, `CLIENT_ID`, `CLIENT_SECRET`, `REFRESH_TOKEN`) trước khi bật 2FA.
3. **Lưu trữ ảnh**: Ảnh vẫn đang lưu trên ổ đĩa local của server (`uploads/images`, `uploads/cccd`); khi deploy lên nền tảng ephemeral (Render/Railway), cần tích hợp Cloud Storage (Cloudinary/S3).

