# Quy tắc viết code (Clean Code & Guidelines) - Warranty Central

Dự án này sử dụng kiến trúc **Tách biệt hoàn toàn (Headless Architecture)**:
- **Backend (BE):** Laravel RESTful API.
- **Frontend (FE):** React + TypeScript (Vite).

Agent AI phải tuân thủ nghiêm ngặt các quy tắc dưới đây để đảm bảo Clean Code và Dễ bảo trì (Maintainability).

---

## 1. QUY TẮC BACKEND (LARAVEL API)

### Kiến trúc phân tầng (Layered Architecture)
- **Thin Controllers:** Controller KHÔNG chứa logic nghiệp vụ. Chỉ nhận Request, gọi Service, và trả về Response.
- **Service Pattern:** Mọi logic tính toán, xử lý quy trình (Ví dụ: Trừ tồn kho, Tính giá, Sinh mã đơn) phải nằm ở thư mục `app/Services/`.
- **Repository Pattern:** Mọi câu lệnh truy vấn Database (Eloquent, Query Builder) BẮT BUỘC phải tách ra thư mục `app/Repositories/`. Không viết query trực tiếp trong Service hay Controller.
- **API Resources:** Dữ liệu trả về từ Controller PHẢI được định dạng qua `app/Http/Resources/` để giấu đi các trường nhạy cảm và chuẩn hóa định dạng JSON trả về cho FE.
- **Form Requests:** Mọi xác thực dữ liệu (Validation) đầu vào PHẢI được tách ra các class Request riêng trong `app/Http/Requests/`.

### Naming & Routing
- API Routes chỉ khai báo trong `routes/api.php` (Không dùng `web.php`).
- **RESTful Naming:** Tên API URL phải là danh từ số nhiều: `/api/tickets`, `/api/users`.
- PHP Classes (`PascalCase`), Variables & Methods (`camelCase`), Database Tables (`snake_case`, số nhiều).

### Xử lý lỗi (Error Handling)
- Trả về đúng HTTP Status Code: `200` (OK), `201` (Created), `400` (Bad Request), `403` (Forbidden), `404` (Not Found), `422` (Unprocessable Entity - Lỗi Validation).
- Không dùng `dd()` hoặc `dump()` trong code production.

---

## 2. QUY TẮC FRONTEND (REACT TYPESCRIPT)

### Cấu trúc Thư mục (Folder Structure)
- `/src/api`: Chứa các hàm gọi API (Axios instance, interceptors).
- `/src/components`: Chứa UI Components dùng chung (Button, Modal, Input).
- `/src/features`: Chia module theo nghiệp vụ (Ví dụ: `features/tickets`, `features/users`). Bên trong mỗi module sẽ có `components`, `hooks`, `types` riêng.
- `/src/hooks`: Custom Hooks dùng chung (VD: `useAuth`).
- `/src/pages`: Giao diện chính của các trang (Route views).

### Call API & Quản lý State
- **Axios Interceptors:** Mọi Request phải tự động đính kèm Token (Bearer Auth hoặc Sanctum Cookie) thông qua Axios config tập trung, không viết token thủ công ở mỗi trang.
- **Custom Hooks:** Thay vì gọi API trực tiếp trong component (`useEffect`), hãy bọc chúng vào Custom Hooks (Ví dụ: `useFetchTickets()`) để UI Component gọn gàng.
- **TypeScript:** Tất cả Props, API Response, và State đều phải được định nghĩa `interface` hoặc `type` rõ ràng. Tránh dùng `any`.

### Clean UI Component
- **Nguyên tắc SOLID:** Một Component chỉ làm MỘT việc duy nhất (Single Responsibility). Nếu trang quá dài, hãy cắt nhỏ thành các component con.
- **Tailwind CSS:** Chỉ dùng class của Tailwind. Khi một tổ hợp class quá dài và lặp lại nhiều lần, hãy dùng `@apply` trong file css hoặc tạo ra một Component con.

---

## 3. QUY TẮC CHUNG (GENERAL)
- Giữ vững tính nhất quán (Consistency) trong toàn bộ dự án.
- Luôn kiểm tra lỗi (Try/Catch) khi thực hiện các tác vụ nguy hiểm (Gọi API, Đọc ghi file, Transaction DB).
- Bắt buộc comment (`PHPDoc` cho PHP, và `JSDoc` cho TypeScript) ở các hàm xử lý logic phức tạp.
