# Kiến trúc Inertia.js trong dự án Warranty-Central

Tài liệu này giải thích chi tiết về kiến trúc Inertia.js (The Modern Monolith) và cách chúng ta áp dụng nó vào hệ thống quản lý bảo hành **Warranty-Central**.

---

## 1. Vấn đề của mô hình truyền thống

Trước đây, khi muốn làm một trang web có trải nghiệm mượt mà không tải lại trang (SPA - Single Page Application), chúng ta thường phải làm theo mô hình **Tách biệt API**:

1. **Backend (Laravel):** Viết các API trả về JSON. Xây dựng hệ thống chứng thực bằng Token (JWT/Sanctum).
2. **Frontend (React):** Dựng một project riêng, sử dụng React Router để điều hướng trang. Gọi API bằng `axios` hoặc `fetch`, lưu dữ liệu vào state (Redux/Zustand), và xử lý hiển thị.

**Nhược điểm:** Bạn phải bảo trì 2 dự án, viết API định tuyến 2 lần (backend và frontend), quản lý state mệt mỏi, và thiết lập CORS, Token Auth rất phức tạp.

---

## 2. Giải pháp: Inertia.js là gì?

Inertia.js ra đời để giải quyết vấn đề trên. Nó được gọi là **The Modern Monolith** (Kiến trúc nguyên khối hiện đại).

Inertia cho phép bạn xây dựng ứng dụng SPA (React/Vue) hoàn chỉnh nhưng **không cần phải viết API** và **không cần Client-side Routing**.

### Cách hoạt động:
- **Routing:** Laravel hoàn toàn đảm nhận việc định tuyến (Routing).
- **Controller:** Thay vì trả về một View HTML (`return view('...')`) hoặc trả về JSON API, Laravel Controller sẽ trả về một Component React thông qua Inertia: `return Inertia::render('Dashboard', $data);`
- **Data (Dữ liệu):** Dữ liệu từ Controller được truyền *trực tiếp* vào Component React dưới dạng **Props**. Bạn không cần dùng `useEffect` để fetch dữ liệu từ API nữa.
- **Trải nghiệm:** Khi người dùng click vào một link (`<Link>` của Inertia), Inertia sẽ ngầm gửi một request XHR (AJAX) đến Laravel. Laravel nhận diện được đây là request từ Inertia, nên nó chỉ trả về dữ liệu JSON của trang mới chứ không tải lại toàn bộ layout HTML. Giao diện thay đổi mượt mà và tức thì.

---

## 3. Áp dụng Inertia vào Warranty-Central

Thay vì chia 2 folder `BE` và `FE`, toàn bộ hệ thống của chúng ta sẽ nằm trong thư mục `Warranty-Central-App`.

### Cấu trúc thư mục (tóm tắt)
```text
Warranty-Central-App/
├── app/                  # Logic Backend (Models, Controllers, Services của Laravel)
├── database/             # Migrations, Seeders
├── routes/
│   └── web.php           # Nơi định nghĩa các đường dẫn (URLs)
├── resources/
│   ├── css/              # Tailwind CSS
│   └── js/               
│       ├── Pages/        # Các trang giao diện chính (Ví dụ: Dashboard.jsx, Tickets/Index.jsx)
│       └── Components/   # Các UI component tái sử dụng (Button, Modal, Table...)
└── package.json          # Quản lý thư viện React/Vite
```

### Ví dụ quy trình xử lý thực tế: Chức năng xem danh sách đơn bảo hành

**Bước 1: Khai báo Route (routes/web.php)**
```php
Route::get('/tickets', [TicketController::class, 'index'])->name('tickets.index');
```

**Bước 2: Xử lý Logic ở Backend Controller (app/Http/Controllers/TicketController.php)**
```php
public function index()
{
    // Lấy dữ liệu từ Database thông qua Model/Service
    $tickets = Ticket::with('customer', 'assignedTechnician')->get();

    // Thay vì return API, ta return trực tiếp giao diện React kèm dữ liệu
    return Inertia::render('Tickets/Index', [
        'tickets' => $tickets 
    ]);
}
```

**Bước 3: Hiển thị ở Frontend React (resources/js/Pages/Tickets/Index.jsx)**
```jsx
import React from 'react';
import { Head, Link } from '@inertiajs/react';
import Layout from '@/Components/Layout';

// Dữ liệu $tickets từ Backend tự động trở thành Props ở Frontend
export default function TicketIndex({ tickets }) {
    return (
        <Layout>
            <Head title="Danh sách bảo hành" />
            
            <h1 className="text-2xl font-bold">Danh sách đơn bảo hành</h1>
            
            {/* Không cần fetch data, có sẵn data để map ra luôn */}
            <table className="w-full mt-4">
                <tbody>
                    {tickets.map(ticket => (
                        <tr key={ticket.id}>
                            <td>{ticket.code}</td>
                            <td>{ticket.customer.name}</td>
                            <td>{ticket.status}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </Layout>
    );
}
```

### 4. Lợi ích mang lại cho dự án Warranty-Central
1. **Bảo mật tuyệt đối (Auth):** Sử dụng hệ thống Session truyền thống cực kỳ an toàn của Laravel. Không lo bị lộ JWT Token, không lo cấu hình CORS khó khăn giữa BE và FE. RBAC (Phân quyền) thực hiện dễ dàng ngay trên Laravel và truyền kết quả (ví dụ: `can_edit_ticket: true`) xuống React.
2. **Tốc độ phát triển cực nhanh:** Giao việc cho Kỹ thuật viên (Assignment)? Chỉ việc submit form từ React -> Laravel Controller xử lý cập nhật Database -> Laravel trả về dữ liệu mới. Trải nghiệm tức thời mà không cần viết API trung gian.
3. **Quản lý kho dễ dàng:** Mọi validation (kiểm tra tồn kho trước khi gắn linh kiện) được xử lý mạnh mẽ ở Backend bằng FormRequest của Laravel.

---
**Tóm lại:** Với `Warranty-Central-App`, chúng ta viết Code Backend bằng PHP (để lấy tính bảo mật, cấu trúc chặt chẽ), và viết UI bằng React (để có trải nghiệm người dùng tuyệt vời), và Inertia chính là "chất keo" dán 2 thứ này lại với nhau một cách hoàn hảo!
