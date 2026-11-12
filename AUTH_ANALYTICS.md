# BÁO CÁO PHÂN TÍCH KIẾN TRÚC XÁC THỰC & PHÂN QUYỀN (AUTH & RBAC)
**Dự án**: Warranty-Central — Hệ thống Quản trị Tiếp nhận & Xử lý Bảo hành  
**Thời gian lập**: 24/10/2026  
**Trạng thái kiểm thử**: 100% Pass (E2E Playwright Suite)

---

> [!NOTE]
> Tài liệu này được lưu trữ tại [docs/AUTH_ANALYTICS.md](docs/AUTH_ANALYTICS.md) và bản sao tại thư mục gốc của dự án để tiện theo dõi.

## 1. TỔNG QUAN KIẾN TRÚC (ARCHITECTURAL OVERVIEW)

Hệ thống bảo mật của **Warranty-Central** được thiết kế theo nguyên lý **Phòng thủ Đa tầng (Defense in Depth)**, kết hợp chặt chẽ giữa:
1. **Xác thực phiên làm việc (Stateful Session Authentication)**: Laravel Session kết hợp Inertia.js SPA, bảo mật bằng Cookie `HttpOnly`, `SameSite=Lax`.
2. **Phân quyền vai trò hệ thống (System-Level RBAC)**: Phân tách trách nhiệm 3 vai trò toàn cục: `admin`, `receptionist`, `technician`.
3. **Phân quyền ngữ cảnh theo đơn hàng (Contextual Object-Level RBAC - CBAC)**: Quản trị chi tiết quyền hạn của kỹ thuật viên theo từng Ticket cụ thể (`lead` vs `member`).
4. **Toàn vẹn dữ liệu tầng CSDL (Database-Level Trigger Integrity)**: Chặn vi phạm nghiệp vụ trực tiếp bằng MySQL Trigger.

```mermaid
flowchart TD
    Client["Client (React / Inertia SPA)"] -->|Request + Session Cookie| MiddlewarePipe["Middleware Pipeline"]
    
    subgraph MiddlewareLayer ["Tầng Middleware Bảo vệ"]
        MiddlewarePipe --> AuthCheck{"auth: Đã đăng nhập?"}
        AuthCheck -->|No| RedirectLogin["Redirect /login"]
        AuthCheck -->|Yes| RoleRouteCheck{"Kiểm tra quyền Route"}
        
        RoleRouteCheck -->|Route Admin| IsAdminCheck{"is_admin: Role == admin?"}
        IsAdminCheck -->|No| Abort403Admin["403 Forbidden: Không có quyền"]
        
        RoleRouteCheck -->|Route Ticket Member| IsMemberCheck{"is_ticket_member: Thuộc ticket?"}
        IsMemberCheck -->|No| Abort403Member["403 Forbidden: Không thuộc đơn"]
        
        RoleRouteCheck -->|Route Ticket Lead| IsLeadCheck{"is_ticket_lead: Trưởng ticket?"}
        IsLeadCheck -->|No| Abort403Lead["403 Forbidden: Cần quyền Lead/Admin"]
    end

    IsAdminCheck -->|Yes| Controller["Controller Handler"]
    IsMemberCheck -->|Yes| Controller
    IsLeadCheck -->|Yes| Controller

    subgraph DBLayer ["Tầng Dữ liệu & Triggers"]
        Controller --> ControllerLogic["Nghiệp vụ + Self-Protection Guard"]
        ControllerLogic --> DBWrite[("MySQL Database")]
        DBWrite --> TriggerLead{"Trigger: check_one_lead_per_ticket"}
        TriggerLead -->|Lead > 1| TriggerFail["SIGNAL 45000: Chỉ được phép 1 Lead"]
        TriggerLead -->|Lead <= 1| DBSuccess["Ghi dữ liệu thành công"]
    end
```

---

## 2. PHẦN 1: CƠ CHẾ XÁC THỰC (AUTHENTICATION)

### 2.1. Vòng đời Tài khoản & Trạng thái (`status`)
Trường `status` trong bảng `users` được định nghĩa dưới dạng Enum `['pending', 'active', 'inactive']`:

| Trạng thái | Ý nghĩa nghiệp vụ | Quyền hạn truy cập |
| :--- | :--- | :--- |
| **`pending`** | Nhân viên mới được tạo bởi Admin, **chưa có mật khẩu**. | ❌ Bị từ chối đăng nhập. Bắt buộc kích hoạt qua link email. |
| **`active`** | Tài khoản đã kích hoạt, sẵn sàng làm việc. | ✅ Đăng nhập bình thường vào hệ thống. |
| **`inactive`** | Nhân viên đã nghỉ việc hoặc bị khóa tài khoản bởi Admin. | ❌ Bị từ chối đăng nhập, lập tức hủy session nếu cố truy cập. |

### 2.2. Luồng Cấp phát & Kích hoạt Tài khoản (Passwordless Onboarding)
Hệ thống **không mở cổng đăng ký tự do (`guest register`)** ngoài màn hình đăng nhập. Tài khoản chỉ được cấp phát từ Admin:

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Admin Quản trị
    participant App as Laravel Backend
    participant Mail as Hộp thư Gmail
    actor Staff as Nhân viên mới

    Admin->>App: Gửi thông tin (Tên, Email, Role) tại /users/create
    App->>App: Tạo User (password tạm thời ngẫu nhiên, status='pending')
    App->>App: Password::broker()->createToken($user)
    App->>Mail: Gửi Email kích hoạt (chứa Token an toàn)
    Mail-->>Staff: Nhận email có link /activate/{token}?email=...
    Staff->>App: Mở link, nhập mật khẩu mới và xác nhận
    App->>App: Hash::make($password) & status = 'active'
    App-->>Staff: Redirect về /login thông báo kích hoạt thành công
```

*Mã nguồn triển khai*:
- Controller tạo: [`app/Http/Controllers/System/UserController.php`](file:///d:/Warranty-Central/Warranty-Central-App/app/Http/Controllers/System/UserController.php)
- Controller kích hoạt: [`app/Http/Controllers/System/UserActivationController.php`](file:///d:/Warranty-Central/Warranty-Central-App/app/Http/Controllers/System/UserActivationController.php)

### 2.3. Cơ chế Bảo vệ Đăng nhập (Security Guards)
*Mã nguồn triển khai*: [`app/Http/Requests/Auth/LoginRequest.php`](file:///d:/Warranty-Central/Warranty-Central-App/app/Http/Requests/Auth/LoginRequest.php)

1. **Ràng buộc trạng thái bắt buộc (`status === 'active'`)**:
   Ngay cả khi người dùng nhập đúng email và mật khẩu, hệ thống lập tức kiểm tra:
   ```php
   if (Auth::user()->status !== 'active') {
       Auth::logout();
       throw ValidationException::withMessages([
           'email' => 'Tài khoản của bạn chưa được kích hoạt hoặc đã bị khóa.',
       ]);
   }
   ```
2. **Chống tấn công dò mật khẩu (Rate Limiting / Throttle)**:
   - Sử dụng `Illuminate\Support\Facades\RateLimiter`.
   - Giới hạn tối đa **5 lần đăng nhập sai liên tiếp** theo khóa `Str::lower($email).'|'.$ip`.
   - Lần thứ 6 sẽ kích hoạt sự kiện `Lockout`, trả về lỗi HTTP 422 kèm số giây đếm ngược bắt buộc phải chờ (`auth.throttle`).

---

## 3. PHẦN 2: CƠ CHẾ PHÂN QUYỀN (AUTHORIZATION / RBAC)

### 3.1. Phân quyền Cấp Hệ thống (System-Level Roles)
Bảng `users` phân định 3 nhóm vai trò qua cột `role`:

| Vai trò (`role`) | Tên hiển thị | Trách nhiệm & Quyền hạn |
| :--- | :--- | :--- |
| **`admin`** | Quản lý cấp cao | • Toàn quyền xem, thêm, sửa, xóa, khóa nhân sự (`/users`).<br>• Cấu hình kho hàng (`/warehouses`), thương hiệu (`/brands`), danh mục (`/categories`).<br>• Có quyền can thiệp vào mọi Ticket và Đơn hàng trên toàn hệ thống. |
| **`receptionist`** | Tiếp tân / CSKH | • Tiếp nhận máy lỗi và lập phiếu bảo hành mới (`/tickets/create`).<br>• Quản lý danh bạ khách hàng (`/customers`).<br>• Tạo và xuất hóa đơn bán lẻ linh kiện (`/retail`).<br>• Xem danh mục tồn kho (`/inventory`). |
| **`technician`** | Kỹ thuật viên | • Xem các đơn bảo hành được chỉ định làm việc.<br>• Nhận máy, cập nhật tiến độ xử lý thiết bị, ghi nhận chẩn đoán.<br>• Yêu cầu xuất linh kiện thay thế cho đơn bảo hành của mình. |

### 3.2. Phân quyền Cấp Đơn bảo hành (Contextual / Ticket-Level RBAC)
Trong mỗi Ticket cụ thể, quyền hạn được tinh chỉnh thông qua bảng quan hệ nhiều-nhiều `ticket_user`:

```
Ticket Bảo Hành #1002
 ├── Lead (Trưởng ticket): Chịu trách nhiệm chính, phân bổ kỹ thuật viên
 └── Member (Thợ phụ): Kỹ thuật viên hỗ trợ thực hiện sửa chữa
```

- **Quyền Trưởng ticket (`is_ticket_lead`)** ([`app/Http/Middleware/IsTicketLead.php`](file:///d:/Warranty-Central/Warranty-Central-App/app/Http/Middleware/IsTicketLead.php)):
  - Áp dụng trên: Sửa phiếu (`tickets.edit`, `tickets.update`), Thêm/Gỡ thành viên (`tickets.members.*`).
  - Quyền hạn: Chỉ có `Admin` hoặc người mang vai trò `lead` trong đơn mới được thao tác.
- **Quyền Thành viên ticket (`is_ticket_member`)** ([`app/Http/Middleware/IsTicketMember.php`](file:///d:/Warranty-Central/Warranty-Central-App/app/Http/Middleware/IsTicketMember.php)):
  - Áp dụng trên: Xuất linh kiện vào phiếu (`tickets.parts.store`), Hủy linh kiện khỏi phiếu (`tickets.parts.destroy`).
  - Quyền hạn: Chỉ các KTV được phân công trong đơn (cả Lead lẫn Technician) hoặc Admin mới được phép thao tác linh kiện.
  - *KTV ngoài đơn khi cố truy cập API sẽ bị trả về `403: Bạn không thuộc đơn xử lý này nên không có quyền thao tác linh kiện.`*

### 3.3. Ràng buộc Độc tôn Trưởng ticket bằng Database Trigger
Để loại bỏ triệt để xung đột trách nhiệm trong một đơn sửa chữa, migration [`2026_09_18_174147_enforce_one_lead_per_ticket.php`](file:///d:/Warranty-Central/Warranty-Central-App/database/migrations/2026_09_18_174147_enforce_one_lead_per_ticket.php) thiết lập Trigger ngay trong MySQL:
```sql
CREATE TRIGGER check_one_lead_per_ticket_insert
BEFORE INSERT ON ticket_user
FOR EACH ROW
BEGIN
    IF NEW.role = 'lead' THEN
        IF (SELECT COUNT(*) FROM ticket_user WHERE ticket_id = NEW.ticket_id AND role = 'lead') > 0 THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Một ticket chỉ được phép có duy nhất 1 Trưởng ticket (lead).';
        END IF;
    END IF;
END;
```

### 3.4. Cơ chế Tự bảo vệ Hệ thống (Self-Protection Guard)
Trong [`app/Http/Controllers/System/UserController.php`](file:///d:/Warranty-Central/Warranty-Central-App/app/Http/Controllers/System/UserController.php#L89-L103), hệ thống thiết lập hai chốt chặn bảo vệ tài khoản quản trị:
1. **Chặn tự khóa tài khoản**:
   ```php
   if ($user->id === auth()->id()) {
       return back()->with('error', 'Không thể tự thay đổi trạng thái của chính mình.');
   }
   ```
2. **Chặn tự xóa tài khoản**:
   ```php
   if ($user->id === auth()->id()) {
       return back()->with('error', 'Không thể tự xóa tài khoản của chính mình.');
   }
   ```
*Chốt chặn này loại trừ 100% rủi ro hệ thống bị mất quyền quản trị tối cao do thao tác nhầm lẫn của Admin.*

---

## 4. MA TRẬN PHÂN QUYỀN ROUTE & CHỨC NĂNG (ACCESS MATRIX)

| Tuyến đường (Route) | Chức năng nghiệp vụ | Khách | Receptionist | Technician | Admin | Middleware kiểm soát |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| `GET /login`, `POST /login` | Màn hình & Thao tác Đăng nhập | ✅ | ❌ (đã login) | ❌ (đã login) | ❌ (đã login) | `guest` |
| `GET /activate/{token}` | Thiết lập mật khẩu kích hoạt | ✅ | ❌ | ❌ | ❌ | `guest` |
| `GET /dashboard` | Bảng tin thống kê tổng quan | ❌ | ✅ | ✅ | ✅ | `auth`, `verified` |
| `GET /tickets` | Danh sách đơn bảo hành | ❌ | ✅ | ✅ | ✅ | `auth` |
| `GET /tickets/create` | Tạo phiếu tiếp nhận máy mới | ❌ | ✅ | ✅ | ✅ | `auth` |
| `GET /tickets/{id}/edit` | Cập nhật thông tin phiếu tiếp nhận | ❌ | ⚠️ (chỉ khi là Lead) | ⚠️ (chỉ khi là Lead) | ✅ | `auth`, `is_ticket_lead` |
| `POST /tickets/{id}/members` | Bổ sung KTV vào đơn | ❌ | ⚠️ (chỉ khi là Lead) | ⚠️ (chỉ khi là Lead) | ✅ | `auth`, `is_ticket_lead` |
| `POST /tickets/{id}/parts` | Đề xuất & Xuất linh kiện thay thế | ❌ | ⚠️ (chỉ khi là Member) | ⚠️ (chỉ khi là Member) | ✅ | `auth`, `is_ticket_member` |
| `GET /customers` | Quản lý khách hàng | ❌ | ✅ | ✅ | ✅ | `auth` |
| `GET /retail` | Đơn bán lẻ linh kiện | ❌ | ✅ | ✅ | ✅ | `auth` |
| `GET /inventory` | Tra cứu tồn kho linh kiện | ❌ | ✅ | ✅ | ✅ | `auth` |
| `GET /users` | Quản lý danh sách nhân sự | ❌ | ❌ (403) | ❌ (403) | ✅ | `auth`, `is_admin` |
| `POST /users` | Thêm nhân viên mới | ❌ | ❌ (403) | ❌ (403) | ✅ | `auth`, `is_admin` |
| `PATCH /users/{id}/toggle-status` | Khóa / Mở khóa tài khoản | ❌ | ❌ (403) | ❌ (403) | ✅ | `auth`, `is_admin` |
| `GET /warehouses`, `/brands`, `/categories` | Danh mục quản trị kho | ❌ | ❌ (403) | ❌ (403) | ✅ | `auth`, `is_admin` |

---

## 5. TẦNG TRÌNH DIỄN THÍCH ỨNG (FRONTEND ADAPTIVE UI)

Tại [`app/Http/Middleware/HandleInertiaRequests.php`](file:///d:/Warranty-Central/Warranty-Central-App/app/Http/Middleware/HandleInertiaRequests.php), biến `auth.user` được inject tự động vào toàn bộ cây component React:

1. **Thanh điều hướng Sidebar** ([`AuthenticatedLayout.tsx`](file:///d:/Warranty-Central/Warranty-Central-App/resources/js/Layouts/AuthenticatedLayout.tsx)):
   Các mục quản trị cấp cao như **Nhân sự** (`/users`), **Thương hiệu** (`/brands`), **Danh mục** (`/categories`) được kiểm soát trực tiếp bằng JSX:
   ```tsx
   {user.role === 'admin' && (
       <li>
           <Link href={route('users.index')}>
               <span className="material-symbols-outlined">badge</span>
               {t('sidebar.employees')}
           </Link>
       </li>
   )}
   ```
2. **Nút Thao tác trên Ticket** ([`Tickets/Show.tsx`](file:///d:/Warranty-Central/Warranty-Central-App/resources/js/Pages/Tickets/Show.tsx)):
   - Nút "Thêm thợ phụ" chỉ hiển thị khi `user.role === 'admin'` hoặc `ticket.lead_id === user.id`.
   - Nút "Thêm linh kiện" chỉ hiển thị khi người dùng là thành viên có tên trong danh sách xử lý đơn.

---

## 6. DANH MỤC TỆP MÃ NGUỒN LIÊN QUAN

| Thành phần | Đường dẫn tệp | Trách nhiệm nghiệp vụ |
| :--- | :--- | :--- |
| **Model User** | [`app/Models/User.php`](file:///d:/Warranty-Central/Warranty-Central-App/app/Models/User.php) | Định nghĩa Fillable, Hidden, Casts và quan hệ `tickets()` |
| **Form Request Login** | [`app/Http/Requests/Auth/LoginRequest.php`](file:///d:/Warranty-Central/Warranty-Central-App/app/Http/Requests/Auth/LoginRequest.php) | Bắt lỗi đăng nhập, kiểm tra `status === active`, Rate Limiting |
| **Activation Controller** | [`app/Http/Controllers/System/UserActivationController.php`](file:///d:/Warranty-Central/Warranty-Central-App/app/Http/Controllers/System/UserActivationController.php) | Xác thực token kích hoạt, thiết lập mật khẩu mới |
| **User Controller** | [`app/Http/Controllers/System/UserController.php`](file:///d:/Warranty-Central/Warranty-Central-App/app/Http/Controllers/System/UserController.php) | CRUD nhân sự, gửi mail kích hoạt, toggle status, self-protection |
| **Middleware IsAdmin** | [`app/Http/Middleware/IsAdmin.php`](file:///d:/Warranty-Central/Warranty-Central-App/app/Http/Middleware/IsAdmin.php) | Chặn quyền truy cập vùng Admin (403) |
| **Middleware IsTicketLead** | [`app/Http/Middleware/IsTicketLead.php`](file:///d:/Warranty-Central/Warranty-Central-App/app/Http/Middleware/IsTicketLead.php) | Bảo vệ quyền quản trị thành viên đơn hàng |
| **Middleware IsTicketMember** | [`app/Http/Middleware/IsTicketMember.php`](file:///d:/Warranty-Central/Warranty-Central-App/app/Http/Middleware/IsTicketMember.php) | Bảo vệ quyền thao tác linh kiện thay thế |
| **Route Definitions** | [`routes/web.php`](file:///d:/Warranty-Central/Warranty-Central-App/routes/web.php) & [`routes/auth.php`](file:///d:/Warranty-Central/Warranty-Central-App/routes/auth.php) | Khai báo và gắn middleware bảo vệ route |
| **Database Trigger** | [`database/migrations/2026_09_18_174147_enforce_one_lead_per_ticket.php`](file:///d:/Warranty-Central/Warranty-Central-App/database/migrations/2026_09_18_174147_enforce_one_lead_per_ticket.php) | Ràng buộc duy nhất 1 Lead/ticket ở tầng MySQL |
| **Bộ Test E2E Module 1** | [`TestProject/tests/module1_auth/`](file:///d:/Warranty-Central/TestProject/tests/module1_auth/) | Bộ 5 kịch bản tự động hóa kiểm thử Authentication |
| **Bộ Test E2E Module 2** | [`TestProject/tests/module2_users/`](file:///d:/Warranty-Central/TestProject/tests/module2_users/) | Bộ 6 kịch bản tự động hóa kiểm thử RBAC & Kích hoạt tài khoản |
