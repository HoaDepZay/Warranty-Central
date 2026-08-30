# Sơ đồ Kiến trúc Hệ thống (System Architecture Flow)

Dự án sử dụng kiến trúc **3-Tier Architecture** (3 Tầng) ở phía Backend kết hợp với **Inertia.js** ở Frontend.

Mô hình dưới đây biểu diễn vòng đời của một Request (Yêu cầu) từ khi người dùng bấm nút trên màn hình cho đến khi dữ liệu được trả về.

## 1. Sơ đồ Luồng dữ liệu (Data Flow)

```mermaid
sequenceDiagram
    autonumber
    
    actor User as Người dùng (Browser)
    participant Route as Routes (web.php / api.php)
    participant Request as Form Request (Validation)
    participant Controller as Controller (Thin)
    participant Service as Service Layer (Logic)
    participant Repo as Repository (Data Access)
    participant DB as Database (MySQL)
    
    User->>Route: 1. Gửi HTTP Request (VD: POST /parts)
    
    Route->>Request: 2. Định tuyến & Gọi FormRequest
    Note over Request: Kiểm tra Validate (bắt buộc nhập, định dạng...)
    
    alt Validation Thất bại
        Request-->>User: Trả về lỗi 422 (Unprocessable Entity)
    else Validation Thành công
        Request->>Controller: 3. Chuyển dữ liệu "Sạch" tới Controller
    end
    
    Controller->>Service: 4. Gọi hàm xử lý (VD: $this->partService->createPart())
    Note over Controller: Controller KHÔNG chứa IF/ELSE logic nghiệp vụ
    
    Note over Service: Tính toán lợi nhuận, cấu trúc lại mảng data...
    Service->>Repo: 5. Gọi hàm lưu (VD: $this->partRepo->store())
    
    Note over Repo: Thực thi Eloquent (Part::create(...))
    Repo->>DB: 6. Truy vấn SQL INSERT
    DB-->>Repo: Trả về Object Model vừa tạo
    Repo-->>Service: Trả Model cho Service
    
    Note over Service: (Optional) Ghi log giao dịch, gửi email thông báo...
    Service-->>Controller: Trả Model hoặc Kết quả xử lý
    
    Note over Controller: Bọc data vào API Resource (nếu có)
    Controller-->>User: 7. Inertia::render() hoặc JSON Response
```

## 2. Vai trò của từng Tầng (Layer Roles)

Để hệ thống không bao giờ bị "rác" code (Spaghetti Code), mỗi tầng chỉ được phép làm đúng nhiệm vụ của nó (Nguyên tắc Single Responsibility):

### Tầng 1: `routes/` & `app/Http/Requests/` (Người gác cổng)
- **Vai trò:** Định tuyến URL tới đúng Controller. Kiểm tra định dạng dữ liệu đầu vào.
- **Không được làm:** Không được truy xuất Database trực tiếp ở đây. Không viết logic kiểm tra quyền (hãy dùng Middleware hoặc Policy).

### Tầng 2: `app/Http/Controllers/` (Giao thông viên - Thin Controller)
- **Vai trò:** Chỉ nhận Dữ liệu (từ Request), Giao việc (gọi Service), và Trả kết quả (Return View/JSON).
- **Không được làm:** Không viết thuật toán IF/ELSE tính toán giá, không gọi thẳng `Model::create()` hay `Model::where()`.

### Tầng 3: `app/Services/` (Trái tim nghiệp vụ - Service Layer)
- **Vai trò:** Nơi chứa 100% logic nghiệp vụ của doanh nghiệp (Business Logic). Ví dụ: "Khi tạo đơn bảo hành thì phải trừ linh kiện, gửi email cho khách, trừ tiền vào tài khoản...".
- **Lợi ích:** Gom mọi tính toán phức tạp vào đây. Giúp tái sử dụng (VD: Tạo đơn từ Web, tạo đơn từ App Mobile, tạo đơn từ cronjob tự động đều chỉ gọi chung 1 hàm ở Service).
- **Không được làm:** Không trả về HTTP Response. Không viết trực tiếp câu lệnh Eloquent Query ở đây.

### Tầng 4: `app/Repositories/` (Thủ kho - Data Access Layer)
- **Vai trò:** Lớp BẮT BUỘC duy nhất được phép "nói chuyện" với Database (bằng Eloquent hoặc DB Query Builder).
- **Lợi ích:** Tách bạch truy vấn. Nếu tương lai dự án đổi từ MySQL sang MongoDB, hoặc đổi Eloquent sang thư viện khác, bạn chỉ cần sửa code ở Repository mà KHÔNG CẦN đụng đến hàng ngàn dòng code ở Service hay Controller.

### Tầng 5: `app/Http/Resources/` (Bộ chuyển đổi)
- **Vai trò:** Format lại dữ liệu Model trước khi trả về cho Frontend (ẩn đi password, format lại ngày giờ `created_at`, custom key json).
