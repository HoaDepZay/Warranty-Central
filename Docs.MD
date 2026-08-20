1. Công nghệ sử dụng chi tiết
   Backend: Khung nền tảng Laravel (PHP 8.x) đảm nhiệm xử lý logic, định tuyến và bảo mật. Các nghiệp vụ liên quan đến tự động hóa dữ liệu sẽ được xử lý qua hệ thống Events/Observers của Laravel thay vì viết trigger trực tiếp dưới cơ sở dữ liệu.

Frontend: Xây dựng giao diện bằng React.js kết hợp với framework CSS Tailwind để thiết kế các UI component linh hoạt, tốc độ phản hồi nhanh chóng.

Cơ sở dữ liệu: Hệ quản trị MySQL/MariaDB. Cấu trúc schema được thiết kế chặt chẽ bằng Migrations, tối ưu hóa các câu lệnh truy vấn quan hệ phức tạp qua Eloquent ORM.

Tích hợp mở rộng: Hệ thống chuẩn bị sẵn các đầu cổng (webhook) để sau này dễ dàng kết nối với n8n cho việc tự động hóa tác vụ nội bộ, hoặc Zalo ZNS để gửi thông báo tiến độ sửa chữa cho khách hàng.

Công cụ phát triển: Khởi tạo môi trường ảo bằng Laragon và sử dụng VS Code làm IDE chính thức với các extension hỗ trợ PHP/React.

2. Kiến trúc dự án tổng thể
   Kiến trúc Hybrid (Lai): Tận dụng luồng kết nối Inertia.js làm cầu nối trực tiếp giữa Backend Laravel và Frontend React. Kiến trúc này loại bỏ sự phức tạp của việc phải viết hệ thống API phân mảnh, nhưng vẫn đảm bảo giao diện Client-Side Rendering (CSR) không tải lại trang.

Mô hình MVC & Service Pattern: Logic hệ thống tuân thủ mô hình Model-View-Controller. Các nghiệp vụ lõi (như tính toán chi phí, xuất/nhập kho) sẽ được cô lập vào các lớp Services chuyên biệt để code gọn gàng, dễ bảo trì.

3. Phân tích Module: Quản lý Nhân viên & Phân quyền (Auth)
   Xác thực (Authentication): Quản lý đăng nhập an toàn bằng bộ công cụ khởi tạo của Laravel. Mã hóa mật khẩu và bảo vệ các tuyến đường (routes) nội bộ.

Phân quyền (RBAC): Thiết lập cơ chế kiểm soát truy cập phân tầng (Ví dụ: Quản lý, Tiếp tân, Kỹ thuật viên). Mỗi vai trò chỉ có quyền truy cập vào các vùng chức năng và dữ liệu được chỉ định.

Điều phối (Assignment): Số hóa hồ sơ nhân sự và theo dõi khối lượng công việc hiện tại. Quản lý hoặc Tiếp tân có thể định tuyến, "gắn tag" và giao trực tiếp một case bảo hành cho một kỹ thuật viên chuyên trách.

4. Phân tích Module: Kho & Xử lý Bảo hành
   Quy trình Tiếp nhận: Ghi nhận lỗi thiết bị, phát sinh mã tra cứu hồ sơ duy nhất. Luân chuyển trạng thái máy trên bảng điều khiển không gian làm việc chung.

Kiểm soát Kho: Ghi nhận biến động vật tư. Hệ thống tự động trừ tồn kho và khóa linh kiện ngay khi được gán vào một lệnh sửa chữa đang kích hoạt để tránh hao hụt.
