# Luồng Đăng Nhập / Đăng Ký Email-First & Kích Hoạt Tài Khoản Guest

Tài liệu mô tả luồng xác thực hợp nhất (2 bước) dành cho **Website Bán hàng (`Warranty Store`)**, giải quyết đồng bộ trường hợp khách hàng đã mua hàng không cần đăng nhập (Guest Checkout) muốn quay lại tạo tài khoản để quản lý đơn hàng và bảo hành điện tử Serial/IMEI.

---

## 1. Sơ đồ luồng nghiệp vụ (Flowchart)

```mermaid
flowchart TD
    A(["Khách hàng vào trang Đăng nhập / Đăng ký"]) --> B["Bước 1: Nhập Email & bấm 'Tiếp theo'"]
    B --> C["Website gọi API POST /api/storefront/auth/check-email"]
    C --> D{"Kiểm tra Email trong hệ thống"}

    D -->|"1. Đã có trong customer_accounts"| E["Nhánh 1: Đăng nhập"]
    E --> E1["Hiện Email + Nút '← Đổi email' + Ô nhập Mật khẩu"]
    E1 --> E2["POST /api/storefront/auth/login"]
    E2 --> Z(["Cấp Sanctum Token & Chuyển về Trang chủ / Đơn hàng"])

    D -->|"2. Có trong customers / orders, chưa có customer_accounts"| F["Nhánh 2: Khách Guest từng mua hàng"]
    F --> F1["Thông báo: 'Email đã có lịch sử mua hàng, vui lòng kích hoạt tài khoản'"]
    F1 --> F2["Nhập SĐT đã đặt hàng (hoặc OTP Email) + Mật khẩu mới + Xác nhận mật khẩu"]
    F2 --> F3{"Đối chiếu SĐT / OTP hợp lệ?"}
    F3 -->|"Sai"| F4["Báo lỗi xác thực, cho nhập lại"]
    F4 --> F2
    F3 -->|"Đúng"| F5["Tạo customer_accounts gắn với customer_id cũ"]
    F5 --> Z

    D -->|"3. Chưa tồn tại trong hệ thống"| G["Nhánh 3: Khách hàng mới"]
    G --> G1["Hiện form Đăng ký: Họ tên, SĐT, Mật khẩu, Xác nhận mật khẩu"]
    G1 --> G2["POST /api/storefront/auth/register"]
    G2 --> G3["Tạo Customer + CustomerAccount mới"]
    G3 --> Z
```

---

## 2. Sơ đồ tuần tự hệ thống (Sequence Diagram)

```mermaid
sequenceDiagram
    autonumber
    actor User as Khách hàng
    participant Web as Website (127.0.0.1:8010)
    participant API as Warranty-Central-App API
    participant DB as MySQL (customers, customer_accounts)

    User->>Web: Nhập Email & bấm "Tiếp theo"
    Web->>API: POST /api/storefront/auth/check-email { email }
    API->>DB: Kiểm tra customer_accounts & customers

    alt Đã có tài khoản (customer_accounts)
        API-->>Web: { status: "has_account" }
        Web-->>User: Hiển thị form Nhập mật khẩu
        User->>Web: Nhập mật khẩu & Đăng nhập
        Web->>API: POST /api/storefront/auth/login
        API-->>Web: { token, customer }
    else Đã mua hàng dạng Guest (chỉ có ở customers/orders)
        API-->>Web: { status: "guest_purchased", masked_phone: "090***456" }
        Web-->>User: Thông báo kích hoạt tài khoản + Yêu cầu SĐT đối chiếu & Mật khẩu mới
        User->>Web: Nhập SĐT + Mật khẩu mới + Xác nhận mật khẩu
        Web->>API: POST /api/storefront/auth/activate-guest
        API->>DB: Đối chiếu SĐT với customer/order & Tạo customer_accounts
        API-->>Web: { token, customer } (đồng bộ toàn bộ đơn cũ)
    else Khách hàng hoàn toàn mới
        API-->>Web: { status: "new_customer" }
        Web-->>User: Hiển thị form Đăng ký (Họ tên, SĐT, Mật khẩu)
        User->>Web: Điền thông tin & Đăng ký
        Web->>API: POST /api/storefront/auth/register
        API->>DB: Tạo customers + customer_accounts
        API-->>Web: { token, customer }
    end

    Web-->>User: Đăng nhập thành công & Hiển thị lịch sử đơn hàng
```

---

## 3. Đặc tả Endpoint & Quy tắc bảo mật

| Endpoint | Mục đích | Dữ liệu đầu vào | Kết quả trả về |
| :--- | :--- | :--- | :--- |
| `POST /api/storefront/auth/check-email` | Kiểm tra trạng thái Email ở Bước 1 | `email` | `status`: `has_account` \| `guest_purchased` \| `new_customer` |
| `POST /api/storefront/auth/login` | Đăng nhập khách đã có tài khoản | `email`, `password` | `token`, `customer` |
| `POST /api/storefront/auth/activate-guest` | Kích hoạt tài khoản cho khách Guest từng mua | `email`, `phone` (hoặc `otp`), `password`, `password_confirmation` | `token`, `customer` |
| `POST /api/storefront/auth/register` | Đăng ký tài khoản mới hoàn toàn | `name`, `phone`, `email`, `password`, `password_confirmation` | `token`, `customer` |

### Quy tắc bảo mật bắt buộc
1. **Không cho kích hoạt tài khoản Guest chỉ bằng Email**: Bắt buộc đối chiếu **Số điện thoại đặt hàng** (hoặc **OTP Email**) để tránh người lạ nhập email của khách khác rồi đặt mật khẩu chiếm quyền xem đơn hàng.
2. **Che một phần SĐT gợi ý (`masked_phone`)**: Khi trả về `guest_purchased`, API chỉ gợi ý dạng `090***456` để khách nhớ đúng số đã dùng mà không làm lộ toàn bộ SĐT.
3. **Cho phép quay lại Bước 1**: Mọi màn hình Bước 2 đều có nút **`← Đổi email khác`** để khách sửa nếu gõ nhầm.
