# Tài liệu Đồ án: Phòng Trọ XH (`phongtro-main`)

> Tài liệu tổng hợp toàn bộ thông tin kỹ thuật, tính năng, phân quyền, API, cấu hình môi trường, lịch sử cập nhật và định hướng cải thiện của đồ án.

---

## 1. Tổng quan & Công nghệ sử dụng

- **Tên dự án**: Phòng Trọ XH — Nền tảng tìm kiếm & cho thuê phòng trọ trực tuyến tích hợp AI.
- **Repository**: `https://github.com/haosimla365-stack/web_phongtro.git` (nhánh `main`).
- **Frontend (`client/`)**: React 18, Vite 6, React Router DOM 7, Ant Design 5, `@ant-design/plots` 2, `react-slick`, `socket.io-client`, Axios, SCSS Modules.
- **Backend (`server/`)**: Node.js, Express 5, MongoDB (Mongoose 8), Socket.IO 4, JWT + Cookie (`httpOnly`, `SameSite=Lax`), Bcrypt, Multer, Nodemailer, Google Generative AI (Gemini `gemini-3.5-flash-lite`), VNPay / MoMo.
- **Cổng chạy Local**:
  - MongoDB: `mongodb://localhost:27017/phongtroxh`
  - Backend: `http://localhost:3000` (`cd server && npm run dev` hoặc `node src/server.js`)
  - Frontend: `http://localhost:5173` (`cd client && npm run dev`)

---

## 2. Cấu trúc thư mục chính

```text
phongtro-main/
├── client/                  # Giao diện React + Vite
│   ├── src/
│   │   ├── assets/images/   # Logo (logo.png), 3 ảnh Hero Banner (hero-banner-1..3.jpg), ảnh mặc định
│   │   ├── Components/      # Header, Footer, Layout, HomePage, CardBody
│   │   ├── Pages/           # Admin, InfoUser, DetailPost, AISearch, LoginUser, RegisterUser, ForgotPassword
│   │   ├── config/          # request.jsx (Axios + API_URL + interceptor refresh token)
│   │   ├── hooks/           # useSocket, useStore, useDebounce
│   │   ├── routes/          # index.jsx (tách chunk bằng React.lazy)
│   │   └── utils/           # Chatbot, ChatMiniList, GlobalMessaging, Messager, ChatButton
│   ├── .env                 # Biến môi trường Frontend (gitignored)
│   └── .env.example         # Mẫu biến môi trường Frontend
├── server/                  # API Express + Socket.IO
│   ├── src/
│   │   ├── auth/            # checkAuth.js (authUser, authLandlord, authAdmin)
│   │   ├── config/          # ConnectDB.js
│   │   ├── controllers/     # users, posts, payments, messager, favourite
│   │   ├── models/          # users, post, RechargeUser, Messager, favourite, apiKey, keyWordSearch, otp
│   │   ├── routes/          # index.js, users, posts, payments, messenger, favourite
│   │   ├── services/        # tokenSevices.js, socketServices.js
│   │   ├── uploads/images/  # Ảnh bài đăng, avatar, ảnh CCCD upload qua Multer
│   │   └── utils/           # AISearch, Chatbot, SendMail (Approve, Reject, ForgotPassword)
│   ├── .env                 # Biến môi trường Backend (gitignored)
│   └── .env.example         # Mẫu biến môi trường Backend
└── docs/
    └── PROJECT_INFO.md      # Tài liệu tổng hợp & lịch sử cập nhật dự án
```

---

## 3. Phân quyền & Tài khoản

Hệ thống có **3 vai trò** (`role` trong `users.model.js`, đồng bộ cùng `isAdmin`):

| Vai trò | Giá trị `role` | Quyền hạn chính |
| :--- | :--- | :--- |
| **Người thuê trọ** | `user` (mặc định) | Xem tin, lọc, phân trang, tìm kiếm thường & AI, hỏi Chatbot, lưu tin yêu thích, nhắn tin real-time, sửa thông tin cá nhân & đổi mật khẩu. Có thể gửi hồ sơ xác minh (họ tên, SĐT, số CCCD, ảnh CCCD 2 mặt, địa chỉ trọ) xin nâng cấp lên Chủ trọ. |
| **Chủ trọ** | `landlord` | Toàn bộ quyền của `user` + Nạp tiền (VNPay/MoMo), đăng tin mới (`POST /api/create-post`), sửa/xóa bài viết cá nhân (`POST /api/update-post`, `POST /api/delete-post`). |
| **Quản trị viên** | `admin` (`isAdmin: true`) | Truy cập `/admin`, xem Dashboard 4 biểu đồ, duyệt/từ chối bài đăng, sửa/xóa mọi bài đăng, nhận thông báo real-time bài chờ duyệt & yêu cầu Chủ trọ, xem hồ sơ CCCD & xét duyệt nâng cấp Chủ trọ, phân quyền `role` người dùng, xem lịch sử giao dịch & từ khóa tìm kiếm. |

- **Tài khoản Admin mặc định**:
  - Tài khoản: `admin`
  - Mật khẩu: `hao123`

---

## 4. Các tính năng đã triển khai

### 4.1. Giao diện người dùng (Frontend)
- **Header**: Logo `PhongTroXH` (`mix-blend-mode: multiply` trên nền kem ấm), thanh điều hướng gồm `Trang chủ`, `Tìm phòng`, `Khu vực` (dropdown lọc theo khu vực), `Cẩm nang` (modal hướng dẫn thuê & đăng tin), `Tin nhắn` (tích hợp `ChatMiniList` có badge chưa đọc), `Tài khoản` (dropdown Đăng nhập/Đăng ký hoặc Trang cá nhân/Admin/Đăng xuất) và nút **`Đăng Trọ ngay`**.
- **Trang chủ (`HomePage`)**:
  - Hero Banner Slider (`react-slick`) với 3 ảnh phòng trọ thực tế đơn giản.
  - Thanh Tab danh mục + ô tìm kiếm **tách riêng 2 chế độ**: **`Tìm kiếm`** thường (lọc từ khóa `keyword` + bộ lọc Loại tin, Mức giá, Diện tích trực tiếp trên Trang chủ) và **`Tìm AI`** (chuyển sang trang Tìm kiếm AI gợi ý theo tầm giá).
  - 3 thẻ ưu đãi dạng Slider.
  - Lưới **Phòng trọ nổi bật** 3 cột + phân trang (`9` tin/trang), chỉ hiển thị bài `active` và chưa hết hạn (`endDate`).
  - Mục **Tin mới đăng** & **Gần bạn** (2 cột) + **Footer** 4 cột đầy đủ.
- **Tìm kiếm AI (`/search/:value`) & Chatbot AI**:
  - `AiSearch` phân tích tầm giá và nhu cầu tự nhiên, trả về danh sách bài khớp nhất (kèm gợi ý giá gần nhất ±20% từ MongoDB).
  - Chatbot AI góc dưới phải màn hình, chỉ trả lời đúng trọng tâm trong phạm vi hệ thống Phòng Trọ XH (từ chối câu hỏi ngoài lề như thời tiết, giải trí...).
- **Chat Real-time**:
  - `Messager`, `GlobalMessaging`, `ChatMiniList` đồng bộ tông đỏ – kem ấm, có animation và không che giao diện.
- **Trang cá nhân (`/trang-ca-nhan`)**:
  - Thông tin cá nhân (upload avatar), Đổi mật khẩu, Nạp tiền (VNPay / MoMo).
  - Quy trình nâng cấp lên Chủ trọ (`request-landlord`) bắt buộc nhập số CCCD và tải ảnh **CCCD mặt trước & mặt sau**, chờ Admin xét duyệt.
  - Quản lý bài viết (dành cho `landlord` & `admin`): tạo bài tự điền tên/SĐT, tự động cập nhật bản đồ, kiểm tra số dư ví, sửa bài & ảnh, xóa bài.
- **Trang quản trị (`/admin`)**:
  - Tông màu trắng – kem dịu mắt, logo mới, chuông thông báo + toast popup real-time (`newPostPending`, `newLandlordRequest`) + badge đếm trên mục **Duyệt bài đăng**.
  - Sidebar phân nhóm đầy đủ: **Tổng quan**, **Quản lý người dùng** (`Tất cả / Chủ trọ / Người thuê trọ`), **Quản lý bài viết** (`Tất cả / Duyệt bài đăng / Tin đã duyệt / Tin VIP nổi bật`), **Quản lý giao dịch**, **Từ khóa tìm kiếm**, **Về trang chủ** và **Đăng xuất**.
  - Dashboard với 4 KPI + 4 biểu đồ (`Column` tin đăng 7 ngày, `Area` doanh thu 7 ngày, 2 `Pie` Donut loại phòng & phương thức nạp tiền).
  - Quản lý người dùng (lọc theo role, xem hồ sơ CCCD 2 mặt, duyệt/từ chối Chủ trọ, đổi role `user` / `landlord` / `admin`), Quản lý & Duyệt bài viết (lọc trạng thái/VIP, Duyệt/Từ chối trực tiếp, Xem chi tiết, Sửa thông tin & Upload/Xóa ảnh, Xóa bài).

---

## 5. Danh sách API chính (Backend)

- **Auth & User**:
  - `POST /api/register`, `POST /api/login`, `POST /api/login-google`
  - `GET /api/auth`, `GET /api/logout`, `GET /api/refresh-token`
  - `POST /api/update-user`, `POST /api/change-password`, `POST /api/forgot-password`, `POST /api/reset-password`
  - `POST /api/request-landlord` (`authUser`)
- **Posts**:
  - `GET /api/get-posts`, `GET /api/get-post-by-id`, `GET /api/get-new-post`, `GET /api/get-post-vip`, `GET /api/post-suggest`
  - `GET /api/get-post-by-user-id`, `POST /api/create-post` (`authLandlord`), `POST /api/update-post` (`authLandlord`), `POST /api/toggle-room-status` (`authLandlord`), `POST /api/renew-post` (`authLandlord`), `POST /api/upgrade-post-vip` (`authLandlord`), `POST /api/delete-post`, `GET /api/similar-posts/:id`
- **Admin (`authAdmin`)**:
  - `GET /admin`, `GET /api/get-users`, `POST /api/admin/update-user-role`, `POST /api/admin/approve-landlord`
  - `GET /api/get-admin-stats`, `GET /api/get-recharge-stats`
  - `GET /api/get-all-posts` (kèm phân tích trùng lặp & dấu hiệu lừa đảo), `POST /api/approve-post`, `POST /api/reject-post`, `POST /api/admin/update-post`, `POST /api/admin/delete-post`
  - `GET /api/admin/reports`, `POST /api/admin/handle-report`, `POST /api/admin/pricing`
- **Booking, Review, Report, Pricing, Notification**:
  - `POST /api/bookings`, `GET /api/bookings/my`, `GET /api/bookings/landlord`, `POST /api/bookings/status`
  - `POST /api/reviews`, `GET /api/reviews/:postId`
  - `POST /api/reports`, `GET /api/pricing`
  - `GET /api/notifications`, `POST /api/notifications/read`, `POST /api/notifications/read-all`
- **AI & Search**:
  - `POST /chat`, `GET /ai-search`, `GET /api/search`, `POST /api/add-search-keyword`, `GET /api/get-search-keyword`
- **Payments, Uploads & Bảo mật CCCD, Chat, Favourite**:
  - `POST /api/payments`, `GET /api/check-payment-vnpay`, `GET /api/check-payment-momo`
  - `POST /api/upload-images`, `POST /api/upload-image`, `POST /api/upload-cccd` (`authUser`), `GET /api/cccd-image/:filename` (`authUser` - chỉ chính chủ & Admin)
  - `POST /api/create-message`, `GET /api/get-messages`, `GET /api/get-messages-by-user-id`, `POST /api/mark-message-read`, `POST /api/mark-all-messages-read`
  - `POST /api/create-favourite`, `POST /api/delete-favourite`, `GET /api/get-favourite`

---

## 6. Lịch sử cập nhật

- **2026-11-28**:
  - Thiết kế lại giao diện Trang chủ (Header, Hero Banner Slider phòng trọ đơn giản, thanh tìm kiếm & bộ lọc 4 tiêu chí, thẻ ưu đãi, lưới 3 cột, phân trang `9` tin/trang, Footer 4 cột).
  - Cập nhật logo mới (`logo.png`) cho cả Header, Footer và Admin Sidebar; tinh chỉnh màu Admin dịu mắt hơn.
  - Sửa luồng Đăng ký / Đăng nhập (cấu hình cookie `SameSite=Lax`, sửa Google OAuth trên trang Đăng ký, mở rộng CORS, cập nhật Google Client ID mới `977382288956-...`).
  - Thêm phân quyền 3 vai trò (`user`, `landlord`, `admin`), tài khoản Admin (`admin` / `hao123`), quy trình xác minh Chủ trọ kèm số CCCD & ảnh CCCD mặt trước/sau chờ Admin duyệt.
  - Hoàn thiện Sidebar Admin phân nhóm đầy đủ, chuông thông báo real-time (`newPostPending`, `newLandlordRequest`), bảng bài viết không bị che cột, tính năng sửa/xóa/duyệt bài đăng trực tiếp.
  - Chuyển `Trò chuyện gần đây` lên Header, đồng bộ màu sắc đỏ – kem ấm và thêm animation cho toàn bộ phần chat.
  - Tối ưu tốc độ tải bằng `React.lazy` + `Suspense`, lọc bài `active` & chưa hết hạn `endDate`, tách riêng Tìm kiếm thường và Tìm kiếm AI (gợi ý trong tầm giá), cập nhật Gemini API key & giới hạn Chatbot chỉ trả lời trong phạm vi dự án.
  - Chuyển cấu hình URL sang biến môi trường (`VITE_API_URL`, `SERVER_URL`, `PORT`), bổ sung `.env.example`, kết nối GitHub và tạo tài liệu `docs/PROJECT_INFO.md` & `docs/FEATURES_AND_ROADMAP.md`.
- **2026-11-30**:
  - Mở toàn bộ luồng xem cho **khách vãng lai**: mở khóa `/api/post-suggest` bằng `optionalAuthUser`, sửa interceptor 401 khi chưa đăng nhập, che số điện thoại ở trang chủ/chi tiết đối với khách và chỉ yêu cầu đăng nhập (có quay lại đúng trang bài đăng qua `?redirect=...`) khi khách bấm xem SĐT, nhắn tin, đặt lịch hoặc lưu tin.
  - **Hoàn thiện Mức 1 (Nghiệp vụ cốt lõi)**: Quản lý trạng thái còn phòng (`available`/`rented`), quản lý & gia hạn thời hạn bài đăng (`endDate`), báo cáo & xử lý vi phạm (`ManagerReport`), siết chặt bảo mật dữ liệu & ảnh CCCD (`/api/upload-cccd`, `/api/cccd-image/:filename` không phục vụ static công khai, ẩn `password`, che `cccdNumber`, kiểm tra 12 số).
  - **Hoàn thiện Mức 2 (Hoàn thiện trải nghiệm)**: Đặt lịch xem phòng 2 chiều (Người thuê & Chủ trọ), Tab quản lý danh sách tin đã lưu (`SavedPosts`), nâng cấp tin lên VIP, chuông thông báo real-time trên Header (`NotificationBell`), quản lý bảng giá gói dịch vụ động (`ManagerPricing`), thống kê lượt xem & hiệu suất bài đăng cho chủ trọ, đánh giá sao sau khi xem phòng.
  - **Hoàn thiện Mức 3 (Nâng cao và mở rộng)**: So sánh tối đa 3 phòng trọ (`CompareBar`), gợi ý phòng trọ tương tự theo nhu cầu, phát hiện bài đăng trùng lặp & dấu hiệu lừa đảo (`PostRiskAnalyzer`), biểu đồ phân tích xu hướng tìm kiếm, xuất báo cáo thống kê CSV/Excel (`exportToCsv`).
  - **Giai đoạn 4 (Rà soát & Hoàn thiện hệ thống)**: Chi tiết toàn bộ báo cáo kiểm thử và rà soát tại [PHASE4_AUDIT_AND_REPORT.md](file:///c:/Users/_delL/Downloads/phongtro-main/docs/PHASE4_AUDIT_AND_REPORT.md).

---

## 7. Hướng phát triển tiếp theo (Hạ tầng Deploy)

1. **Lưu trữ ảnh trên đám mây (Cloudinary / AWS S3)**: Khi deploy lên cloud (Render/Railway), chuyển lưu trữ ảnh từ ổ cứng cục bộ sang Cloudinary/S3 để tránh mất ảnh khi server restart.
2. **Đẩy code mới lên GitHub**: Push các commit mới lên `origin/main` (sau khi đăng nhập Git Credential Manager).
