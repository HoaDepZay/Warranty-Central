# Hiểu trọn vẹn Redis trên Dự án Warranty-Central (Phiên bản Bình dân — Đọc là hiểu 100%, Đi phỏng vấn tự tin trả lời)

> **Cách đọc file này:** Mỗi phần đều được giải thích bằng **ví dụ cửa hàng ngoài đời thực trước**, sau đó chỉ ra **trong dự án của bạn nó nằm ở đâu**, và cuối cùng là **"Đi phỏng vấn thì người ta gọi nó bằng thuật ngữ gì"**. Bạn không cần học thuộc lòng từ khó — chỉ cần nhớ câu chuyện là tự khắc trả lời được mọi câu hỏi xoáy.

---

## Phần 1: Redis thực chất là cái gì? Tại sao không dùng luôn MySQL và File cho nhàn?

### 1.1. Câu chuyện ngoài đời: Mặt bàn thu ngân vs Tầng hầm kho hồ sơ
Hãy tưởng tượng hệ thống web của bạn giống như một quầy giao dịch:
- **MySQL và File trên ổ cứng** giống như **tủ hồ sơ dưới tầng hầm**:
  - *Điểm mạnh:* Chứa được cực kỳ nhiều giấy tờ, khóa tủ chắc chắn, mất điện giấy tờ vẫn nằm nguyên trong tủ.
  - *Điểm yếu:* Mỗi lần khách bước vào hỏi *"Cho xem danh sách Laptop Asus"*, hoặc bấm *"Xem giỏ hàng"*, anh nhân viên (PHP) lại phải **chạy cầu thang xuống hầm, mở khóa tủ, lục tìm rồi chạy ngược lên**. Có 1–2 khách thì thấy vẫn nhanh, nhưng 100 khách hỏi cùng một lúc là nhân viên kẹt cứng ở cầu thang, khách đứng chờ quay vòng vòng.
- **Redis** đơn giản là **một cuốn sổ nháp đặt ngay trên mặt bàn thu ngân** (nằm trực tiếp trên thanh **RAM** của máy chủ):
  - Ai vừa hỏi danh sách Laptop Asus xong, nhân viên tiện tay chép luôn tờ kết quả để ngay trên mặt bàn, hẹn giờ *"2 phút nữa vứt tờ này đi"*.
  - Khách thứ 2, thứ 3... bước vào hỏi đúng câu đó: nhân viên **chỉ liếc mắt xuống mặt bàn bốc đưa luôn** (mất `~6 mili-giây`, không phải chạy xuống hầm MySQL nữa!).
  - Vì mặt bàn nhỏ hơn tầng hầm (RAM ít hơn ổ cứng), ta chỉ để trên bàn những thứ khách cần đọc/ghi liên tục mỗi giây: **bản nháp lọc sản phẩm, trạng thái đăng nhập, giỏ hàng, và rổ phiếu chờ gửi Email**.

### 1.2. Đi phỏng vấn người ta gọi đây là gì?
- *"Tầng hầm lưu trữ chính xác tuyệt đối"* → gọi là **Source of Truth (Database - MySQL)** chạy trên ổ cứng (**Disk I/O**).
- *"Mặt bàn lấy dữ liệu tức thì"* → gọi là **In-Memory Key-Value Store (Redis)** chạy trên **RAM**.
- *"Hẹn 2 phút nữa tự vứt tờ nháp"* → gọi là **TTL (Time-To-Live)**.

---

## Phần 2: Tại sao trong `.env` lại phải chia ra `DB 0, 1, 2, 3`?

### 2.1. Câu chuyện ngoài đời: Chia 4 ngăn kéo để không dọn rác nhầm
Mặc định khi bật Redis lên, nó cho bạn sẵn **1 cái tủ có 16 ngăn kéo** (đánh số từ `0` đến `15`).

Dự án `Warranty-Central` của bạn đặc biệt ở chỗ có **2 trang web độc lập cùng dùng chung cái tủ đó**:
1. Bên quản trị **`Warranty-Central-App`** (cổng `8000`)
2. Bên khách mua hàng **`Website`** (cổng `8010`)

Và ở mỗi bên lại có **2 loại giấy tờ tính chất trái ngược hẳn nhau**:
- **Loại 1 — Giấy nháp tạm (Cache):** Danh sách sản phẩm, thống kê Dashboard. Mất cũng chẳng sao, cùng lắm chạy xuống hầm MySQL lấy lại mất 1 giây.
- **Loại 2 — Giấy tờ sống còn (Session & Queue):** Ai đang đăng nhập, trong giỏ hàng khách đang bỏ những món gì, email xác nhận đơn hàng nào đang chờ gửi. **Thứ này mà lỡ tay vứt đi là khách đang mua hàng bị văng khỏi tài khoản, giỏ hàng trống trơn, mail không gửi được!**

**Chuyện gì xảy ra nếu gom hết tất cả vào chung Ngăn kéo số `0`?**
Khi bạn sửa giao diện bên `Website` và gõ lệnh dọn giấy nháp (`php artisan cache:clear`), lệnh này không nhặt từng tờ đâu — nó **cầm nguyên cái ngăn kéo dốc ngược vào thùng rác** (lệnh của Redis tên là `FLUSHDB`). Nếu để chung 1 ngăn, bạn xóa nháp bên Website xong là **toàn bộ Admin đang làm việc bên ERP bị đá văng đăng nhập và khách mất sạch giỏ hàng!**

Vì vậy, chúng ta chia rạch ròi thành **4 ngăn kéo riêng biệt**:

```mermaid
flowchart LR
    subgraph ERP["1. Bên Quản trị ERP (:8000)"]
        E1["Đăng nhập Admin & Rổ chờ gửi Mail"] -->|"REDIS_DB = 0"| N0[("Ngăn số 0")]
        E2["Giấy nháp sản phẩm, danh mục, Dashboard"] -->|"REDIS_CACHE_DB = 1"| N1[("Ngăn số 1")]
    end

    subgraph WEB["2. Bên Website Bán hàng (:8010)"]
        W1["Đăng nhập Khách & Giỏ hàng 30 ngày"] -->|"REDIS_DB = 2"| N2[("Ngăn số 2")]
        W2["Giấy nháp giao diện lọc sản phẩm"] -->|"REDIS_CACHE_DB = 3"| N3[("Ngăn số 3")]
    end
```

Bây giờ bạn có dọn sạch Ngăn nháp số `1` hay Ngăn nháp số `3` bao nhiêu lần thì Ngăn `0` và Ngăn `2` chứa đăng nhập, giỏ hàng và mail vẫn bình an vô sự!

---

## Phần 3: Các bước tự tay Setup Redis từ A–Z (Hiểu từng dòng mình gõ)

Nếu ngày mai sang một máy tính mới tinh hoặc lên VPS mới, bạn chỉ cần làm đúng **4 bước** sau:

### Bước 1: Bật phần mềm Redis Server lên
Redis là một phần mềm chạy ngầm giống như MySQL (MySQL lắng nghe ở cổng `3306`, còn Redis mặc định lắng nghe ở cổng **`6379`**).
- **Trên Windows (Laragon có sẵn):**
  ```powershell
  cd C:\laragon\bin\redis\redis-x64-5.0.14.1
  .\redis-server.exe .\redis.windows.conf
  ```
- **Trên Server Linux Ubuntu (khi đem đi bán thương mại):**
  ```bash
  sudo apt update && sudo apt install -y redis-server
  sudo systemctl enable --now redis-server
  ```
- **Cách thử xem nó sống chưa:** Gõ `redis-cli ping` → Nếu nó đáp lại chữ **`PONG`** là Redis đã thức dậy sẵn sàng.

### Bước 2: Cài "Người phiên dịch" cho PHP (`predis` vs `phpredis`)
Code PHP (Laravel) và phần mềm Redis nói hai ngôn ngữ khác nhau, nên cần **1 người phiên dịch** đứng giữa. Trong thế giới Laravel có 2 người phiên dịch để bạn chọn:

1. **`predis/predis` (Mình đang dùng ở máy Local của bạn):**
   - *Nó là gì:* Một gói code viết bằng PHP, cài bằng lệnh `composer require predis/predis`.
   - *Tại sao chọn ở Local:* Cài vào thư mục code là chạy luôn trên mọi máy Windows/Mac, không phải đụng chạm vào file cài đặt hệ thống `php.ini`.
2. **`phpredis` (Sẽ bật khi đưa lên Server Linux thật):**
   - *Nó là gì:* Một tiện ích viết bằng ngôn ngữ C gắn thẳng vào nhân của PHP (`sudo apt install php8.3-redis`).
   - *Tại sao lên Server thật lại đổi sang cái này:* Vì viết bằng C gắn cứng vào PHP nên nó dịch nhanh hơn `predis` khoảng 20–30% khi có hàng nghìn khách truy cập cùng lúc.
   - *Cái hay của Laravel:* Khi lên Server thật, bạn **không phải sửa bất kỳ dòng code nào của dự án**, chỉ cần đổi đúng 1 dòng trong `.env` từ `REDIS_CLIENT=predis` thành `REDIS_CLIENT=phpredis` là xong!

### Bước 3: Khai báo vào file `.env` của 2 dự án
Bạn mở file `.env` của từng bên để bảo Laravel: *"Từ giờ đừng ghi Session, Cache, Queue vào File hay MySQL nữa, hãy cất vào đúng các ngăn kéo Redis cho tôi"*:

- **Trong `Warranty-Central-App/.env`:**
  ```env
  SESSION_DRIVER=redis          # Phiên đăng nhập Admin cất lên Redis
  QUEUE_CONNECTION=redis        # Hàng đợi gửi mail cất lên Redis
  CACHE_STORE=redis             # Bộ nhớ đệm cất lên Redis
  CACHE_PREFIX=wc_erp_cache_    # Dán nhãn nhận diện riêng của ERP

  REDIS_CLIENT=predis           # Dùng phiên dịch viên predis
  REDIS_HOST=127.0.0.1          # Địa chỉ máy chạy Redis
  REDIS_PASSWORD=null           # Local chưa đặt mật khẩu (lên VPS phải đặt!)
  REDIS_PORT=6379               # Cổng mặc định của Redis
  REDIS_DB=0                    # Ngăn số 0: dành cho Session & Queue
  REDIS_CACHE_DB=1              # Ngăn số 1: dành riêng cho Cache
  ```

- **Trong `Website/.env`:**
  ```env
  SESSION_DRIVER=redis          # Đăng nhập khách & Giỏ hàng cất lên Redis
  CACHE_STORE=redis             # Nháp danh sách sản phẩm cất lên Redis
  CACHE_PREFIX=wc_web_cache_    # Dán nhãn nhận diện riêng của Website
  QUEUE_CONNECTION=redis

  REDIS_CLIENT=predis
  REDIS_HOST=127.0.0.1
  REDIS_PASSWORD=null
  REDIS_PORT=6379
  REDIS_DB=2                    # Ngăn số 2: Session & Giỏ hàng của khách
  REDIS_CACHE_DB=3              # Ngăn số 3: Cache của Website
  ```

### Bước 4: Xóa cấu hình cũ & Vỗ vai anh nhân viên gửi mail
Mỗi lần sửa file `.env` xong, luôn gõ 2 lệnh này:
```powershell
php artisan config:clear
php artisan queue:restart
```
- **Tại sao phải `queue:restart`?**
  Anh nhân viên gửi mail ngầm (`php artisan queue:work`) là người chạy liên tục không nghỉ từ lúc bạn bật server. Nếu bạn sửa `.env` mà không gõ `queue:restart` để "vỗ vai" báo anh ấy đọc lại nội quy mới, anh ấy vẫn cứ đứng canh ở cái bàn MySQL cũ chứ không biết thư mới đã chuyển sang rổ Redis!

---

## Phần 4: Redis đang làm việc ở 4 chỗ nào trong code dự án của bạn?

Khi người khác hỏi *"Dự án em dùng Redis cụ thể vào việc gì?"*, bạn chỉ cần kể rành mạch 4 chỗ này:

### Chỗ 1: Tái sử dụng kết quả lọc sản phẩm + Mẹo đổi biển "Đợt 1 → Đợt 2"
- **Cách chạy:** Khi khách A vào trang `/products` lọc *"Laptop Asus dưới 20 triệu"*, hệ thống tìm qua Meilisearch + MySQL mất khoảng `120ms`, rồi tiện tay cất bản nháp kết quả vào Redis (**Ngăn `1`** ở API và **Ngăn `3`** ở Website). Vài giây sau khách B cũng bấm lọc y hệt → Website bốc ngay từ Ngăn `3` trả về chỉ mất **`6.5ms`**!
- **Vấn đề hóc búa:** Đang lưu 1.000 tờ nháp của 1.000 kiểu lọc khác nhau trên bàn, tự nhiên Admin vào sửa giá 1 con Laptop. Làm sao bỏ hết 1.000 tờ nháp giá cũ kia đi?
  - *Cách ngây thơ (Lệnh `KEYS *` — đi phỏng vấn rất hay bị gài câu này):* Bảo Redis lục tung từng tờ giấy trong cả cái tủ lên xem tờ nào là nháp sản phẩm để xé. Vì **Redis chỉ có đúng 1 anh nhân viên làm việc** (xử lý tuần tự từng lệnh một cực nhanh — gọi là *Single-threaded*), nếu bắt anh ta ngồi lục 100.000 tờ giấy thì **toàn bộ khách hàng khác bị đứng hình chờ**!
  - *Cách thông minh dự án của bạn đang dùng (`sf_catalog_version` trong `Part.php`):* Mỗi tờ nháp khi viết ra đều ghi kèm số đợt ở đầu tên, ví dụ: `sf_products_v1_...` (Đợt 1). Khi Admin bấm Lưu sửa giá sản phẩm, code trong `Part.php` chỉ làm đúng 1 việc tốn `0.1ms`: **đổi con số `sf_catalog_version` từ `1` thành `2`**.
    - Ngay lập tức, mọi khách vào sau sẽ tự tìm giấy **`v2`** (chưa có nên lấy giá mới tinh từ kho lên viết tờ `v2`).
    - Còn đống giấy `v1` cũ kỹ không ai thèm đọc nữa, cứ hết **120 giây** là Redis tự động gom vứt đi! *(Kỹ thuật này đi phỏng vấn gọi là **Cache Versioning**).*

### Chỗ 2: Mở màn hình bán hàng POS cực nhanh mà không bao giờ bán lố tồn kho
- **Trong `AdminLookupCache.php` và `RetailOrderController.php`:**
  - Danh sách 34 Thương hiệu, Danh mục, Kho bãi, Đơn vị tính, Nhân viên... rất ít khi thay đổi. Thay vì lần nào mở trang cũng bắt MySQL tra lại 5 bảng đó, hệ thống cất lên Redis `15 phút`. Hễ Admin thêm/sửa thương hiệu hay sản phẩm, `AppServiceProvider.php` tự động xóa ngay tờ nháp cũ đi để cập nhật mới.
  - **Khôn khéo nhất là ở màn hình POS (`/retail/create`):** Tên sản phẩm, hình ảnh, giá niêm yết, danh sách biến thể thì lấy từ bản nháp Redis lên cho lẹ; **NHƯNG riêng con số "Còn bao nhiêu cái trong kho"** thì luôn hỏi trực tiếp MySQL ngay lúc đó (gọi là **Live Stock Hydration**). Nhờ vậy mở POS vẫn nhanh vèo vèo mà thu ngân không bao giờ thấy tồn kho ảo!

### Chỗ 3: Giữ đăng nhập 30 ngày, giữ Giỏ hàng và Rổ chờ gửi Email (`DB::afterCommit`)
- Khách thêm hàng vào giỏ hoặc đăng nhập trên Website → lưu vào **Ngăn `2`** trên RAM, chuyển trang mượt và giữ suốt 30 ngày.
- Khi khách bấm **"Đặt hàng"**: nếu bắt khách đứng nhìn màn hình quay quay 3–4 giây chờ hệ thống kết nối sang Gmail gửi thư xác nhận xong mới báo "Đặt hàng thành công" thì trải nghiệm rất tệ. Thay vào đó, đơn hàng tạo xong là quăng tờ phiếu yêu cầu gửi mail vào **Rổ chờ trên Redis (Ngăn `0`)** rồi báo thành công cho khách ngay lập tức; anh nhân viên chạy ngầm (`queue:work`) sẽ tự nhặt phiếu trong rổ đi gửi mail.
- **Một chi tiết cực tinh tế trong `StorefrontOrderService.php` (`DB::afterCommit`):**
  - Vì Redis nằm trên RAM quá nhanh, nếu vừa mới nháp đơn hàng trong MySQL (chưa kịp bấm chốt lưu — `COMMIT`) mà bạn đã ném phiếu sang rổ Redis, anh nhân viên gửi mail nhanh tay bốc phiếu chạy xuống hầm MySQL tìm đơn hàng đó sẽ bị báo **"Ơ, làm gì thấy đơn hàng này đâu!"** (vì MySQL chưa chốt sổ xong!).
  - Nên trong code ta dùng `DB::afterCommit(...)`: dặn Laravel là **"Đợi MySQL chốt sổ lưu đơn hàng xong xuôi 100% rồi mới được bỏ phiếu gửi mail vào rổ Redis"**. *(Đi phỏng vấn kể chi tiết này ra là ghi điểm tuyệt đối!).*

### Chỗ 4: Lưu nháp số liệu thống kê trang Dashboard Admin (`DashboardController.php`)
- Trang tổng quan Dashboard phải cộng sổ doanh thu 6 tháng, đếm số ca trễ hạn, xếp hạng kỹ thuật viên... rất nặng.
- Hệ thống lưu nháp bảng số liệu chung lên Redis trong **`60 giây`**. Trong 1 phút đó dù 20 nhân viên có liên tục mở Dashboard thì MySQL cũng chỉ phải cộng sổ đúng 1 lần duy nhất.

---

## Phần 5: 4 "Tai nạn" thực tế khi đưa lên Server thương mại & Cách phòng tránh

1. **Tai nạn 1 — "Vỡ đập" khi tờ nháp vừa hết hạn (Thuật ngữ: *Cache Stampede*):**
   - *Chuyện gì xảy ra:* Đúng giây tờ nháp trang chủ vừa hết hạn 2 phút bị vứt đi, trùng hợp có 500 khách cùng bấm vào trang chủ một lúc. Cả 500 người đều thấy bàn trống không có nháp, thế là cả 500 yêu cầu cùng ùa thẳng xuống hầm MySQL làm sập hầm!
   - *Cách xử lý:* Cử **1 người đại diện** khóa cửa chạy xuống hầm lấy dữ liệu lên chép lại tờ nháp mới (`Cache::lock`), những người còn lại đứng chờ 0.1 giây trên bàn để đọc chung tờ mới đó.
2. **Tai nạn 2 — Mặt bàn chật quá, tự động vứt nhầm giấy quan trọng (Thuật ngữ: *Eviction Policy & Persistence*):**
   - *Chuyện gì xảy ra:* RAM trên VPS có hạn (ví dụ cấp cho Redis 512MB) hoặc VPS bị cúp điện khởi động lại. Nếu không dặn trước, khi bàn đầy Redis có thể vứt nhầm tờ Giỏ hàng/Đăng nhập của khách, hoặc mất điện một cái là bay sạch dữ liệu trên RAM.
   - *Cách xử lý khi cài VPS thật:* Bật tính năng **"Vừa viết trên bàn vừa chép dự phòng xuống cuốn sổ dưới ngăn bàn"** (`appendonly yes` trong file cấu hình Redis) để lỡ VPS tắt nguồn bật lại thì đăng nhập, giỏ hàng và mail chờ gửi vẫn còn nguyên; đồng thời cấu hình chỉ cho phép tự dọn những tờ giấy có hẹn giờ hết hạn (`volatile-lru`).
3. **Tai nạn 3 — Mở toang cửa cổng `6379` ra ngoài Internet:**
   - *Chuyện gì xảy ra:* Hacker trên mạng luôn có tool tự động đi rà cổng `6379` khắp thế giới. Nếu mở cổng này ra ngoài mà không đặt mật khẩu, chỉ vài phút là bị xóa sạch dữ liệu.
   - *Cách xử lý:* Khóa chặt chỉ cho người trong cùng máy chủ nói chuyện với Redis (`bind 127.0.0.1`) và đặt mật khẩu dài vào `REDIS_PASSWORD`.
4. **Tai nạn 4 — Không bao giờ trừ tồn kho trên giấy nháp:**
   - Nhớ quy tắc bất di bất dịch: **Redis trong dự án này chỉ giúp đọc nhanh và xếp hàng gửi mail, còn lúc Trừ tiền / Trừ tồn kho / Gán Serial bảo hành thì luôn luôn khóa sổ trực tiếp dưới MySQL (`DB::transaction` + `lockForUpdate`)**.

---

## Phần 6: Bảng "Từ điển Phiên dịch" & Luyện trả lời Phỏng vấn

### 6.1. Nhìn bảng này là hiểu hết các từ chuyên ngành
| Từ chuyên ngành hay gặp | Nghĩa đời thường dễ nhớ |
| :--- | :--- |
| **In-Memory Store** | Lưu trực tiếp trên thanh RAM (mặt bàn) thay vì ổ cứng (tầng hầm). |
| **Cache Hit / Cache Miss** | **Hit:** Có sẵn tờ nháp trên bàn, bốc trả luôn (`~6ms`). **Miss:** Bàn chưa có, phải xuống hầm lấy rồi tiện tay chép lại lên bàn. |
| **TTL (Time-To-Live)** | Thời gian hẹn giờ tự hủy của tờ giấy nháp (ví dụ `60s`, `120s`, `900s`). |
| **Cache Invalidation** | Làm sao bỏ tờ nháp cũ đi khi dữ liệu gốc dưới hầm vừa thay đổi (khó nhất khi làm Cache). |
| **Cache Versioning** | Mẹo đổi biển từ "Đợt 1" sang "Đợt 2" (`v1` → `v2`) thay vì ngồi lục xé từng tờ giấy cũ. |
| **Single-threaded** | Redis chỉ dùng 1 nhân viên chính làm từng việc cực nhanh trên RAM, nên cấm giao việc lục lọi lâu (`KEYS *`) làm kẹt hàng. |
| **FLUSHDB** | Lệnh dốc ngược nguyên 1 ngăn kéo đổ vào thùng rác (chính là lệnh chạy ngầm khi gõ `php artisan cache:clear`). |
| **AOF (`appendonly`)** | Chế độ vừa ghi trên RAM vừa chép dự phòng xuống ổ cứng để lỡ mất điện khởi động lại không mất Session/Queue. |

### 6.2. Mẫu trả lời phỏng vấn tự nhiên (Theo đúng lời của bạn)

**1. Hỏi: *"Em kể sơ qua cách em dùng Redis trong dự án Warranty-Central xem?"***
> **Trả lời:** *"Dạ trong dự án này em có 2 web chạy song song là trang ERP quản trị và trang Website bán hàng, cùng kết nối vào 1 Redis server. Để tránh trường hợp một bên chạy `cache:clear` làm bay luôn phiên đăng nhập hay giỏ hàng của bên kia, em chia Redis ra làm 4 database riêng (`0, 1` cho Session/Queue và Cache của ERP; `2, 3` cho Session/Giỏ hàng và Cache của Website). Nhờ đưa Cache danh mục, Session và Queue gửi mail lên RAM của Redis, các truy vấn lọc sản phẩm lặp lại giảm từ gần 2 giây xuống chỉ còn khoảng 6–40 mili-giây, đồng thời khách bấm đặt hàng không phải đứng chờ gửi xong email SMTP."*

**2. Hỏi: *"Thế lúc Admin sửa giá sản phẩm hoặc vừa bán hết hàng thì khách có bị nhìn thấy dữ liệu cũ trên Redis không?"***
> **Trả lời:** *"Dạ em chia làm 2 mức xử lý ạ. Với danh sách sản phẩm ngoài web bán hàng, em không dùng lệnh `KEYS *` để quét xóa cache cũ vì Redis chạy đơn luồng, quét nhiều key sẽ làm nghẽn toàn bộ request khác. Thay vào đó em gắn số phiên bản `v1, v2...` vào tên cache key. Khi Admin sửa sản phẩm, Model event tự động cộng biến version trên Redis lên 1 đơn vị là toàn bộ khách mới đọc sang bản mới ngay, còn bản cũ tự hết hạn sau 120 giây. Riêng với số lượng tồn kho lúc thu ngân bán trên POS hoặc lúc khách bấm thanh toán, em không bao giờ trừ kho dựa trên cache mà luôn đọc và khóa dòng trực tiếp trong MySQL Transaction để chống bán âm kho tuyệt đối."*

**3. Hỏi: *"Có lỗi thực tế nào dễ gặp khi kết hợp MySQL Transaction với Redis Queue không?"***
> **Trả lời:** *"Dạ có lỗi đẩy job gửi mail vào Redis sớm hơn lúc MySQL kịp commit đơn hàng ạ. Vì Redis nằm trên RAM quá nhanh nên Queue Worker có thể bốc job ra tìm đơn hàng trong khi MySQL chưa chốt xong transaction, gây lỗi không tìm thấy đơn. Trong code tạo đơn em xử lý bằng `DB::afterCommit()`, đảm bảo MySQL lưu đơn thành công 100% rồi mới đẩy job sang Redis Queue."*

---

## Phần 7: 5 Lệnh Mở Tủ Kiểm tra Redis Trực tiếp trên Máy của Bạn

Khi muốn tận mắt nhìn thấy các tờ giấy đang nằm trong 4 ngăn kéo trên máy mình, bạn mở PowerShell chạy `C:\laragon\bin\redis\redis-x64-5.0.14.1\redis-cli.exe`:

1. **`redis-cli ping`** → Hỏi thăm xem Redis đang thức hay ngủ (trả về `PONG` là đang chạy tốt).
2. **`redis-cli info keyspace`** → Nhìn tổng thể 4 ngăn kéo `db0, db1, db2, db3` hiện mỗi ngăn đang cất bao nhiêu tờ giấy (`keys=...`).
3. **`redis-cli -n 1 keys "*"`** *(Chỉ gõ ở máy Local khi ít dữ liệu)* → Mở ngăn số `1` (Cache của ERP) xem danh sách tên các tờ nháp đang lưu. *(Lên server thật nhiều dữ liệu thì thay bằng `redis-cli -n 1 --scan` để đọc từ từ không làm khựng server).*
4. **`redis-cli -n 1 ttl "tên_key"`** → Xem tờ giấy đó còn bao nhiêu giây nữa thì tự hủy.
5. **`redis-cli monitor`** → Ngồi xem trực tiếp từng dòng lệnh chạy qua lại trên mặt bàn Redis ngay khoảnh khắc bạn click chuột trên trang web (bấm `Ctrl + C` để thoát xem).
