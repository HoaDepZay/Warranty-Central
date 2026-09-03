# Quy tắc viết code (Clean Code & Guidelines) - Warranty Central

Dự án này sử dụng kiến trúc **Modern Monolith (Laravel + Inertia.js + React + TypeScript)**:
- **Backend (BE):** Laravel 10/11 đóng vai trò xử lý logic và trả về giao diện qua `Inertia::render()`.
- **Frontend (FE):** React + TypeScript (Vite) nhận dữ liệu (Props) trực tiếp từ Backend, không cần gọi API qua Axios để lấy dữ liệu trang (ngoại trừ các thao tác phụ).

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

### Quản lý Dữ liệu (Inertia.js & Forms)
- Sử dụng hook `useForm` của `@inertiajs/react` thay vì tự quản lý state và gọi Axios thủ công cho các thao tác CRUD.
- Dữ liệu ban đầu (Props) được tự động nạp vào từ Laravel Controller, không cần dùng `useEffect` để fetch data khi load trang.
- **TypeScript:** Tất cả Props từ Inertia, API Response, và State đều phải được định nghĩa `interface` hoặc `type` rõ ràng. Tránh dùng `any`.

### Clean UI Component & DRY (Don't Repeat Yourself)
- **Tái sử dụng Form (Form Reusability):** TUYỆT ĐỐI KHÔNG lặp lại code giao diện Form giữa trang Thêm mới (`Create.tsx`) và Cập nhật (`Edit.tsx`). BẮT BUỘC phải tạo một Component dùng chung (ví dụ: `PartForm.tsx`) nhận vào props `mode="create" | "edit"`, `data`, `setData`, và `submit`. Hai trang `Create` và `Edit` chỉ đóng vai trò là vỏ bọc (wrapper) khởi tạo `useForm` và gọi Component dùng chung này.
- **Tối ưu Component:** Nếu trang quá dài (trên 150-200 dòng), hãy cắt nhỏ thành các component con (Ví dụ: `ImageGallery`, `StatusToggle`, `QuickSelect`). Một Component chỉ làm MỘT việc duy nhất (Single Responsibility).
- **Tailwind CSS:** Chỉ dùng class của Tailwind. Khi một tổ hợp class quá dài và lặp lại nhiều lần, hãy dùng `@apply` trong file css hoặc tạo ra một Component con.

---

## 3. QUY TẮC CHUNG (GENERAL)
- Giữ vững tính nhất quán (Consistency) trong toàn bộ dự án.
- Luôn kiểm tra lỗi (Try/Catch) khi thực hiện các tác vụ nguy hiểm (Gọi API, Đọc ghi file, Transaction DB).
- Bắt buộc comment (`PHPDoc` cho PHP, và `JSDoc` cho TypeScript) ở các hàm xử lý logic phức tạp.
