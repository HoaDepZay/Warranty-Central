# BẢNG TỔNG HỢP VÀ ĐẶC TẢ USE CASE KIỂM THỬ HỆ THỐNG
**Dự án**: Warranty-Central (Hệ Thống Quản Lý Tiếp Nhận Bảo Hành, Sửa Chữa & Quản Lý Kho)  
**Công nghệ**: Laravel 11 (PHP 8.2+), Inertia.js, React 18, TypeScript, Tailwind CSS, MySQL 8.4, Laravel Reverb (WebSocket)  
**Phiên bản tài liệu**: 1.0  
**Ngày lập**: 17/10/2026  

---

## MỤC LỤC

1. [Phân Tích Kiến Trúc & Ma Trận Phân Quyền (RBAC)](#1-phân-tích-kiến-trúc--ma-trận-phân-quyền-rbac)
2. [Module 1: Xác Thực & Quản Lý Phiên (Authentication & Session)](#2-module-1-xác-thực--quản-lý-phiên-authentication--session)
3. [Module 2: Quản Lý Nhân Sự & Kích Hoạt Tài Khoản (User Management & Activation)](#3-module-2-quản-lý-nhân-sự--kích-hoạt-tài-khoản-user-management--activation)
4. [Module 3: Quản Lý Khách Hàng (CRM - Customers)](#4-module-3-quản-lý-khách-hàng-crm---customers)
5. [Module 4: Quản Lý Danh Mục & Linh Kiện Kho (Inventory & Catalog)](#5-module-4-quản-lý-danh-mục--linh-kiện-kho-inventory--catalog)
6. [Module 5: Điều Chỉnh Tồn Kho & Chuyển Kho Hàng Loạt (Stock Transactions & Transfers)](#6-module-5-điều-chỉnh-tồn-kho--chuyển-kho-hàng-loạt-stock-transactions--transfers)
7. [Module 6: Tiếp Nhận & Xử Lý Đơn Bảo Hành (Tickets Lifecycle & Kanban/Grid)](#7-module-6-tiếp-nhận--xử-lý-đơn-bảo-hành-tickets-lifecycle--kanbangrid)
8. [Module 7: Bán Lẻ Linh Kiện & Điểm Bán Hàng (POS & Retail Orders)](#8-module-7-bán-lẻ-linh-kiện--điểm-bán-hàng-pos--retail-orders)
9. [Module 8: Dashboard & Hồ Sơ Cá Nhân (Dashboard & Profile)](#9-module-8-dashboard--hồ-sơ-cá-nhân-dashboard--profile)
10. [Module 9: Realtime Broadcasting & Bảo Mật Kênh (Reverb WebSocket)](#10-module-9-realtime-broadcasting--bảo-mật-kênh-reverb-websocket)
11. [Kế Hoạch & Ma Trận Thực Thi Kiểm Thử (Execution Checklist)](#11-kế-hoạch--ma-trận-thực-thi-kiểm-thử-execution-checklist)

---

## 1. PHÂN TÍCH KIẾN TRÚC & MA TRẬN PHÂN QUYỀN (RBAC)

### 1.1. Kiến Trúc Phân Tầng (3-Tier & Hybrid SPA)
- **Tầng Giao diện (Presentation Layer)**: React 18 + Inertia.js (Single Page Application không giật lag, tải dữ liệu thông qua Props).
- **Tầng Định tuyến & Kiểm soát (Routing & Gatekeepers)**: `routes/web.php` kết hợp Middleware (`auth`, `is_admin`, `is_ticket_lead`, `is_ticket_member`) và Form Request Validation.
- **Tầng Nghiệp vụ (Business Service Layer)**: Các Service độc lập (`TicketService`, `InventoryService`, `RetailOrderService`) chịu trách nhiệm tính toán logic, điều phối tồn kho và giao dịch DB Transaction.
- **Tầng Dữ liệu (Repository & Persistence Layer)**: `TicketRepository`, `PartRepository`, `RetailOrderRepository`, `UserRepository`, `CustomerRepository` thực thi truy vấn Eloquent/MySQL.

### 1.2. Ma Trận Vai Trò Người Dùng (User Roles & Statuses)

| Chức năng | Admin | Tiếp tân (Receptionist) | Kỹ thuật viên (Technician) | Ghi chú điều kiện |
| :--- | :---: | :---: | :---: | :--- |
| **Đăng nhập hệ thống** | ✅ | ✅ | ✅ | Trạng thái bắt buộc phải là `active` |
| **Quản lý Nhân viên (Users)** | ✅ | ❌ (403) | ❌ (403) | Middleware `is_admin` |
| **Cấu hình Kho, Brand, Category** | ✅ | ❌ (403) | ❌ (403) | Middleware `is_admin` |
| **Xem danh sách Linh kiện** | ✅ | ✅ | ✅ | Tìm kiếm, lọc kho, thương hiệu |
| **Tạo/Sửa/Xóa Linh kiện** | ✅ | ❌ | ❌ | `PartRequest` phân quyền admin |
| **Điều chỉnh kho / Chuyển kho** | ✅ | ✅ | ✅ | Ghi nhận user_id thực hiện |
| **Tạo mới Đơn bảo hành** | ✅ | ✅ | ✅ | Gán Lead & Technicians |
| **Xem Kanban / Grid / List Tickets** | ✅ | ✅ | ✅ | Zoom, Fullscreen, lọc động |
| **Gán/Xóa thành viên Ticket** | ✅ | Lead của Ticket | ❌ (403) | Middleware `is_ticket_lead` |
| **Thêm/Xóa linh kiện vào Ticket** | ✅ | Lead/Member của Ticket | Lead/Member của Ticket | Middleware `is_ticket_member` |
| **Chuyển trạng thái Ticket** | ✅ | ✅ | ✅ | `pending` -> `completed` -> `returned` |
| **Tạo đơn Bán lẻ POS** | ✅ | ✅ | ✅ | Tự động trừ tồn kho theo kho xuất |
| **Hủy đơn Bán lẻ (Hoàn kho)** | ✅ | ✅ | ✅ | Hoàn trả đúng số lượng về kho |

---

## 2. MODULE 1: XÁC THỰC & QUẢN LÝ PHIÊN (AUTHENTICATION & SESSION)

### UC-AUTH-01: Đăng nhập thành công với tài khoản active
- **Mục tiêu**: Đảm bảo người dùng hợp lệ đăng nhập vào Dashboard thành công.
- **Loại test**: Feature Test & UI Test
- **Actor**: Bất kỳ người dùng nào có `status = active`
- **Tiền điều kiện**: Đã có user trong DB với email `admin@example.com`, password `Admin123*`, `status = active`.
- **Dữ liệu đầu vào**:
  ```json
  {
    "email": "admin@example.com",
    "password": "Admin123*",
    "remember": false
  }
  ```
- **Các bước thực hiện**:
  1. Gửi request `POST /login`.
  2. Hệ thống xác thực mật khẩu qua Hash::check.
  3. Kiểm tra trường `status == 'active'`.
- **Kết quả mong đợi**:
  - HTTP 302 Redirect về `/dashboard`.
  - Session được tái tạo (`session()->regenerate()`).
  - Auth::check() trả về `true`.

### UC-AUTH-02: Từ chối đăng nhập khi sai thông tin xác thực
- **Mục tiêu**: Chặn truy cập khi sai email hoặc mật khẩu.
- **Loại test**: Feature Test
- **Actor**: Khách vãng lai
- **Dữ liệu đầu vào**: `email = "wrong@test.com"`, `password = "random"`.
- **Kết quả mong đợi**:
  - Không tạo session authenticated.
  - Phản hồi HTTP 302 về trang login kèm validation error: `email` khớp `trans('auth.failed')`.

### UC-AUTH-03: Chặn đăng nhập với tài khoản chưa kích hoạt (`pending`) hoặc bị khóa (`inactive`)
- **Mục tiêu**: Kiểm tra logic nghiệp vụ chặn tài khoản chưa được phép hoạt động.
- **Loại test**: Feature Test
- **Actor**: User có `status = 'pending'` hoặc `status = 'inactive'`.
- **Tiền điều kiện**: Tạo user với password đúng nhưng `status = 'inactive'`.
- **Dữ liệu đầu vào**: Email & Password chính xác của user inactive.
- **Kết quả mong đợi**:
  - Hệ thống tự động `Auth::logout()`.
  - Ném `ValidationException` với thông báo tiếng Việt: *"Tài khoản của bạn chưa được kích hoạt hoặc đã bị khóa."*
  - Không cho phép vào màn hình nội bộ.

### UC-AUTH-04: Giới hạn tần suất đăng nhập sai (Rate Limiting Throttle)
- **Mục tiêu**: Chống brute-force tấn công mật khẩu.
- **Loại test**: Feature Test
- **Actor**: Kẻ tấn công
- **Các bước thực hiện**: Gửi liên tiếp 5 lần đăng nhập sai với cùng 1 email và IP.
- **Kết quả mong đợi**:
  - Lần thứ 6 gửi lên bị chặn ngay lập tức.
  - Phản hồi HTTP 429 hoặc validation error chứa thông báo: *"Quá nhiều lần thử đăng nhập. Vui lòng thử lại sau X giây."*

### UC-AUTH-05: Đăng xuất hệ thống (Logout)
- **Mục tiêu**: Đảm bảo hủy bỏ hoàn toàn phiên làm việc khi người dùng đăng xuất.
- **Loại test**: Feature Test
- **Các bước thực hiện**: Người dùng đã đăng nhập gửi `POST /logout`.
- **Kết quả mong đợi**:
  - `Auth::guard('web')->logout()`.
  - Session bị invalidate và làm mới CSRF token (`session()->regenerateToken()`).
  - Redirect về route `/`.

---

## 3. MODULE 2: QUẢN LÝ NHÂN SỰ & KÍCH HOẠT TÀI KHOẢN (USER MANAGEMENT & ACTIVATION)

### UC-USR-01: Admin xem danh sách nhân viên
- **Mục tiêu**: Hiển thị bảng danh sách nhân sự với đầy đủ vai trò và trạng thái.
- **Loại test**: Feature Test
- **Actor**: Admin
- **Các bước thực hiện**: Gửi `GET /users`.
- **Kết quả mong đợi**:
  - HTTP 200, render Inertia component `Users/Index`.
  - Props `users` chứa danh sách User có các trường `id`, `name`, `email`, `role`, `status`.

### UC-USR-02: Phân quyền truy cập trang User (Chặn Non-Admin)
- **Mục tiêu**: Đảm bảo Receptionist và Technician không thể truy cập quản lý nhân sự.
- **Loại test**: Feature Test (Authorization)
- **Actor**: User có `role = 'technician'` hoặc `'receptionist'`.
- **Các bước thực hiện**: Gửi `GET /users`, `POST /users`, `PATCH /users/{id}/toggle-status`.
- **Kết quả mong đợi**: HTTP 403 Forbidden với message: *"Bạn không có quyền truy cập khu vực này."*

### UC-USR-03: Admin tạo mới nhân viên và phát sinh email kích hoạt
- **Mục tiêu**: Tạo tài khoản nhân viên mới ở trạng thái chờ (`pending`) và tạo token kích hoạt.
- **Loại test**: Feature Test
- **Actor**: Admin
- **Dữ liệu đầu vào**:
  ```json
  {
    "name": "Kỹ thuật viên Mới",
    "email": "ktv.moi@warranty.local",
    "role": "technician"
  }
  ```
- **Kết quả mong đợi**:
  - Tạo bản ghi mới trong bảng `users`: `status = 'pending'`, mật khẩu ngẫu nhiên băm an toàn.
  - Phát sinh token Password Broker và gửi email `UserActivationMail`.
  - Flash session `success` *"Nhân viên đã được tạo và email kích hoạt đã được gửi."*

### UC-USR-04: Kích hoạt tài khoản nhân viên qua token (Set Password & Activate)
- **Mục tiêu**: Nhân viên nhận mail, truy cập link kích hoạt, đặt mật khẩu và kích hoạt tài khoản.
- **Loại test**: Feature Test
- **Các bước thực hiện**:
  1. Gửi `GET /users/activate/{token}?email=ktv.moi@warranty.local`.
  2. Gửi `POST /users/activate` kèm:
     ```json
     {
       "token": "<valid_token>",
       "email": "ktv.moi@warranty.local",
       "password": "Password123*",
       "password_confirmation": "Password123*"
     }
     ```
- **Kết quả mong đợi**:
  - Cập nhật User: `password` mới được băm, `status` đổi từ `pending` sang `active`.
  - Redirect về `/login` kèm thông báo: *"Tài khoản đã được kích hoạt thành công. Vui lòng đăng nhập."*
  - Tài khoản này đăng nhập được ngay với mật khẩu mới.

### UC-USR-05: Khóa / Mở khóa nhân viên (Toggle Status)
- **Mục tiêu**: Bật/tắt trạng thái `active` <-> `inactive`.
- **Loại test**: Feature Test
- **Actor**: Admin
- **Các bước thực hiện**: Gửi `PATCH /users/{id}/toggle-status`.
- **Kết quả mong đợi**:
  - Nếu đang `active` -> chuyển thành `inactive`.
  - Nếu đang `inactive` -> chuyển thành `active`.
  - Nếu Admin gửi request lên chính ID của mình (`$user->id === auth()->id()`) -> Trả về lỗi: *"Không thể tự thay đổi trạng thái của chính mình."*

### UC-USR-06: Xóa nhân viên & Chặn tự xóa chính mình
- **Mục tiêu**: Admin xóa tài khoản nhân viên khác, chặn tự xóa tài khoản đang đăng nhập.
- **Loại test**: Feature Test
- **Actor**: Admin
- **Kết quả mong đợi**:
  - Xóa tài khoản khác: HTTP 302, bản ghi bị xóa khỏi bảng `users`.
  - Tự xóa tài khoản chính mình: Flash error *"Không thể tự xóa tài khoản của chính mình."*, user không bị xóa.

---

## 4. MODULE 3: QUẢN LÝ KHÁCH HÀNG (CRM - CUSTOMERS)

### UC-CRM-01: Xem danh sách khách hàng kèm thống kê giao dịch
- **Mục tiêu**: Hiển thị danh sách khách hàng và số lượng ticket, order đã thực hiện.
- **Loại test**: Feature Test
- **Các bước thực hiện**: Gửi `GET /customers`.
- **Kết quả mong đợi**:
  - HTTP 200, render `Customers/Index`.
  - Dữ liệu `customers` có phân trang 15 bản ghi/trang, kèm trường `tickets_count` và `orders_count`.

### UC-CRM-02: Thêm mới khách hàng (Validation & Success)
- **Mục tiêu**: Kiểm tra thêm mới khách hàng hợp lệ và bắt lỗi khi thiếu trường bắt buộc.
- **Loại test**: Feature Test
- **Dữ liệu đầu vào chuẩn**:
  ```json
  {
    "name": "Nguyễn Văn A",
    "phone": "0988776655",
    "email": "nguyenvana@gmail.com",
    "address": "123 Cầu Giấy, Hà Nội"
  }
  ```
- **Kết quả mong đợi**:
  - Thành công: Tạo bản ghi trong bảng `customers`, flash message *"Đã thêm khách hàng thành công."*
  - Ngoại lệ: Nếu thiếu `name` hoặc `phone` -> Trả về HTTP 302 kèm Validation Error 422.

### UC-CRM-03: Cập nhật thông tin khách hàng
- **Mục tiêu**: Thay đổi số điện thoại, địa chỉ của khách hàng.
- **Loại test**: Feature Test
- **Các bước thực hiện**: Gửi `PUT /customers/{id}` với thông tin mới.
- **Kết quả mong đợi**: CSDL được cập nhật, flash message *"Đã cập nhật khách hàng thành công."*

### UC-CRM-04: Xóa khách hàng & Ràng buộc toàn vẹn dữ liệu
- **Mục tiêu**: Bảo đảm không làm mồ côi đơn hàng hoặc phiếu bảo hành khi xóa khách.
- **Loại test**: Feature Test
- **Kịch bản A (Khách hàng chưa có giao dịch)**:
  - Gửi `DELETE /customers/{id}`.
  - Kết quả: Xóa thành công, flash message *"Đã xóa khách hàng thành công."*
- **Kịch bản B (Khách hàng đã có Ticket hoặc Order bán lẻ)**:
  - Gửi `DELETE /customers/{id}`.
  - Kết quả: Chặn xóa, flash error: *"Không thể xóa khách hàng đã có giao dịch."*, bản ghi khách hàng vẫn tồn tại nguyên vẹn.

---

## 5. MODULE 4: QUẢN LÝ DANH MỤC & LINH KIỆN KHO (INVENTORY & CATALOG)

### UC-INV-01: Quản lý Kho hàng (Warehouses) & Ràng buộc xóa
- **Mục tiêu**: Admin tạo kho và chặn xóa kho đang chứa linh kiện.
- **Loại test**: Feature Test
- **Actor**: Admin
- **Kịch bản kiểm thử**:
  1. `POST /warehouses`: Tạo kho *"Kho Tổng Cầu Giấy"*. Tên phải duy nhất (`unique:warehouses`).
  2. `DELETE /warehouses/{id}` khi kho còn liên kết linh kiện (`parts_count > 0`): Trả về lỗi: *"Cannot delete warehouse that contains parts."*
  3. `DELETE /warehouses/{id}` khi kho trống: Xóa thành công.

### UC-INV-02: Quản lý Thương hiệu (Brands) & Danh mục (Categories)
- **Mục tiêu**: Admin thêm, sửa, xóa Brand và Category.
- **Loại test**: Feature Test
- **Actor**: Admin
- **Kết quả mong đợi**:
  - Validate tên bắt buộc và duy nhất.
  - Non-admin truy cập bị chặn 403 bởi Middleware `is_admin`.

### UC-INV-03: Thêm mới linh kiện kèm Tự sinh mã SKU & Upload nhiều ảnh
- **Mục tiêu**: Kiểm tra nghiệp vụ tự động sinh mã SKU theo Brand prefix và lưu trữ ảnh trên disk `public`.
- **Loại test**: Feature Test & Storage Test
- **Actor**: Admin
- **Dữ liệu đầu vào**:
  - `name`: *"Màn hình OLED iPhone 15 Pro Max"*
  - `brand_id`: 1 (Apple -> prefix "APP")
  - `sku`: `null` (để trống)
  - `price`: 4500000
  - `cost_price`: 3500000
  - `min_stock_level`: 3
  - `images`: Upload 2 file ảnh hợp lệ (`img1.jpg`, `img2.png`)
- **Kết quả mong đợi**:
  - Tự động gán mã SKU dạng: `APP-YYYYMMDD-XXXX` (VD: `APP-20261017-AB12`).
  - Lưu file ảnh vào thư mục `storage/app/public/parts/`.
  - Tạo 2 bản ghi `part_images`: Ảnh đầu tiên có `is_primary = true`, ảnh thứ hai có `is_primary = false`.
  - `image_url` trỏ đến đường dẫn public hợp lệ (không dính lỗi AWS S3).

### UC-INV-04: Cập nhật linh kiện, Xóa ảnh cũ (`deleted_images`) & Dọn dẹp file vật lý
- **Mục tiêu**: Cập nhật thông tin linh kiện, xóa ảnh chỉ định và xác nhận file thực tế trên ổ cứng được xóa sạch.
- **Loại test**: Feature Test & Storage Test
- **Actor**: Admin
- **Dữ liệu đầu vào**: Gửi `PUT /inventory/{id}` kèm:
  - `name`: *"Màn hình OLED iPhone 15 Pro Max (Zin bóc máy)"*
  - `deleted_images`: `[1]` (ID của ảnh cũ)
  - `images`: 1 file ảnh mới
- **Kết quả mong đợi**:
  - Bản ghi `part_images` có `id = 1` bị xóa khỏi DB.
  - File ảnh vật lý tương ứng của `id = 1` trong `storage/app/public/parts/` bị xóa (`Storage::disk('public')->delete`).
  - Ảnh mới được thêm vào và gán primary chính xác nếu ảnh cũ bị xóa là primary.

### UC-INV-05: Tìm kiếm & Lọc nâng cao danh sách Linh kiện
- **Mục tiêu**: Kiểm tra bộ lọc đa tiêu chí tại màn hình danh sách kho.
- **Loại test**: Feature Test
- **Các tiêu chí lọc**:
  - `search`: Theo tên hoặc mã SKU.
  - `brand_id`: Lọc theo thương hiệu.
  - `category_id`: Lọc theo danh mục.
  - `warehouse_id`: Lọc linh kiện có tồn trong kho chỉ định.
  - `price_range`: Khoảng giá (VD: `0-1000000`, `1000000-5000000`, `5000000+`).
- **Kết quả mong đợi**: Kết quả trả về đúng số lượng linh kiện thỏa mãn đồng thời các điều kiện filter.

---

## 6. MODULE 5: ĐIỀU CHỈNH TỒN KHO & CHUYỂN KHO HÀNG LOẠT (STOCK TRANSACTIONS & TRANSFERS)

### UC-STK-01: Nhập kho linh kiện (`type = 'in'`)
- **Mục tiêu**: Tăng số lượng tồn kho tại một kho cụ thể và ghi log giao dịch.
- **Loại test**: Service / Feature Test
- **Dữ liệu đầu vào**: `part_id = 1`, `warehouse_id = 1`, `quantity = 10`, `type = 'in'`.
- **Kết quả mong đợi**:
  - Bảng `part_warehouse` tại kho 1 tăng thêm 10.
  - Bảng `part_transactions` sinh 1 bản ghi: `quantity = 10`, `type = 'in'`, `user_id = auth_id`.

### UC-STK-02: Xuất kho linh kiện & Bắt lỗi âm kho
- **Mục tiêu**: Giảm số lượng tồn kho và ngăn chặn xuất quá số lượng hiện có.
- **Loại test**: Service / Unit Test
- **Kịch bản A (Đủ hàng)**: Tồn kho hiện tại là 10, xuất 4.
  - Kết quả: Tồn kho giảm còn 6. Ghi log `part_transactions` với `quantity = -4`.
- **Kịch bản B (Không đủ hàng - Âm kho)**: Tồn kho hiện tại là 3, xuất 5.
  - Kết quả: Ném ngoại lệ `Exception("Stock in warehouse cannot be negative.")`.
  - Rollback toàn bộ DB Transaction, tồn kho giữ nguyên 3.

### UC-STK-03: Chuyển kho đơn lẻ (`type = 'transfer'`)
- **Mục tiêu**: Chuyển một linh kiện từ Kho A sang Kho B.
- **Dữ liệu đầu vào**: `from_warehouse_id = 1`, `to_warehouse_id = 2`, `quantity = 5`.
- **Kết quả mong đợi**:
  - Kho 1: Trừ 5 đơn vị.
  - Kho 2: Cộng 5 đơn vị.
  - Ghi 1 log `part_transactions` loại `transfer`.

### UC-STK-04: Tạo phiếu chuyển kho hàng loạt (Batch Transfer)
- **Mục tiêu**: Chuyển nhiều linh kiện cùng lúc qua một phiếu điều phối kho duy nhất.
- **Loại test**: Feature Test
- **Dữ liệu đầu vào**:
  ```json
  {
    "from_warehouse_id": 1,
    "to_warehouse_id": 2,
    "notes": "Điều chuyển chi nhánh cuối tháng",
    "items": [
      { "part_id": 1, "quantity": 5 },
      { "part_id": 2, "quantity": 10 }
    ]
  }
  ```
- **Kết quả mong đợi**:
  - Tạo bản ghi `stock_transfers` với mã tự sinh `TRF-YYYYMMDD-XXXX`.
  - Tạo các bản ghi `stock_transfer_items`.
  - Trừ đúng số lượng tại kho 1 và tăng tại kho 2 cho từng item.
  - Ghi log giao dịch chi tiết cho từng linh kiện.
  - Nếu `from_warehouse_id == to_warehouse_id` -> Validation chặn ngay: *"Kho đích phải khác kho nguồn"*.

---

## 7. MODULE 6: TIẾP NHẬN & XỬ LÝ ĐƠN BẢO HÀNH (TICKETS LIFECYCLE & KANBAN/GRID)

### UC-TCK-01: Tạo mới phiếu bảo hành / sửa chữa (Create Ticket)
- **Mục tiêu**: Tiếp nhận máy lỗi từ khách hàng, sinh mã duy nhất, gán Lead và Technicians.
- **Loại test**: Feature Test
- **Dữ liệu đầu vào**:
  ```json
  {
    "type": "repair",
    "customer_id": 1,
    "device_name": "Laptop Dell XPS 15",
    "device_serial": "DELLXPS2024",
    "condition_received": "Màn hình nứt vỡ, vỏ trầy",
    "issue_description": "Không lên nguồn, màn hình sọc đen",
    "estimated_cost": 2000000,
    "lead_id": 2,
    "technician_ids": [3, 4],
    "received_images_files": ["<file1.jpg>"]
  }
  ```
- **Kết quả mong đợi**:
  - Sinh mã `ticket_code = 'TCK-000001'` (tự tăng định dạng 6 số).
  - Trạng thái mặc định là `'pending'`.
  - Bảng `ticket_user`: User ID 2 gán vai trò `lead`, User ID 3 và 4 gán vai trò `technician`.
  - Ảnh tiếp nhận lưu vào `storage/app/public/tickets/`.
  - Bảng `ticket_logs` sinh log: `action = 'created'`, `note = 'Đã tạo phiếu tiếp nhận mới'`.

### UC-TCK-02: Phân quyền quản lý thành viên Ticket (`is_ticket_lead`)
- **Mục tiêu**: Đảm bảo chỉ Admin hoặc Lead của chính ticket đó mới được gán/gỡ thành viên.
- **Loại test**: Feature Test (Authorization)
- **Kịch bản A (Admin hoặc User là Lead của Ticket)**:
  - Gửi `POST /tickets/{ticket}/members` hoặc `DELETE /tickets/{ticket}/members/{user}`.
  - Kết quả: Thành công, cập nhật bảng `ticket_user`, sinh log `member_added` hoặc `member_removed`.
- **Kịch bản B (Technician thông thường hoặc User ngoài ticket)**:
  - Gửi thao tác trên.
  - Kết quả: HTTP 403 Forbidden: *"Chỉ Admin hoặc Trưởng ticket (Lead) mới có quyền quản lý thành viên của đơn này."*

### UC-TCK-03: Thao tác xuất linh kiện vào Ticket (`is_ticket_member`) & Tính toán chi phí
- **Mục tiêu**: Kỹ thuật viên phụ trách thêm linh kiện sửa chữa, hệ thống tự động cộng dồn giá.
- **Loại test**: Feature Test & Business Logic
- **Actor**: Thợ thuộc danh sách phân công của Ticket hoặc Admin.
- **Dữ liệu đầu vào**: `POST /tickets/{ticket}/parts` kèm:
  - `part_id`: 1 (Màn hình giá 1.500.000 VNĐ)
  - `quantity`: 1
  - `price`: 1500000
- **Kết quả mong đợi**:
  - Gắn linh kiện vào bảng trung gian `part_ticket`.
  - Nếu linh kiện đã có sẵn trong đơn -> Tự động cộng dồn `quantity`.
  - Cập nhật lại `actual_cost`: `actual_cost = total_parts_cost + service_fee`.
  - Nếu User không thuộc ticket gửi request -> Bị chặn 403: *"Bạn không thuộc đơn xử lý này nên không có quyền thao tác linh kiện."*

### UC-TCK-04: Xóa linh kiện khỏi Ticket & Tính lại chi phí
- **Mục tiêu**: Gỡ bỏ linh kiện không sử dụng và tự động giảm chi phí thực tế.
- **Loại test**: Feature Test
- **Các bước thực hiện**: Gửi `DELETE /tickets/{ticket}/parts/{part}`.
- **Kết quả mong đợi**:
  - Gỡ bản ghi trong `part_ticket`.
  - Tự động tính toán lại `actual_cost`.

### UC-TCK-05: Cập nhật chi phí dịch vụ / Công sửa chữa (Service Fee)
- **Mục tiêu**: Điều chỉnh tiền công sửa chữa và báo giá dự kiến.
- **Loại test**: Feature Test
- **Dữ liệu đầu vào**: `PUT /tickets/{ticket}/costs` kèm:
  - `service_fee`: 300000
  - `estimated_cost`: 2200000
- **Kết quả mong đợi**:
  - `ticket->service_fee = 300000`.
  - `ticket->actual_cost = total_parts + 300000`.
  - Ghi log vào `ticket_logs`: `action = 'costs_updated'`.

### UC-TCK-06: Luân chuyển trạng thái Ticket (Workflow State Machine)
- **Mục tiêu**: Kiểm tra quy trình chuyển trạng thái từng bước:
  `pending` -> `diagnosing` -> `waiting_for_parts` -> `repairing` -> `testing` -> `completed` -> `returned`.
- **Loại test**: Feature Test
- **Các bước thực hiện**: Gửi `PUT /tickets/{ticket}/status` kèm `status` mới và `note`.
- **Kết quả mong đợi**:
  - Trạng thái thay đổi thành công.
  - Ghi log chi tiết vào `ticket_logs` ghi rõ người đổi, từ trạng thái cũ sang mới kèm ghi chú.

### UC-TCK-07: Nghiệp vụ khi Hoàn thành Ticket (`status = 'completed'`)
- **Mục tiêu**: Đóng đơn sửa chữa, tự động xuất kho linh kiện thực tế và lưu mốc thời gian hoàn thành.
- **Loại test**: Feature Test & Inventory Integration Test
- **Kịch bản**: Ticket có sử dụng 1 Màn hình (part_id = 1, qty = 1). Chuyển status sang `completed`.
- **Kết quả mong đợi**:
  - `ticket->completed_at` được gán bằng thời gian hiện tại (`now()`).
  - Hệ thống tự động tìm kho có hàng của linh kiện 1 và trừ 1 đơn vị tồn kho.
  - Ghi bản ghi xuất kho vào `part_transactions`: `type = 'out'`, `ticket_id = ticket->id`, `quantity = -1`.
  - Cập nhật chốt `actual_cost`.

### UC-TCK-08: Nghiệp vụ khi Trả máy cho khách (`status = 'returned'`)
- **Mục tiêu**: Ghi nhận máy đã bàn giao cho khách hàng.
- **Kết quả mong đợi**:
  - `ticket->returned_at` được gán bằng `now()`.
  - Ghi log trạng thái hoàn tất quy trình.

### UC-TCK-09: Tương tác giao diện 3 Chế độ Xem (List, Kanban, Grid)
- **Mục tiêu**: Đảm bảo hiển thị đầy đủ thông tin vé, chuyển đổi mượt mà giữa các view.
- **Loại test**: UI / Frontend E2E Test
- **Kiểm tra**:
  - Chế độ **List**: Hiển thị bảng dạng dòng, đầy đủ cột trạng thái, khách hàng, thợ, ngày tiếp nhận, thanh bộ lọc phía trên.
  - Chế độ **Kanban**: 7 cột trạng thái theo luồng, thẻ card tối ưu thông tin (sđt bấm gọi được, box lỗi nổi bật màu cam/xanh, ẩn badge trạng thái trùng lặp), kéo thả card chuyển cột.
  - Chế độ **Grid**: Dạng lưới responsive đa cột, thẻ card nổi bật thông tin tương tự Kanban.

### UC-TCK-10: Điều khiển Zoom & Toàn màn hình (Zoom & Fullscreen Controls)
- **Mục tiêu**: Cho phép phóng to thu nhỏ giao diện Kanban và Grid để quan sát số lượng lớn đơn.
- **Loại test**: UI Test
- **Kiểm tra**:
  - Nút Zoom In (+): Tăng tỷ lệ scale lên tối đa 130% (bước nhảy 10%).
  - Nút Zoom Out (-): Giảm tỷ lệ scale xuống tối thiểu 70% (bước nhảy 10%).
  - Nút Reset (100%): Trở về kích thước chuẩn.
  - Nút Fullscreen: Mở rộng vùng làm việc chiếm toàn bộ màn hình trình duyệt.

### UC-TCK-11: Ẩn/Hiện Bộ lọc thông minh theo View
- **Mục tiêu**: Tối ưu diện tích hiển thị trên Kanban và Grid.
- **Loại test**: UI Test
- **Kiểm tra**:
  - Khi ở view **List**: Khung bộ lọc tự động hiển thị mặc định.
  - Khi chuyển sang **Kanban** hoặc **Grid**: Khung bộ lọc tự động ẩn đi để dành diện tích cho các card vé.
  - Nút toggle `[Bộ lọc]` trên thanh toolbar hoạt động chính xác khi bấm ẩn/hiện thủ công.

---

## 8. MODULE 7: BÁN LẺ LINH KIỆN & ĐIỂM BÁN HÀNG (POS & RETAIL ORDERS)

### UC-POS-01: Giao diện POS bán lẻ linh kiện
- **Mục tiêu**: Tải màn hình bán hàng kèm danh mục sản phẩm, bộ chọn kho và giỏ hàng.
- **Loại test**: Feature Test & UI Test
- **Các bước thực hiện**: Truy cập `GET /retail/create`.
- **Kết quả mong đợi**:
  - Trả về danh sách linh kiện đang active (`is_active = true`) kèm số lượng tồn kho theo từng kho.
  - Hiển thị danh sách khách hàng để chọn hoặc thêm nhanh.

### UC-POS-02: Tạo đơn bán lẻ thành công & Tự động xuất kho
- **Mục tiêu**: Bán linh kiện, tạo đơn hàng và trừ tồn kho trực tiếp.
- **Loại test**: Feature Test & Inventory Integration
- **Dữ liệu đầu vào**:
  ```json
  {
    "customer_id": 1,
    "warehouse_id": 1,
    "user_id": 1,
    "items": [
      { "part_id": 1, "quantity": 2 }
    ],
    "notes": "Khách mua lẻ mang về tự thay"
  }
  ```
- **Kết quả mong đợi**:
  - Tạo đơn `orders` với mã `RET-YYYYMMDD-XXXXX`, trạng thái `completed`.
  - Tạo bản ghi `order_details` lưu `unit_price`, `quantity`, `subtotal`.
  - Tồn kho của `part_id = 1` tại `warehouse_id = 1` giảm đi 2.
  - Ghi 1 bản ghi `part_transactions`: `type = 'out'`, `quantity = -2`, `order_id = order->id`.
  - `total_amount` của đơn hàng bằng đúng tổng tiền các món hàng.

### UC-POS-03: Chặn bán hàng khi kho không đủ tồn (Out of Stock Validation)
- **Mục tiêu**: Ngăn chặn xuất bán âm kho tại quầy POS.
- **Loại test**: Feature Test
- **Tiền điều kiện**: Linh kiện A chỉ còn 1 cái tại Kho 1.
- **Dữ liệu đầu vào**: Thử đặt mua số lượng 3 cái tại Kho 1.
- **Kết quả mong đợi**:
  - Giao dịch bị hủy bỏ (Transaction Rollback).
  - Trả về thông báo lỗi chi tiết: *"Linh kiện [Tên] không đủ tồn kho tại kho đã chọn. Hiện có: 1"*.
  - Tồn kho không bị trừ, đơn hàng không được tạo.

### UC-POS-04: Hủy đơn bán lẻ & Tự động hoàn lại tồn kho
- **Mục tiêu**: Khách trả lại đơn hoặc hủy đơn, hệ thống tự động cộng lại tồn kho.
- **Loại test**: Feature Test
- **Các bước thực hiện**: Gửi `POST /retail/{order}/cancel`.
- **Kết quả mong đợi**:
  - Kiểm tra nếu đơn đã hủy trước đó -> Báo lỗi: *"Đơn hàng đã được hủy trước đó."*
  - Duyệt qua từng sản phẩm trong `order_details`, cộng hoàn trả số lượng về đúng kho xuất ban đầu.
  - Xóa bỏ các bản ghi `part_transactions` liên kết với đơn này.
  - Đổi trạng thái `order->status = 'cancelled'`.
  - Flash message: *"Đã hủy đơn hàng và hoàn lại tồn kho thành công."*

### UC-POS-05: Xóa đơn bán lẻ (Delete Order)
- **Mục tiêu**: Xóa đơn hàng, nếu đơn chưa ở trạng thái `cancelled` thì hoàn kho trước khi xóa vĩnh viễn.
- **Loại test**: Feature Test
- **Các bước thực hiện**: Gửi `DELETE /retail/{order}`.
- **Kết quả mong đợi**:
  - Hoàn lại số lượng tồn kho (nếu đơn chưa hủy).
  - Xóa giao dịch `part_transactions`, xóa `order_details` và xóa `orders`.
  - Flash message: *"Đã hủy/xóa đơn hàng và hoàn lại tồn kho thành công."*

---

## 9. MODULE 8: DASHBOARD & HỒ SƠ CÁ NHÂN (DASHBOARD & PROFILE)

### UC-DASH-01: Truy cập Dashboard & Thống kê số liệu
- **Mục tiêu**: Hiển thị tổng quan các chỉ số đo lường hệ thống.
- **Loại test**: Feature Test
- **Kết quả mong đợi**:
  - Render Inertia `Dashboard`.
  - Trả về chính xác các metric: `totalUsers` (tổng nhân viên), `totalTickets` (tổng phiếu bảo hành), `totalParts` (tổng linh kiện).

### UC-PRF-01: Cập nhật thông tin cá nhân (Profile Update)
- **Mục tiêu**: Người dùng đổi tên, email cá nhân.
- **Loại test**: Feature Test
- **Kết quả mong đợi**:
  - Cập nhật thành công tên và email.
  - Nếu thay đổi email -> Đặt lại `email_verified_at = null`.

### UC-PRF-02: Đổi mật khẩu cá nhân (Change Password)
- **Mục tiêu**: Người dùng đổi mật khẩu với xác nhận mật khẩu hiện tại.
- **Loại test**: Feature Test
- **Kết quả mong đợi**:
  - Nhập sai mật khẩu cũ -> Báo lỗi xác thực `current_password`.
  - Mật khẩu mới trùng khớp và đạt độ phức tạp -> Cập nhật hash mới thành công.

---

## 10. MODULE 9: REALTIME BROADCASTING & BẢO MẬT KÊNH (REVERB WEBSOCKET)

### UC-RT-01: Xác thực kênh Realtime riêng tư (`ticket.{id}`)
- **Mục tiêu**: Đảm bảo chỉ những người có quyền mới được nghe các sự kiện và chat nội bộ của Ticket.
- **Loại test**: Feature / Broadcasting Test
- **Kịch bản A (Admin hoặc Thành viên thuộc Ticket)**:
  - Gửi request xác thực kênh private WebSocket `ticket.{id}`.
  - Kết quả: Xác thực thành công (HTTP 200 / Granted).
- **Kịch bản B (User không thuộc Ticket và không phải Admin)**:
  - Gửi request xác thực kênh `ticket.{id}`.
  - Kết quả: Bị từ chối (Access Denied / Forbidden).

### UC-RT-02: Nhắn tin trao đổi nội bộ trong Ticket (Ticket Messages)
- **Mục tiêu**: Gửi tin nhắn ghi chú kỹ thuật, lưu vào CSDL và phát sóng realtime cho các thợ trong đơn.
- **Loại test**: Feature Test
- **Các bước thực hiện**: Gửi `POST /tickets/{ticket}/messages` kèm nội dung chat.
- **Kết quả mong đợi**:
  - Tạo bản ghi trong `ticket_messages` gắn với `user_id` hiện tại.
  - Trả về dữ liệu tin nhắn mới tức thì trên giao diện chatbox của ticket.

---

## 11. KẾ HOẠCH & MA TRẬN THỰC THI KIỂM THỬ (EXECUTION CHECKLIST)

Dưới đây là bảng tổng hợp các test case cần được thực thi tự động (Automated PHPUnit/Pest Tests) hoặc kiểm thử thủ công (Manual E2E) để đảm bảo toàn bộ hệ thống đạt tiêu chuẩn trước khi triển khai:

| Mã Use Case | Tên Chức Năng | File Kiểm Thử Đề Xuất | Độ Ưu Tiên | Trạng Thái |
| :--- | :--- | :--- | :---: | :---: |
| **UC-AUTH-01** | Đăng nhập hợp lệ | `tests/Feature/Auth/AuthenticationTest.php` | P0 | ⏳ Sẵn sàng |
| **UC-AUTH-02** | Bắt lỗi đăng nhập sai | `tests/Feature/Auth/AuthenticationTest.php` | P0 | ⏳ Sẵn sàng |
| **UC-AUTH-03** | Chặn User pending/inactive | `tests/Feature/Auth/UserStatusLoginTest.php` | P0 | ⏳ Sẵn sàng |
| **UC-AUTH-04** | Rate Limiting đăng nhập | `tests/Feature/Auth/AuthenticationTest.php` | P1 | ⏳ Sẵn sàng |
| **UC-AUTH-05** | Đăng xuất an toàn | `tests/Feature/Auth/AuthenticationTest.php` | P0 | ⏳ Sẵn sàng |
| **UC-USR-01..02**| Admin xem & tạo nhân viên | `tests/Feature/System/UserManagementTest.php`| P0 | ⏳ Sẵn sàng |
| **UC-USR-03..04**| Kích hoạt tài khoản nhân viên | `tests/Feature/System/UserActivationTest.php`| P1 | ⏳ Sẵn sàng |
| **UC-USR-05..06**| Toggle status & Chặn tự sửa/xóa| `tests/Feature/System/UserManagementTest.php`| P1 | ⏳ Sẵn sàng |
| **UC-CRM-01..03**| Khách hàng CRUD | `tests/Feature/CRM/CustomerTest.php` | P1 | ⏳ Sẵn sàng |
| **UC-CRM-04** | Chặn xóa khách có giao dịch | `tests/Feature/CRM/CustomerTest.php` | P0 | ⏳ Sẵn sàng |
| **UC-INV-01..02**| Quản lý Kho, Brand, Category | `tests/Feature/Inventory/CatalogTest.php` | P1 | ⏳ Sẵn sàng |
| **UC-INV-03** | Tạo Part, SKU, Upload Disk Public | `tests/Feature/Inventory/PartTest.php` | P0 | ⏳ Sẵn sàng |
| **UC-INV-04** | Xóa ảnh cũ & Dọn file vật lý | `tests/Feature/Inventory/PartTest.php` | P1 | ⏳ Sẵn sàng |
| **UC-INV-05** | Bộ lọc & Tìm kiếm Part | `tests/Feature/Inventory/PartTest.php` | P2 | ⏳ Sẵn sàng |
| **UC-STK-01..03**| Nhập, Xuất, Chặn âm kho | `tests/Feature/Inventory/StockAdjustmentTest.php` | P0 | ⏳ Sẵn sàng |
| **UC-STK-04** | Chuyển kho hàng loạt (Batch) | `tests/Feature/Inventory/StockTransferTest.php` | P0 | ⏳ Sẵn sàng |
| **UC-TCK-01** | Tạo phiếu bảo hành TCK | `tests/Feature/Ticket/TicketLifecycleTest.php` | P0 | ⏳ Sẵn sàng |
| **UC-TCK-02** | Phân quyền Lead (`is_ticket_lead`)| `tests/Feature/Ticket/TicketAuthorizationTest.php`| P0 | ⏳ Sẵn sàng |
| **UC-TCK-03..04**| Gán linh kiện & Tính chi phí | `tests/Feature/Ticket/TicketPartTest.php` | P0 | ⏳ Sẵn sàng |
| **UC-TCK-05** | Báo giá & Phí dịch vụ | `tests/Feature/Ticket/TicketLifecycleTest.php` | P1 | ⏳ Sẵn sàng |
| **UC-TCK-06..08**| Chuyển status, Hoàn thành, Trừ kho | `tests/Feature/Ticket/TicketLifecycleTest.php` | P0 | ⏳ Sẵn sàng |
| **UC-TCK-09..11**| Kanban, Grid, Zoom, Auto-filter | Manual Browser / Cypress / Playwright | P1 | ⏳ Sẵn sàng |
| **UC-POS-01..03**| Bán lẻ POS & Chặn bán thiếu tồn | `tests/Feature/Retail/RetailOrderTest.php` | P0 | ⏳ Sẵn sàng |
| **UC-POS-04..05**| Hủy đơn, Xóa đơn & Hoàn trả tồn | `tests/Feature/Retail/RetailOrderTest.php` | P0 | ⏳ Sẵn sàng |
| **UC-RT-01..02** | Reverb Channel Auth & Chat Messages| `tests/Feature/Ticket/TicketBroadcastingTest.php`| P1 | ⏳ Sẵn sàng |

---
*(Tài liệu này là căn cứ chuẩn mực để triển khai bộ Unit/Feature Tests và chạy nghiệm thu dự án).*
