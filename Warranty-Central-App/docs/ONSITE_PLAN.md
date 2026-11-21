# Nghiệp Vụ: Quản Lý Lịch Kỹ Thuật Viên Hỗ Trợ Tại Nhà

## Tổng Quan

Module này mở rộng luồng **Ticket** hiện tại (vốn dành cho sửa chữa tại cửa hàng) thêm khái niệm **Task hỗ trợ tại nhà (On-site Task)** — một lịch hẹn gắn vào ticket, có địa chỉ, khung giờ, kỹ thuật viên được phân công và vòng đời thanh toán riêng.

---

## Vòng Đời Quy Trình (End-to-End Flow)

```mermaid
flowchart TD
    A["📞 Khách hàng liên hệ\n(gọi / zalo / website)"] --> B["👤 CS tạo Ticket loại 'on-site'\ntrên hệ thống"]
    B --> C["🔎 Trưởng nhóm KTV\nxem xét Ticket"]
    C --> D["📋 Tạo On-site Task\nChọn KTV + Khung giờ hẹn"]
    D --> E["📱 KTV nhận thông báo\nqua hệ thống / realtime"]
    E --> F{"KTV xác nhận?"}
    F -- Từ chối --> G["🔄 Phân lại KTV khác"]
    G --> D
    F -- Xác nhận --> H["📆 Task ghi vào lịch KTV\nTicket → trạng thái 'Đang hẹn'"]
    H --> I["🚗 Đến ngày hẹn:\nKTV đến nhà khách"]
    I --> J["📝 KTV Check-in:\nGhi nhận giờ bắt đầu\nChụp ảnh thiết bị\nNote vấn đề"]
    J --> K["🔧 Thực hiện sửa chữa\nGhi nhận vật tư sử dụng"]
    K --> L["✅ KTV Check-out:\nGhi kết quả / note\nChụp ảnh sau sửa\nCập nhật trạng thái Task"]
    L --> M["💰 Tạo phiếu thanh toán\nPhí dịch vụ + Vật tư"]
    M --> N{"Khách thanh toán?"}
    N -- Tiền mặt --> O["✔️ CS xác nhận\nthu tiền mặt"]
    N -- Chuyển khoản --> P["🔗 CS gửi link\nthanh toán / QR"]
    O & P --> Q["🏁 Ticket hoàn tất\nGhi log lịch sử"]
```

---

## Bước 1 — CS Tạo Ticket Loại On-site

**Người thực hiện:** Customer Support (CS)

| Trường | Mô tả |
|--------|-------|
| Khách hàng | Chọn từ danh sách hoặc tạo mới |
| Loại ticket | `on-site` (mới, bên cạnh `warranty`, `repair`) |
| Thiết bị | Tên, serial, mô tả vấn đề |
| Địa chỉ hỗ trợ | Địa chỉ nhà khách (mặc định lấy từ Customer, có thể ghi đè) |
| Ghi chú CS | Mô tả chi tiết yêu cầu |
| Mức độ ưu tiên | `low / medium / high / urgent` |

**Trạng thái Ticket:** `pending` (mới, chờ phân công)

> [!NOTE]
> Ticket on-site vẫn dùng chung bảng `tickets` hiện tại, chỉ cần thêm cột `type = 'on-site'` và `address` vào migration.

---

## Bước 2 — Trưởng Nhóm Phân Công Task

**Người thực hiện:** Ticket Lead / Admin

Trưởng nhóm mở Ticket, bấm **"Tạo lịch hẹn"** để sinh ra một **On-site Task** gắn với Ticket đó.

| Trường | Mô tả |
|--------|-------|
| Kỹ thuật viên | Chọn 1 KTV (xem lịch trống của KTV) |
| Ngày hẹn | Date picker |
| Khung giờ | `08:00–09:00`, `09:00–10:00`... (slot 1 tiếng) |
| Ghi chú nội bộ | Hướng dẫn thêm cho KTV |

**Trạng thái Task:** `scheduled`  
**Trạng thái Ticket:** `scheduled` (đang chờ KTV ra)

> [!IMPORTANT]
> Màn hình chọn KTV phải hiển thị **lịch của KTV** (calendar view) để Lead thấy ngay KTV nào đang bận, tránh double-booking.

---

## Bước 3 — KTV Nhận Thông Báo & Xác Nhận

**Người thực hiện:** Kỹ Thuật Viên

- KTV nhận **thông báo realtime** (Laravel Reverb, đã có sẵn trong dự án) trên giao diện.
- KTV mở chi tiết Task: thấy địa chỉ, giờ hẹn, mô tả vấn đề, thông tin khách.
- Bấm **Xác nhận** hoặc **Từ chối + lý do**.

**Trạng thái Task:**
- `confirmed` → KTV chấp nhận
- `rejected` → trả về Lead để phân lại

---

## Bước 4 — Lịch KTV (Calendar View)

Mỗi KTV có trang **Lịch của tôi** (My Schedule) hiển thị:
- **Dạng tuần/ngày** các Task đã được phân công.
- Màu sắc theo trạng thái: 🟡 `scheduled`, 🟢 `confirmed`, 🔵 `in_progress`, ✅ `done`.
- Bấm vào Task trong lịch → xem chi tiết, navigate sang Ticket gốc.

---

## Bước 5 — KTV Thực Hiện Check-in & Sửa Chữa

**Người thực hiện:** Kỹ Thuật Viên (trên điện thoại / laptop)

Khi KTV đến nơi, bấm **Check-in** trên Task:
- Ghi nhận `started_at = now()`.
- Upload ảnh thiết bị (trước sửa).
- Điền note quan sát thực tế.

**Trong quá trình sửa:**
- Ghi nhận vật tư sử dụng (liên kết bảng `parts` hiện có).
- Nhắn tin nội bộ qua chatbox Ticket nếu cần hỏi CS hoặc Lead.

**Trạng thái Task:** `in_progress`  
**Trạng thái Ticket:** `repairing`

---

## Bước 6 — KTV Check-out & Hoàn Tất Task

**Người thực hiện:** Kỹ Thuật Viên

Khi sửa xong, bấm **Check-out** / **Hoàn tất**:

| Trường | Mô tả |
|--------|-------|
| Kết quả | `fixed / partially_fixed / cannot_fix / follow_up_needed` |
| Mô tả kết quả | Text mô tả chi tiết |
| Ảnh sau sửa | Upload ảnh bằng chứng |
| Giờ kết thúc | Auto = `now()` |
| Phí đề xuất | Phí dịch vụ + tổng vật tư đã dùng |

**Trạng thái Task:** `completed`  
**Trạng thái Ticket:** `completed` (tự động, chờ CS xác nhận thanh toán)

---

## Bước 7 — Thanh Toán

**Người thực hiện:** CS / Admin

CS mở Ticket, xem tab **Thanh toán**:

| Thành phần | Giá trị |
|------------|---------|
| Phí dịch vụ on-site | Nhập hoặc lấy từ đề xuất của KTV |
| Vật tư sử dụng | Liệt kê từ bước Check-out |
| **Tổng cộng** | Tự động tính |
| Phương thức | `Tiền mặt / Chuyển khoản / QR` |

Sau khi nhận thanh toán xong → bấm **Xác nhận đã thu** → Ticket chuyển sang `paid` và log lịch sử.

---

## Cấu Trúc Database Cần Thêm

### Bảng `onsite_tasks` (mới)

```sql
CREATE TABLE onsite_tasks (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ticket_id       BIGINT UNSIGNED NOT NULL,        -- FK → tickets.id
  technician_id   BIGINT UNSIGNED NOT NULL,        -- FK → users.id
  scheduled_date  DATE NOT NULL,
  time_slot_start TIME NOT NULL,                   -- VD: 09:00
  time_slot_end   TIME NOT NULL,                   -- VD: 10:00
  status          ENUM('scheduled','confirmed','in_progress','completed','rejected','cancelled')
                  DEFAULT 'scheduled',
  note_internal   TEXT NULL,                       -- Ghi chú của Lead
  confirmed_at    TIMESTAMP NULL,
  started_at      TIMESTAMP NULL,                  -- Check-in
  ended_at        TIMESTAMP NULL,                  -- Check-out
  result          ENUM('fixed','partially_fixed','cannot_fix','follow_up_needed') NULL,
  note_result     TEXT NULL,
  images_before   JSON NULL,
  images_after    JSON NULL,
  created_by      BIGINT UNSIGNED NULL,
  created_at      TIMESTAMP,
  updated_at      TIMESTAMP
);
```

### Cột thêm vào bảng `tickets`

```sql
ALTER TABLE tickets
  MODIFY COLUMN type ENUM('warranty','repair','on-site') DEFAULT 'repair',
  ADD COLUMN priority ENUM('low','medium','high','urgent') DEFAULT 'medium' AFTER type,
  ADD COLUMN onsite_address TEXT NULL AFTER priority;
```

### Cột thêm vào bảng `tickets` (thanh toán)
```sql
ALTER TABLE tickets
  ADD COLUMN payment_method ENUM('cash','transfer','qr') NULL,
  ADD COLUMN payment_status ENUM('unpaid','paid') DEFAULT 'unpaid',
  ADD COLUMN paid_at TIMESTAMP NULL;
```

---

## Danh Sách Màn Hình Cần Xây Dựng

| Màn hình | Người dùng | Mô tả |
|----------|-----------|-------|
| `Tickets/Create` (cập nhật) | CS | Thêm loại `on-site`, địa chỉ, priority |
| `OnsiteTasks/Create` | Lead | Form tạo lịch hẹn, chọn KTV + khung giờ |
| `OnsiteTasks/Calendar` | Lead | Lịch tổng của tất cả KTV (view tuần) |
| `MySchedule/Index` | KTV | Lịch cá nhân dạng tuần/ngày |
| `MySchedule/Show` | KTV | Chi tiết task, check-in, check-out |
| `Tickets/Show` (cập nhật) | CS/Lead | Tab "Lịch hẹn" + Tab "Thanh toán" |
| `Payment/Show` | CS | Xác nhận thanh toán, in phiếu |

---

## Thứ Tự Triển Khai Đề Xuất

```mermaid
flowchart LR
    P1["Phase 1\n---\nMigration DB\n+ Model OnsiteTask\n+ Mở rộng Ticket type"] --> P2
    P2["Phase 2\n---\nTạo lịch hẹn\n(Lead tạo Task)\nKTV xác nhận"] --> P3
    P3["Phase 3\n---\nCalendar View\n(My Schedule\n+ Tổng KTV)"] --> P4
    P4["Phase 4\n---\nCheck-in / Check-out\n+ Vật tư on-site"] --> P5
    P5["Phase 5\n---\nThanh toán\n+ In phiếu"]
```

> [!TIP]
> Hệ thống thông báo realtime (Laravel Reverb) **đã có sẵn** trong dự án — tái dụng channel `ticket.{id}` để push thông báo phân công Task cho KTV, không cần xây thêm hạ tầng.

> [!NOTE]
> Có thể tái dụng bảng `ticket_logs` hiện có để ghi log mọi thay đổi trạng thái của On-site Task (check-in, check-out, confirmed...).
