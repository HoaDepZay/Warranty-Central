# Kiến trúc và Luồng Dữ liệu Dự án Warranty-Central

Tài liệu này phân tích cấu trúc mã nguồn (Codebase) của hệ thống **Warranty-Central** dựa trên kiến trúc nguyên khối hiện đại (The Modern Monolith) kết hợp giữa **Laravel, React.js và Inertia.js**.

---

## 1. Cấu trúc Thư mục và File chính

Toàn bộ dự án được đặt trong một thư mục thống nhất (`Warranty-Central-App`). Dưới đây là ý nghĩa của các thư mục và tập tin cốt lõi mà chúng ta sẽ làm việc hàng ngày:

### ⚙️ Vùng Backend (Xử lý bởi Laravel / PHP)

*   **`app/`**: Trái tim của ứng dụng Backend, chứa toàn bộ logic xử lý.
    *   **`app/Http/Controllers/`**: Tiếp nhận yêu cầu (Request) từ người dùng. Controller ở dự án này được giữ rất mỏng (Thin Controller), nhiệm vụ chính là gọi Service để xử lý và trả về dữ liệu cho Frontend bằng lệnh `Inertia::render()`.
    *   **`app/Models/`**: Đại diện cho các bảng trong CSDL (Database). Nơi khai báo các mối quan hệ (Relationships) như "Một Đơn bảo hành thuộc về Một Khách hàng".
    *   **`app/Services/`** *(Thư mục ta sẽ tạo thêm)*: Chứa các quy tắc nghiệp vụ phức tạp (Business Logic). Ví dụ: `InventoryService.php` sẽ phụ trách logic "kiểm tra tồn kho và trừ linh kiện".
    *   **`app/Http/Requests/`**: Nơi chứa các file kiểm tra tính hợp lệ của dữ liệu form (Form Validation) trước khi cho phép Controller xử lý.
    *   **`app/Observers/` & `app/Events/`**: Quản lý các sự kiện ngầm. Ví dụ: Khi Đơn bảo hành chuyển trạng thái "Hoàn thành", Observer sẽ tự động kích hoạt Event gửi thông báo qua Zalo ZNS.

*   **`routes/`**: Bản đồ đường đi của hệ thống.
    *   **`routes/web.php`**: Chứa 100% các đường dẫn (URL) của hệ thống. Ví dụ: URL `/tickets` sẽ được dẫn tới `TicketController`. Không cần dùng `api.php` do Inertia đã bao bọc luồng dữ liệu.

*   **`database/`**: Quản lý cấu trúc Cơ sở dữ liệu.
    *   **`database/migrations/`**: Chứa các đoạn code để tạo Bảng (Tables) và Cột (Columns) trong MySQL. Đây là "Git của cơ sở dữ liệu".
    *   **`database/seeders/`**: Code để tạo dữ liệu mẫu (như tài khoản Admin ban đầu) khi setup dự án.

### 🎨 Vùng Frontend (Xử lý bởi React / JavaScript)

*   **`resources/js/`**: Toàn bộ mã nguồn giao diện người dùng.
    *   **`resources/js/Pages/`**: Chứa các trang React hoàn chỉnh. Mỗi file ở đây tương ứng với một màn hình (VD: `Dashboard.jsx`, `Tickets/Index.jsx`). Các trang này nhận dữ liệu trực tiếp từ Controller.
    *   **`resources/js/Components/`**: Các mảnh ghép UI nhỏ, tái sử dụng được nhiều nơi (VD: `TextInput.jsx`, `PrimaryButton.jsx`, `Modal.jsx`).
    *   **`resources/js/Layouts/`**: Các bộ khung giao diện chung (VD: `AuthenticatedLayout.jsx` chứa Thanh bên Sidebar, Menu điều hướng trên cùng).

### 📄 Các File Cấu hình Quan trọng

*   **`.env`**: Nơi chứa các cấu hình bảo mật và môi trường (tên Database, mật khẩu, API keys của Zalo). Tuyệt đối không đưa file này lên Github.
*   **`vite.config.js`**: Cấu hình công cụ Vite để biên dịch siêu tốc các file React/Tailwind thành JS/CSS tinh gọn.
*   **`composer.json`**: Quản lý các thư viện mở rộng của Backend (PHP).
*   **`package.json`**: Quản lý các thư viện mở rộng của Frontend (Node.js/React).
*   **`GEMINI.md`**: File đặc biệt chứa "Luật" và quy định viết code cho AI (Coding Guidelines).

---

## 2. Luồng đi của dữ liệu (Data Flow)

Kiến trúc Inertia.js thay đổi hoàn toàn cách dữ liệu chảy trong hệ thống so với mô hình API truyền thống. Dưới đây là vòng đời của một thao tác cơ bản (VD: User bấm xem Danh sách Đơn bảo hành).

### A. Luồng Đọc Dữ Liệu (GET Request)

1.  **Người dùng (Browser):** Bấm vào link `http://localhost/tickets`.
2.  **Định tuyến (Laravel Route):** `web.php` bắt URL `/tickets` và gọi hàm `index()` trong `TicketController`.
3.  **Xử lý (Laravel Controller & Model):**
    *   `TicketController` gọi `Ticket::with('customer')->get()` để truy vấn MySQL.
    *   Controller đóng gói dữ liệu và trả về qua Inertia: `return Inertia::render('Tickets/Index', ['tickets' => $tickets]);`.
4.  **Hiển thị (React Page):**
    *   Inertia nhận cục dữ liệu JSON này và bơm thẳng vào component React `resources/js/Pages/Tickets/Index.jsx` dưới dạng **React Props**.
    *   Component React render thành HTML trên màn hình cực nhanh, không cần xuất hiện biểu tượng `Loading...` hay dùng `useEffect` gọi API.

### B. Luồng Ghi Dữ Liệu (POST/PUT Request)

Ví dụ: Nhân viên kỹ thuật bấm nút "Xác nhận sửa xong" trên 1 Đơn bảo hành.

1.  **Frontend (React Form):**
    *   Người dùng điền Form. React sử dụng hook `useForm()` của Inertia để theo dõi các thao tác nhập liệu.
    *   Khi bấm Submit, `useForm().post('/tickets/1/complete')` gửi yêu cầu lên server qua một AJAX XHR Request ngầm.
2.  **Định tuyến & Kiểm duyệt (Laravel):**
    *   `web.php` bắt request và đẩy vào Controller.
    *   Laravel tự động kiểm tra CSRF Token bảo mật.
    *   Form Request kiểm tra tính hợp lệ (VD: Bắt buộc phải có ảnh nghiệm thu).
        *   *(Nếu lỗi)*: Laravel trả lỗi về thẳng `useForm().errors` ở React để hiển thị chữ đỏ bên dưới ô input (không tải lại trang).
3.  **Xử lý nghiệp vụ (Laravel Service):**
    *   *(Nếu dữ liệu chuẩn)*: Controller gọi `TicketService->completeTicket()`.
    *   Logic tự động cập nhật CSDL MySQL. Event được phát đi (Kích hoạt Zalo ZNS).
4.  **Phản hồi (Controller -> React):**
    *   Controller không trả về JSON, mà chỉ đơn giản là `return redirect()->back();` (Quay lại trang cũ).
    *   Inertia thông minh sẽ ngầm hiểu đây là một luồng SPA. Nó tải lại dữ liệu mới nhất từ CSDL và chỉ cập nhật lại vùng hiển thị trên React Component (Trạng thái đơn từ "Đang xử lý" -> "Hoàn thành") mà **không hề chớp/tải lại trình duyệt**.

### Tổng kết

Với kiến trúc này, **Backend Laravel đóng vai trò như não bộ** (xử lý logic, bảo mật, truy xuất dữ liệu), còn **Frontend React đóng vai trò như cánh tay** (hiển thị UI động, tương tác mượt mà). Inertia là "hệ thần kinh" truyền dẫn trực tiếp dữ liệu (Props) giữa Não bộ và Cánh tay, triệt tiêu hoàn toàn sự cồng kềnh của mô hình RESTful API truyền thống.
