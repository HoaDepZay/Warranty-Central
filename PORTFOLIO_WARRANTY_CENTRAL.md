# Warranty-Central — Hệ sinh thái Quản trị Bán lẻ Công nghệ, Bảo hành Điện tử & Điều phối Sửa chữa Đa kênh (Omnichannel ERP, Warranty & E-Commerce Platform)

> **Tagline (Dùng cho tiêu đề Portfolio):**
> Nền tảng hợp nhất **POS Bán lẻ**, **Thương mại điện tử**, **Bảo hành điện tử theo Serial/IMEI** và **Quản trị Trung tâm Sửa chữa & Điều phối Kỹ thuật viên tại nhà** với thanh toán VietQR Realtime.

---

## 1. Tổng quan Dự án (Project Overview)

Trong thực tế vận hành các chuỗi cửa hàng công nghệ (Laptop, PC, Điện thoại, Linh kiện), quy trình nghiệp vụ thường bị phân mảnh giữa phần mềm bán hàng, file Excel quản lý Serial bảo hành và sổ tay theo dõi ca sửa chữa kỹ thuật.

**Warranty-Central** được xây dựng nhằm giải quyết trọn vẹn vòng đời của một thiết bị công nghệ từ trước đến sau bán hàng trên một nguồn dữ liệu duy nhất:
1. **Nhập kho & Quản lý đa chi nhánh** (sản phẩm, biến thể cấu hình/màu sắc, điều chuyển kho, định danh từng máy bằng Serial/IMEI).
2. **Bán hàng đa kênh (Omnichannel)** tại quầy **POS** và trên **Website Thương mại điện tử** (hỗ trợ đặt hàng nhanh không cần tài khoản, thanh toán chuyển khoản QR tự động, quản lý đặt cọc).
3. **Kích hoạt & Tra cứu Bảo hành điện tử** gắn liền mã đơn hàng, thông tin chủ sở hữu và thời hạn bảo hành (1–120 tháng).
4. **Hỗ trợ Khách hàng, Sửa chữa tại Trung tâm & Điều phối Kỹ thuật viên tại nhà (On-site Service)** khép kín từ lúc khách gửi yêu cầu, kiểm tra hạn bảo hành, báo giá, xuất linh kiện sửa chữa, nghiệm thu hình ảnh/video, thanh toán QR trực tuyến, hẹn lịch trả máy đến quyết toán hoa hồng cho kỹ thuật viên.

---

## 2. Kiến trúc Hệ thống (System Architecture)

Dự án được thiết kế theo kiến trúc **tách biệt giữa Core ERP/Backend và Storefront (Decoupled Architecture)**, giao tiếp qua RESTful API và WebSocket thời gian thực:

```mermaid
flowchart LR
    subgraph Client["Giao diện Người dùng"]
        AdminUI["Admin / POS / Kỹ thuật<br/>(React 18 + TypeScript + Inertia.js)"]
        StoreUI["Website Bán hàng & Cổng Khách hàng<br/>(Laravel 13 SSR + Blade)"]
    end

    subgraph Core["Warranty-Central-App (Core ERP & API)"]
        API["RESTful Storefront API<br/>(Laravel Sanctum + Rate Limit)"]
        ERP["ERP Modules<br/>(Inventory, POS, Tickets, RBAC, Commissions)"]
        Queue["Async Queue & Scheduler<br/>(Mail, Auto-Expire QR Orders)"]
        Reverb["Laravel Reverb<br/>(WebSocket Server :8080)"]
    end

    subgraph Data["Lưu trữ & Tìm kiếm"]
        MySQL[("MySQL 8<br/>(ACID + Pessimistic Lock)")]
        Meili[("Meilisearch<br/>(Full-Text & Facet Engine)")]
        Cache[("Multi-Layer Cache<br/>(Versioned Server Cache)")]
    end

    subgraph External["Tích hợp Bên thứ ba"]
        SePay["SePay Payment Gateway<br/>(VietQR + Webhook)"]
        SMTP["SMTP Mail Service<br/>(Transactional Emails)"]
    end

    AdminUI <-->|"Inertia Protocol"| ERP
    StoreUI <-->|"HTTP JSON + Bearer Token"| API
    AdminUI <-->|"WebSocket (Chat, Notifications)"| Reverb
    StoreUI <-->|"WebSocket (Realtime QR Payment)"| Reverb

    API --> ERP
    ERP --> MySQL
    ERP <--> Meili
    ERP <--> Cache
    ERP --> Queue
    Queue --> SMTP
    SePay -->|"Webhook Giao dịch Ngân hàng"| API
    API -->|"Broadcast Payment Confirmed"| Reverb
```

### Cấu trúc Monorepo / Multi-Project
- **`Warranty-Central-App/`**: Hệ thống lõi (Core ERP, POS, Quản lý Kho, Bảo hành Serial, Quy trình Sửa chữa, Điều phối KTV, Phân quyền RBAC, cổng Webhook SePay và hệ thống REST API).
- **`Website/`**: Website Thương mại điện tử & Cổng tự phục vụ cho khách hàng (Mua sắm, Tra cứu bảo hành, Theo dõi đơn hàng, Gửi yêu cầu hỗ trợ, Nghiệm thu & Thanh toán phí sửa chữa online).
- **`TestProject/`**: Bộ kiểm thử tự động End-to-End (Playwright) cho các luồng nghiệp vụ và phân quyền.

---

## 3. Các Phân hệ Nghiệp vụ Chính (Key Functional Modules)

### 3.1. Quản lý Kho Đa Chi nhánh & Biến thể Sản phẩm (Inventory & Multi-Warehouse)
- Quản lý danh mục sản phẩm, thương hiệu, nhà cung cấp, đơn vị tính và thông số kỹ thuật động (JSON).
- Hỗ trợ **sản phẩm đa biến thể** (`PartVariant` — cấu hình RAM/SSD, màu sắc, giá bán/giá vốn và SKU riêng cho từng biến thể).
- Theo dõi tồn kho độc lập theo từng kho (`part_warehouse`, `part_variant_warehouse`), cảnh báo mức tồn tối thiểu, nhập/xuất/điều chỉnh tồn và phiếu chuyển kho hàng loạt (`StockTransfer`), lưu toàn bộ lịch sử biến động (`PartTransaction`).

### 3.2. Bán lẻ Đa kênh: POS tại quầy & Website Thương mại điện tử
- **Màn hình POS tại quầy:** Tìm kiếm nhanh theo tên/SKU, chọn kho xuất, chọn biến thể, gắn trực tiếp Serial/IMEI xuất bán để tự động kích hoạt bảo hành ngay khi hoàn tất đơn, hỗ trợ thu tiền mặt và quét VietQR.
- **Website Bán hàng:**
  - Giao diện hiện đại đồng bộ hệ thống Icon Line, Mega-Menu danh mục lọc thương hiệu thông minh, trang lọc sản phẩm đa tiêu chí và lọc tức thì ngay tại trang chủ.
  - **Guest Checkout + Email-First Authentication:** Cho phép khách đặt hàng ngay không cần tài khoản; khi đăng nhập/đăng ký bằng cơ chế **Email-First**, hệ thống tự động nhận diện khách từng mua vãng lai, cho phép xác thực bằng SĐT đặt hàng để kích hoạt tài khoản và **đồng bộ toàn bộ lịch sử đơn hàng cũ**.
  - Quản lý đơn hàng phía khách: hủy đơn trước khi giao, chuyển đổi phương thức từ COD sang thanh toán QR trực tuyến, gửi yêu cầu đổi/trả hàng trong thời hạn quy định.

### 3.3. Quản trị Bảo hành Điện tử theo Serial / IMEI (`WarrantySerial`)
- Tra cứu mã đơn hàng (`WEB-...`, `RET-...`), hiển thị tiến độ nhập Serial trên từng dòng sản phẩm của đơn và kích hoạt thời hạn bảo hành linh hoạt (1 tháng – 10 năm).
- Ràng buộc chống đăng ký trùng Serial đa tầng (Database Unique Index, Form Validation và Transaction Lock).
- Cổng tra cứu bảo hành trực tuyến công khai trên Website và tự động đối chiếu điều kiện bảo hành khi tiếp nhận máy lỗi.

### 3.4. Tiếp nhận Hỗ trợ CSKH & Quy trình Kỹ thuật Sửa chữa / Bảo hành (`SupportRequest` & `Ticket`)
- **Tách biệt 2 tầng nghiệp vụ thực tế:**
  1. **Yêu cầu Hỗ trợ Khách hàng (`SupportRequest` — mã `SUP-...`):** Tiếp nhận 7 nhóm vấn đề từ Website (*Hỗ trợ đơn hàng, Kiểm tra chính sách bảo hành, Hướng dẫn sử dụng, Tư vấn nâng cấp/Báo giá, Yêu cầu sửa chữa/bảo hành, Khiếu nại/Góp ý, Khác*). Nhân viên CSKH phản hồi trực tiếp lên cổng tài khoản khách hàng, hoặc **chuyển đổi 1-click** sang tạo phiếu kỹ thuật (tự động điền sẵn dữ liệu khách, thiết bị, Serial, mô tả lỗi và liên kết mã phiếu).
  2. **Phiếu Kỹ thuật Sửa chữa / Bảo hành (`Ticket` — mã `TCK-...`):**
     - Tự động kiểm tra Serial khi tạo phiếu: nếu thiết bị không thuộc diện còn hạn bảo hành sẽ tự động cảnh báo và chuyển sang luồng *Sửa chữa dịch vụ*.
     - Chuẩn hóa quy trình trạng thái từng bước: `Tiếp nhận` → `Kiểm tra` → (`Chờ linh kiện`) → `Sửa chữa` → `Hoàn thành` → `Đã trả` (hoặc `Hủy ticket trả khách`).
     - Quản lý thành viên phụ trách (Lead & Kỹ thuật viên), xuất linh kiện sửa chữa trừ kho trực tiếp, tính phí dịch vụ & chi phí thực tế, kèm khung **Chat nội bộ realtime** ngay trên từng phiếu.
     - **Nghiệm thu, Thanh toán Online & Hẹn trả máy khép kín:** Khi KTV hoàn tất sửa chữa và cập nhật hình ảnh/video tình trạng hoàn thành (`completion_media_url`), hệ thống gửi email thông báo cho khách. Khách hàng vào cổng `/account` xem hình ảnh nghiệm thu, quét mã **VietQR thanh toán phí sửa chữa online**, và chủ động đặt lịch nhận lại máy (*Nhận tại trung tâm* hoặc *Đặt ship giao tận nơi* theo ngày giờ mong muốn).

### 3.5. Điều phối Kỹ thuật viên tại nhà (`OnsiteTask`) & Hoa hồng (`Commission`)
- Lập lịch sửa chữa/bảo hành tận nơi theo khung giờ, xem lịch cá nhân và lịch tổng thể toàn bộ KTV.
- Quy trình hiện trường cho KTV: Nhận ca / Từ chối ca → Check-in → Thực hiện & Check-out hoàn thành.
- Tự động ghi nhận, phê duyệt và quyết toán chi trả hoa hồng kỹ thuật viên theo ca hoàn thành.

### 3.6. Phân quyền Hạt mịn & Ủy quyền Động (Granular RBAC & Dynamic Delegation)
- Tinh giản vai trò gốc thành `Admin` (toàn quyền) và `Staff`, kiểm soát truy cập bằng **35 quyền chi tiết theo từng Use Case** trên toàn bộ hệ thống (Middleware bảo vệ chặt chẽ ở tầng Route & Controller).
- Hỗ trợ **Ủy quyền động (`can_delegate`)**: Admin có thể cho phép một nhân sự chia sẻ lại quyền được cấp cho đồng nghiệp kèm **thời hạn hiệu lực (`expires_at`)**; khi thu hồi quyền gốc sẽ tự động thu hồi dây chuyền (Cascade Revoke) các quyền đã ủy quyền và ghi nhận đầy đủ vào Nhật ký phân quyền (`PermissionLog`).

---

## 4. Điểm nhấn Kỹ thuật Nổi bật (Engineering Highlights)

### 1. Kiến trúc Tìm kiếm & Lọc Sản phẩm Tốc độ cao (Multi-Layer Caching + Meilisearch + Live Stock Hydration)
- **Trang chủ & Màn hình POS:** Áp dụng kỹ thuật **Preload + Server File Cache + Client-Side Filtering**, nạp dữ liệu tĩnh từ File Cache phía server và lọc trực tiếp trên RAM trình duyệt với độ trễ gần như bằng `0ms`, trong khi vẫn hydrate số lượng tồn kho thực tế từ MySQL để đảm bảo chính xác tuyệt đối khi bán.
- **Trang Danh mục & Kho (`Catalog` & `WarrantySerial`):** Kết hợp **File Cache có đánh phiên bản (`sf_catalog_version` tự động invalidate qua Model Events)** với công cụ tìm kiếm **Meilisearch (Laravel Scout)** cho phép tìm kiếm không dấu, chịu lỗi gõ sai và lọc đa chiều (danh mục, hãng, khoảng giá, tồn kho), kèm cơ chế tự động fallback về MySQL nếu search engine gián đoạn.
- Tích hợp cơ chế Request Tracing (`X-Web-Cache`, `X-API-Source`, `X-API-Time-Ms`) rút ngắn thời gian phản hồi từ `~1.9s` xuống `~120ms` (qua Meilisearch) và `<10ms` (khi trúng File Cache).

### 2. Thanh toán VietQR Tự động & Phản hồi Realtime qua WebSocket (0-Polling Architecture)
- Tích hợp cổng **SePay Webhook** tự động bóc tách nội dung chuyển khoản để đối soát thanh toán cho cả **Đơn hàng bán lẻ** (hỗ trợ thanh toán 1 phần/đặt cọc và thanh toán đủ) lẫn **Phiếu sửa chữa kỹ thuật (`TCK-...`)**.
- Thay thế cơ chế HTTP Polling truyền thống (vốn gây hàng chục nghìn request dư thừa khi nhiều khách cùng chờ quét QR) bằng **Laravel Reverb WebSocket** (`ShouldBroadcastNow`): ngay khi Webhook xác nhận tiền về, Backend phát sự kiện tức thì lên kênh của đơn hàng/phiếu sửa chữa giúp giao diện khách hàng tự cập nhật trạng thái trong `<100ms` với **0 HTTP request thừa** (kèm cơ chế fallback thông minh khi rớt mạng WS).

### 3. Đảm bảo Toàn vẹn Dữ liệu & Chống Race Condition (`ACID Transaction` & `Pessimistic Locking`)
- Toàn bộ luồng đặt hàng, xuất linh kiện, gán Serial và hủy đơn đều bọc trong `DB::transaction(..., 3)` (tự động retry khi xảy ra Deadlock) kết hợp khóa bi quan `lockForUpdate()` trên dòng tồn kho sản phẩm, tồn kho biến thể và bản ghi `PartSerial`.
- Xử lý triệt để các edge-case thực tế: gộp dòng trùng SKU trước khi kiểm tra tồn kho để chống lách số lượng; kiểm tra khớp số lượng Serial khả dụng khi hai thu ngân cùng thao tác; hoàn trả đồng bộ cả tồn kho sản phẩm gốc lẫn biến thể khi hủy đơn; đẩy tác vụ gửi Email vào `DB::afterCommit()` để tránh Queue Worker đọc dữ liệu chưa commit.
- Thiết lập **Scheduled Command (`orders:expire-unpaid-qr`)** chạy định kỳ tự động hủy các đơn giữ chỗ QR quá hạn 15 phút chưa thanh toán, giải phóng tồn kho và Serial cho khách hàng tiếp theo.

---

## 5. Công nghệ Sử dụng (Tech Stack)

| Tầng (Layer) | Công nghệ / Thư viện |
| :--- | :--- |
| **Backend & API** | PHP 8.3, Laravel 13, Laravel Sanctum (Token Auth), Repository & Service Pattern |
| **Admin / ERP Frontend** | React 18, TypeScript 5, Inertia.js 2.0, Tailwind CSS, Vite 8, i18next |
| **Storefront Frontend** | Laravel Blade SSR, Custom Responsive CSS Design System, Vanilla JS ES6+ |
| **Database & Search** | MySQL 8.4, Laravel Scout, Meilisearch (Full-text & Faceted Search) |
| **Realtime & Async** | Laravel Reverb (WebSocket), Pusher JS SDK, Laravel Queue Worker & Task Scheduler |
| **Thanh toán & Hạ tầng** | SePay VietQR & Webhook, SMTP Transactional Mail, Cloudflare Tunnel, Laragon |
| **Testing & Monitoring** | Playwright (E2E Testing), PHPUnit, Laravel Pulse |

---

## 6. Bản Tóm tắt Ngắn (Dùng để dán trực tiếp vào CV / Resume)

### Bản Tiếng Việt (Cho CV Tiếng Việt)
**Warranty-Central — Hệ thống Quản trị Bán lẻ, Bảo hành Điện tử & Điều phối Sửa chữa Đa kênh** *(Full-stack Developer)*
- Xây dựng hệ sinh thái tách biệt gồm **Core ERP/POS/CRM** (Laravel 13, React, TypeScript, Inertia.js) và **Website Thương mại điện tử** (Laravel SSR, Sanctum REST API) quản lý trọn vòng đời thiết bị từ nhập/chuyển kho đa chi nhánh, bán hàng đa biến thể đến kích hoạt bảo hành theo Serial/IMEI.
- Thiết kế luồng hậu mãi khép kín: tiếp nhận yêu cầu hỗ trợ đa phân loại, xử lý phiếu sửa chữa/bảo hành, điều phối KTV tại nhà, nghiệm thu hình ảnh/video, thanh toán phí sửa chữa online, hẹn lịch trả máy và quyết toán hoa hồng KTV.
- Tối ưu hiệu năng truy vấn bằng **Multi-Layer File Cache + Meilisearch** (giảm thời gian lọc danh mục xuống `<10ms–120ms`) và tích hợp **SePay Webhook + Laravel Reverb WebSocket** xác nhận thanh toán VietQR tức thì mà không cần HTTP polling.
- Đảm bảo toàn vẹn tồn kho & chống bán âm trong môi trường đồng thời bằng **ACID Transaction + Pessimistic Locking (`lockForUpdate`)**, tự động thu hồi tồn kho đơn QR quá hạn và xây dựng hệ thống **Phân quyền động 35 quyền kèm Ủy quyền có thời hạn**.

### Bản Tiếng Anh (Cho CV Tiếng Anh / LinkedIn / GitHub)
**Warranty-Central — Omnichannel Retail ERP, Serial Warranty & Repair Management Platform** *(Full-stack Developer)*
- Architected a decoupled two-system platform combining a **Core ERP/POS & Repair Portal** (Laravel 13, React 18, TypeScript, Inertia.js) and a **Customer E-Commerce Storefront** (Laravel SSR, Sanctum REST API) covering multi-warehouse inventory, product variants, and IMEI/Serial-based electronic warranty activation.
- Engineered an end-to-end after-sales service workflow featuring categorized customer support requests, center & on-site technician dispatch, media-backed repair completion sign-off, online return scheduling, and automated technician commission settlement.
- Accelerated catalog search and filtering to `<10ms–120ms` using **Versioned Multi-Layer Caching, Laravel Scout + Meilisearch, and Live MySQL Stock Hydration**, while delivering zero-polling realtime VietQR payment confirmation via **SePay Webhooks and Laravel Reverb WebSockets**.
- Prevented overselling and race conditions using **ACID Transactions with Pessimistic Locking (`lockForUpdate`)** and scheduled unpaid-QR stock reclamation, secured by a **35-permission Granular RBAC system with time-bound dynamic delegation and cascade revocation**.
