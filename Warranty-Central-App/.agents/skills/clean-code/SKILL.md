---
name: clean-code
description: >-
  Kích hoạt skill này khi người dùng yêu cầu dọn dẹp, chuẩn hóa code, hoặc kiểm tra các vấn đề như file quá dài, hàm/component bị lặp lại, và tính tuân thủ của luồng nghiệp vụ (Middleware -> Router -> Controller -> Service -> Repository).
---

# Hướng dẫn Clean Code và Chuẩn hóa Dự án

Skill này cung cấp các bước để phân tích và dọn dẹp mã nguồn của dự án, đảm bảo tuân thủ kiến trúc và các tiêu chuẩn clean code.

## 1. Kiểm tra File và Hàm quá dài
- Phân tích các file chính trong dự án (`app/Http/Controllers`, `app/Services`, `app/Repositories`, `resources/js/Pages`, `resources/js/Components`).
- **Tiêu chí:**
  - File vượt quá 300 - 400 dòng cần được đánh dấu để xem xét tách nhỏ (refactoring).
  - Hàm vượt quá 40 - 50 dòng cần được chia nhỏ thành các hàm phụ trợ (helper/private methods).
- Đề xuất tạo các Trait, helper classes, hoặc chia nhỏ component UI ở Frontend thành các mảnh nhỏ hơn để dễ bảo trì.

## 2. Phát hiện Code Lặp lại (Duplication)
- **Backend (PHP/Laravel):** Tìm kiếm các đoạn logic giống nhau bị lặp lại nhiều lần trong các Controller hoặc Service. Yêu cầu gom chúng vào một lớp Service dùng chung hoặc Abstract class.
- **Frontend (React/Inertia):** Tìm các cụm UI (VD: Nút bấm có chung style, Form Input, cấu trúc Modal) bị copy/paste lặp lại ở nhiều Page. Yêu cầu tách chúng thành các Component tái sử dụng trong `resources/js/Components/`.

## 3. Kiểm tra Luồng Nghiệp vụ (Architecture Flow)
Dự án áp dụng kiến trúc **Service & Repository Pattern**. Mọi nghiệp vụ phải tuân thủ luồng đi chuẩn:
`Middleware` -> `Router` (web.php) -> `Controller` -> `Service` -> `Repository`.

Khi rà soát code, hãy kiểm tra chặt chẽ các lỗi vi phạm sau:
- **Middleware:** Đảm bảo các route có yêu cầu phân quyền được bảo vệ bởi middleware tương ứng (VD: `is_ticket_lead`, `is_admin`, `auth`).
- **Router:** Route phải gọi đến Controller, không được phép xử lý logic trực tiếp bằng Closure trong `routes/web.php` (ngoại trừ các route test tĩnh).
- **Controller:** 
  - Phải thật mỏng (Thin Controller).
  - Chỉ làm nhiệm vụ: Nhận Request -> Gọi Validate (FormRequest) -> Gọi Service -> Trả về Response (`Inertia::render` hoặc `redirect`).
  - **Lỗi phổ biến cần bắt:** Controller chứa logic tính toán phức tạp, hoặc sử dụng trực tiếp Model (`User::where...`) thay vì thông qua Service/Repository.
- **Service:**
  - Là nơi chứa toàn bộ Business Logic (tính toán, gọi sự kiện, xử lý file, gửi email).
  - Tránh viết các câu lệnh truy vấn DB thuần túy, nên gọi qua Repository.
- **Repository:**
  - Chịu trách nhiệm tương tác trực tiếp với Database (Eloquent queries, filter, find).
  - **Lỗi phổ biến cần bắt:** Controller gọi trực tiếp Repository bỏ qua Service (nếu nghiệp vụ có xử lý logic).

## 4. Cách thức thực thi và Báo cáo
Khi người dùng yêu cầu Clean Code, Agent cần làm theo các bước sau:
1. **Quét mã nguồn:** Đọc và phân tích các thư mục/file theo yêu cầu.
2. **Lập Báo cáo (Artifact):** Tạo một báo cáo markdown cho người dùng trình bày rõ:
   - Tổng quan các vấn đề phát hiện được.
   - Danh sách cụ thể các file/hàm cần refactor (chỉ ra dòng code vi phạm, quá dài hoặc lặp lại).
   - Các luồng nghiệp vụ đang vi phạm kiến trúc (Thiếu Middleware, Controller quá dày, gọi DB trực tiếp từ Controller...).
3. **Đề xuất Kế hoạch:** Đưa ra phương án refactor cụ thể cho từng vấn đề.
4. **Hỏi ý kiến người dùng:** Đợi người dùng phê duyệt Kế hoạch trước khi thực sự tiến hành sửa đổi các file (viết code).
