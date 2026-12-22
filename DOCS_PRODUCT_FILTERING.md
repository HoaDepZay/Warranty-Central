# Giải thích Nghiệp vụ & Kỹ thuật Cơ chế Lọc Sản Phẩm Nhanh (`Website Store`)

Tài liệu phân tích chi tiết cách hệ thống **Warranty Store (`Website`)** và **Warranty Central API (`Warranty-Central-App`)** phối hợp để xử lý bộ lọc sản phẩm nhanh, mượt ở cả Trang chủ (`/`) và Trang Danh mục (`/products`).

---

## 1. Hướng Nghiệp vụ (Business Logic & Trải nghiệm người dùng)

Trong thực tế thương mại điện tử, hành vi lọc sản phẩm của khách hàng được chia thành **2 ngữ cảnh khác nhau**, do đó nghiệp vụ cũng xử lý theo 2 hướng:

### 1.1. Lọc khám phá nhanh tại Trang chủ (`/` — Section "Gợi ý cho bạn") & Mega-Menu
- **Hành vi khách hàng**: Khách vừa vào trang chủ, muốn bấm qua lại nhanh giữa các danh mục (*Laptop*, *Bàn phím*, *Chuột*, *Màn hình*...) và chọn nhanh hãng (*Lenovo*, *Dell*, *ASUS*...) để xem 10 sản phẩm tiêu biểu.
- **Yêu cầu nghiệp vụ**:
  1. **Không chuyển trang / không reload**: Phải phản hồi tức thì khi bấm chuyển tab danh mục hoặc pill thương hiệu.
  2. **Lọc liên hoàn thông minh (Cascading Filter)**: Khi chọn một danh mục (ví dụ *Laptop*), dải thương hiệu bên dưới (và trong Mega-Menu khi hover) **chỉ hiển thị các hãng có sản phẩm thuộc danh mục đó**, tránh tình trạng khách bấm vào hãng không có sản phẩm nào.
  3. **Tự động reset trạng thái không hợp lệ**: Nếu khách đang chọn hãng *Keychron* ở danh mục *Bàn phím*, sau đó chuyển sang tab *Laptop*, hệ thống tự động đưa bộ lọc hãng về *Tất cả hãng* để tránh ra danh sách rỗng.

### 1.2. Lọc tìm kiếm chuyên sâu tại Trang Danh mục (`/products`)
- **Hành vi khách hàng**: Khách cần tìm chính xác theo tên/mã SKU, kết hợp nhiều điều kiện (Danh mục + Thương hiệu + Nhóm hàng Thiết bị/Linh kiện/Phụ kiện + Khoảng giá + Chỉ còn hàng + Sắp xếp giá tăng/giảm/giảm giá nhiều nhất) và duyệt qua nhiều trang.
- **Yêu cầu nghiệp vụ**:
  1. **Đồng bộ URL (Shareable / Bookmarkable)**: Mọi điều kiện lọc đều nằm trên query string (`?category=5&brand=22&price=over-3m&page=2`) để khách có thể F5, chia sẻ link hoặc bấm nút Back trình duyệt mà không mất bộ lọc.
  2. **Phân trang chính xác**: Đếm đúng tổng số sản phẩm thỏa điều kiện và trả về từng trang (`12` sản phẩm/trang).

---

## 2. Hướng Kỹ thuật (Technical Architecture)

Hệ thống gồm 2 ứng dụng chạy tách biệt:
- **`Website` (`127.0.0.1:8010`)**: Laravel Blade render giao diện cho khách hàng.
- **`Warranty-Central-App` (`127.0.0.1:8000`)**: Cung cấp REST API (`/api/storefront/*`) truy vấn MySQL.

Để lọc nhanh mà không bị nghẽn ở bước gọi HTTP giữa 2 server hoặc truy vấn SQL lặp lại, hệ thống áp dụng **2 kỹ thuật cốt lõi** sau:

### 2.1. Kỹ thuật 1: Preload + File Cache + Client-Side Filtering (`< 1ms`) ở Trang chủ

```mermaid
flowchart LR
    A["Khách mở Trang chủ (/)"] --> B{"Website Cache\nweb_home_data_v2\n(TTL 120s)"}
    B -->|"Cache HIT"| D["Render HTML + Nhúng JSON\nwindow.__tpHomeProducts"]
    B -->|"Cache MISS"| C["Gọi API /api/storefront/products?per_page=150\n(API cũng cache sf_products_v1_* 120s)"]
    C --> D
    D --> E["Khách bấm Tab Danh mục / Pill Hãng"]
    E --> F["JS tpFilterSuggested() lọc mảng trên RAM\n(< 1ms, 0 HTTP request)"]
    F --> G["Cập nhật DOM #tpSuggestedGrid & #tpSuggestBrandPills"]
```

- **Chi tiết triển khai**:
  - **Backend API** ([StorefrontController.php](file:///d:/Warranty-Central/Warranty-Central-App/app/Http/Controllers/Api/StorefrontController.php#L28-L70)): Mở rộng giới hạn `per_page` tối đa lên `200`, cho phép Trang chủ lấy toàn bộ sản phẩm đang mở bán (`~145` sản phẩm) chỉ trong **1 lần gọi**.
  - **Danh sách `brand_ids` theo danh mục** ([StorefrontController.php](file:///d:/Warranty-Central/Warranty-Central-App/app/Http/Controllers/Api/StorefrontController.php#L86-L110)): API `/api/storefront/categories` truy vấn sẵn các cặp `(category_id, brand_id)` đang mở bán và gắn mảng `brand_ids` vào từng danh mục (cache `120s` với key `sf_categories_v2`). Nhờ đó cả Mega-Menu và section "Gợi ý cho bạn" biết ngay danh mục nào có những hãng nào.
  - **Website Preload** ([StorefrontController.php](file:///d:/Warranty-Central/Website/app/Http/Controllers/StorefrontController.php#L16-L39)): Cache toàn bộ gói dữ liệu Trang chủ vào `CACHE_STORE=file` trong `120` giây.
  - **Frontend JS** ([home.blade.php](file:///d:/Warranty-Central/Website/resources/views/shop/home.blade.php#L285-L380)):
    - Nhúng mảng rút gọn `window.__tpHomeProducts` (chỉ gồm các field cần để render card: `sku`, `name`, `price`, `original_price`, `discount_percent`, `stock`, `category_id`, `brand_id`, `warranty_months`, `condition_label`, `image_url`).
    - Hàm `tpSyncSuggestBrands()` đọc `data-brand-ids` của tab đang chọn để ẩn/hiện đúng các pill hãng tương ứng.
    - Hàm `tpFilterSuggested()` dùng `Array.prototype.filter(...).slice(0, 10)` ngay trong RAM trình duyệt và render lại HTML card tức thì.

---

### 2.2. Kỹ thuật 2: Server-Side Filtering + Query-Hash File Cache tại `/products`

```mermaid
sequenceDiagram
    autonumber
    actor User as Khách hàng
    participant Web as Website (/products)
    participant WCache as Website File Cache
    participant API as Warranty-Central API
    participant ACache as API File Cache
    participant DB as MySQL (waranty-central)

    User->>Web: GET /products?category=5&brand=22
    Web->>WCache: Tìm key web_catalog_p_v1_{md5(filters)}
    alt Website Cache HIT
        WCache-->>Web: Trả kết quả ngay (~10-50ms)
    else Website Cache MISS
        Web->>API: GET /api/storefront/products?category_id=5&brand_id=22
        API->>ACache: Tìm key sf_products_v1_{md5(query)}
        alt API Cache HIT
            ACache-->>API: Trả JSON đã cache
        else API Cache MISS
            API->>DB: SQL WHERE + withSum(stock) + withCount(serials) + paginate(12)
            DB-->>API: Bản ghi trang hiện tại
            API->>ACache: Lưu cache 120s
        end
        API-->>Web: JSON { data, links, total }
        Web->>WCache: Lưu cache 60s
    end
    Web-->>User: Render trang Danh mục
```

- **Chi tiết triển khai**:
  - **File Cache thay cho Database Cache**: Trong `.env` của `Warranty-Central-App` (`CACHE_STORE=file`) và `Website` (`CACHE_STORE=file`), cache được đọc/ghi trực tiếp trên ổ đĩa local nên không tốn kết nối DB cho thao tác kiểm tra cache.
  - **Query-Hash Key (`md5`)**: Mỗi tổ hợp bộ lọc trên `/products` được băm thành key duy nhất (`web_catalog_p_v1_` + `md5(json_encode($filters))`). Nếu khách bấm lại cùng bộ lọc hoặc chuyển qua lại giữa các trang đã xem, kết quả trả về ngay lập tức.
  - **Eager Loading & Subquery Aggregation**: Trong `StorefrontController::products()`, các quan hệ `brand`, `category`, `primaryImage` được nạp sẵn bằng `with(...)`, còn tồn kho tại kho online được tính gộp bằng `withSum(...)` và `withCount(...)` ngay trong 1 câu SQL phân trang thay vì chạy query N+1 cho từng sản phẩm.

### 2.3. Kịch bản vận hành thực tế (Lazy Cache & Vòng đời 120 giây)
1. **Khách hàng đầu tiên vào website**:
   - Server kiểm tra File Cache thấy chưa có (hoặc đã hết hạn `120s`) → gọi API lấy danh sách sản phẩm rút gọn từ DB → **lưu vào File Cache trên server** (`120s`) → đồng thời **đẩy dữ liệu đó xuống trình duyệt** (`window.__tpHomeProducts`) để khách đầu tiên thực hiện lọc tức thì trên client (`< 1ms`).
2. **Khách hàng thứ 2, 3, 4... vào website (khi cache còn hạn)**:
   - Server **không cần gọi API hay query MySQL nữa**, chỉ đọc thẳng dữ liệu từ **File Cache trên server** rồi đẩy xuống trình duyệt cho từng khách lọc tức thì trên RAM của máy họ.
3. **Sau 120 giây (hết hạn TTL)**:
   - File cache được đánh dấu hết hạn (expired). Server không tự chạy ngầm nếu không có người dùng truy cập; ngay khi có **khách hàng kế tiếp** vào trang, hệ thống tự động lặp lại Bước 1 để làm mới dữ liệu.

| Cache Key | Nơi lưu | Thời hạn (TTL) | Mục đích |
| :--- | :--- | :--- | :--- |
| `web_home_data_v2` | `Website` (`file`) | `120 giây` | Dữ liệu Trang chủ & mảng preload lọc nhanh |
| `web_catalog_p_v1_*` | `Website` (`file`) | `60 giây` | Kết quả phân trang & lọc ở `/products` |
| `web_catalog_meta_v1`, `tp_store_nav_meta_v1` | `Website` (`file`) | `120 giây` | Danh mục (kèm `brand_ids`) & Thương hiệu |
| `sf_products_v{ver}_*` | `Warranty-Central-App` (`file`) | `120 giây` | API danh sách sản phẩm (tự đổi version khi cập nhật kho/SP) |
| `sf_product_v{ver}_*` | `Warranty-Central-App` (`file`) | `60 giây` | API chi tiết sản phẩm theo SKU |

### 2.4. Chuẩn hóa Query (`Query Normalization`) & Tự động làm mới Cache (`sf_catalog_version`)
1. **Chuẩn hóa Query trước khi băm `md5`** ([StorefrontController::catalog()](file:///d:/Warranty-Central/Website/app/Http/Controllers/StorefrontController.php#L79-L95) & [CatalogController::normalizeQuery()](file:///d:/Warranty-Central/Warranty-Central-App/app/Http/Controllers/Api/Storefront/CatalogController.php#L199-L216)):
   - Loại bỏ tham số rỗng (`null`, `""`) và giá trị mặc định (`page=1`, `sort=relevance`).
   - Chuẩn hóa từ khóa tìm kiếm về chữ thường, gộp khoảng trắng thừa.
   - Sắp xếp key theo alphabet (`ksort`) trước khi `md5()`, giúp các URL khác thứ tự tham số (ví dụ `?brand=22&category=5` và `?category=5&brand=22&page=1&sort=relevance`) dùng chung **1 file cache duy nhất**.
2. **Tự động vô hiệu hóa Cache API (`sf_catalog_version`)**:
   - [Part.php](file:///d:/Warranty-Central/Warranty-Central-App/app/Models/Part.php#L31-L128) lắng nghe sự kiện `saved` / `deleted` và [InventoryService.php](file:///d:/Warranty-Central/Warranty-Central-App/app/Services/InventoryService.php#L118) gọi `Part::bumpCatalogCache()` mỗi khi nhập/xuất/điều chỉnh tồn kho.
   - Biến `sf_catalog_version` tăng lên `+1` giúp toàn bộ key cache API tự động chuyển sang phiên bản mới mà không cần xóa toàn bộ cache hệ thống (`Cache::flush()`).

---

## 3. Đánh đổi (Trade-offs) & Hướng mở rộng quy mô lớn

| Tiêu chí | Giải pháp hiện tại | Lưu ý / Đánh đổi | Hướng nâng cấp khi quy mô lớn (>10.000 SP) |
| :--- | :--- | :--- | :--- |
| **Tốc độ lọc Trang chủ** | Preload + JS lọc trên RAM (`< 1ms`) | Chỉ phù hợp khi số lượng sản phẩm mở bán vừa phải (`~100–500` SP) | Chuyển sang API tìm kiếm chuyên dụng + debounce / pagination |
| **Độ mới dữ liệu (Freshness)** | Cache `60s – 120s` + `sf_catalog_version` | API tự làm mới ngay khi Admin sửa SP/tồn kho; `Website` giữ cache tối đa `60–120s` | Đồng bộ event webhook xóa cache trực tiếp sang `Website` |
| **Tìm kiếm toàn văn (`search`)** | SQL `LIKE %keyword%` + Cache | Khi dữ liệu hàng chục nghìn dòng, `LIKE %...%` không tận dụng được B-Tree index | Dùng **Laravel Scout + Meilisearch / Typesense** hoặc MySQL Full-Text Index |
| **Hệ thống Cache** | `CACHE_STORE=file` | Tốc độ rất tốt cho 1 node server | Dùng **Redis** khi chạy nhiều server / container song song |
