# Quy tắc viết code (Coding Guidelines) cho Warranty-Central

Tài liệu này định nghĩa các quy tắc lập trình, đặt tên và kiến trúc cho dự án **Warranty-Central** (sử dụng Laravel, React, Inertia, Tailwind). Agent AI phải tuân thủ nghiêm ngặt các quy tắc này khi sinh code.

## 1. Naming Conventions (Quy tắc đặt tên)
- **PHP Classes (Models, Controllers, Services):** `PascalCase` (VD: `TicketController`, `InventoryService`).
- **PHP Variables & Methods:** `camelCase` (VD: `$customerName`, `calculateTotal()`).
- **Database Tables:** `snake_case`, số nhiều (VD: `users`, `tickets`, `parts`). Bảng trung gian (pivot) là số ít, xếp theo thứ tự abc (VD: `part_ticket`).
- **Database Columns:** `snake_case` (VD: `created_at`, `ticket_id`, `serial_number`).
- **React Components:** `PascalCase.jsx` (VD: `TicketList.jsx`, `Dashboard.jsx`).
- **React Props & State:** `camelCase` (VD: `isModalOpen`, `ticketData`).

## 2. Kiến trúc Laravel + Inertia
- **Không viết API nội bộ:** Không sử dụng thư mục `routes/api.php` cho frontend. Tất cả route cho giao diện người dùng phải được khai báo trong `routes/web.php`.
- **Controllers mỏng (Thin Controllers):** Controller chỉ làm nhiệm vụ tiếp nhận Request, gọi Service để xử lý logic, và trả về dữ liệu.
- **Inertia Render:** Controller luôn kết thúc bằng `return Inertia::render('Path/To/Component', $data);` (không dùng `return view()` hoặc `return response()->json()`).
- **Validation:** Luôn sử dụng Form Request của Laravel (`php artisan make:request`) để validate dữ liệu, không validate trực tiếp trong Controller.
- **Business Logic (Logic Nghiệp vụ):** Mọi logic tính toán phức tạp (như tính phí bảo hành, trừ tồn kho) phải được viết trong thư mục `app/Services/`.
- **Events & Observers:** Khi có các tác động chéo (VD: tạo đơn bảo hành thành công -> gửi tin nhắn Zalo ZNS), phải dùng Laravel Events hoặc Eloquent Observers, không viết cứng vào Controller.

## 3. Kiến trúc React (Frontend)
- **Fetch Data:** Dữ liệu ban đầu (Initial Data) phải được truyền từ Backend sang thông qua Props của trang (Page Props). **TUYỆT ĐỐI KHÔNG** dùng `useEffect` kết hợp `axios/fetch` để gọi dữ liệu hiển thị lần đầu khi load trang.
- **Form Submission:** Sử dụng hook `useForm` của thư viện `@inertiajs/react` để xử lý submit form, quản lý state và hiển thị lỗi validation từ Laravel.
- **Components:** Chia nhỏ UI thành các component tái sử dụng (Button, Modal, Input) và đặt trong `resources/js/Components/`. Layout dùng chung đặt trong `resources/js/Layouts/`.
- **CSS:** Chỉ sử dụng Tailwind CSS (utility classes), không viết CSS thuần trừ khi bắt buộc.

## 4. Clean Code
- Xóa các dòng console.log(), dd(), dump() thừa trước khi hoàn thiện tính năng.
- Viết comment (docblocks) rõ ràng cho các hàm phức tạp.
- Tuân thủ chuẩn PSR-12 của PHP.
