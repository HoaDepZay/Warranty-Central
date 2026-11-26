# Kế Hoạch Triển Khai Hệ Thống Thông Báo Thời Gian Thực (Realtime Notification & Email Alert System)
**Dự án:** Warranty-Central  
**Tác giả:** Đặng Hòa & AI Assistant  
**Ngày lập:** 26/11/2026  
**Nhánh Git:** `ubutu`  

---

## 1. Tổng Quan Mục Tiêu & Kiến Trúc Nghiệp Vụ

Hệ thống thông báo thời gian thực được thiết kế nhằm đáp ứng tương tác tức thì giữa các bộ phận (Trưởng ticket, Kỹ thuật viên, Quản lý) trong quy trình bảo hành & sửa chữa, đảm bảo:
* **Thời gian thực (Realtime):** Nhận thông báo qua WebSocket (Laravel Reverb) ngay tức thì trên giao diện Web & Mobile mà không cần tải lại trang.
* **Theo dõi trạng thái đọc:** Icon chuông trên Header hiển thị số lượng thông báo chưa xem (badge đỏ).
* **Phân loại thông báo quan trọng (Important Notification):** Phân chia cấp độ ưu tiên; người dùng có thể cấu hình loại thông báo nào là quan trọng để nhận trực tiếp qua Email.
* **Tương tác linh hoạt trong Chat:** Hỗ trợ tính năng nhắc tên (`@mention`) và tính năng tắt thông báo riêng cho từng ticket (`Mute Ticket`).

```mermaid
flowchart TD
    subgraph Trigger["Sự Kiện Nghiệp Vụ (Triggers)"]
        T1["Gán nhân sự vào Ticket"]
        T2["KTV đăng ký lịch On-site"]
        T3["Tin nhắn Chat mới"]
        T4["Nhắc tên (@mention) trong Chat"]
    end

    subgraph Service["Notification Service"]
        NS["NotificationService"]
        CheckMute{"Kiểm tra Mute Ticket?"}
        CheckPref{"Kiểm tra User Settings"}
    end

    subgraph Storage["Lưu Trữ"]
        DB[("Bảng notifications")]
    end

    subgraph Dispatch["Kênh Phát Thông Báo"]
        WS["Laravel Reverb (WebSocket)"]
        QUEUE["Database Queue Worker"]
        MAIL["SMTP Email Alert"]
    end

    subgraph Client["Giao Diện Người Dùng"]
        BELL["Icon Chuông (Header) + Badge Đỏ"]
        TOAST["Toast Popup (react-hot-toast)"]
        INBOX["Hộp Thư Người Dùng"]
    end

    T1 & T2 & T4 --> NS
    T3 --> CheckMute
    CheckMute -- "Chưa Mute" --> NS
    CheckMute -- "Đã Mute" --> SKIP["Bỏ qua thông báo tin nhắn thường"]

    NS --> DB
    NS --> WS
    WS --> BELL
    WS --> TOAST

    NS --> CheckPref
    CheckPref -- "Quan Trọng & Bật Mail" --> QUEUE
    QUEUE --> MAIL
    MAIL --> INBOX
```

---

## 2. Bảng Phân Loại Thông Báo & Quy Tắc Xử Lý

| Mã loại (`type`) | Tên sự kiện | Điều kiện kích hoạt | Người nhận | Mức độ mặc định | Hành động khi Click |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `ticket_assigned` | Phân công đơn | Nhân viên được thêm vào ticket (khi tạo hoặc thêm sau) | Nhân viên được gán | ⭐ **Quan trọng** | Chuyển đến chi tiết đơn (`/tickets/{id}`) |
| `onsite_task_registered` | Đăng ký ca On-site | KTV đăng ký nhận lịch hỗ trợ tại nhà | Trưởng ticket (`lead`) hoặc Admin | ⭐ **Quan trọng** | Mở ticket, chọn tab *Lịch hẹn tại nhà* |
| `ticket_mention` | Nhắc tên trong Chat | Tin nhắn có cú pháp `@Tên_thành_viên` | Thành viên được nhắc tên | ⭐ **Quan trọng** | Mở ticket, cuộn đến tin nhắn chat |
| `ticket_message` | Tin nhắn mới | Có tin nhắn nội bộ mới trong ticket | Tất cả thành viên trong đơn (trừ người gửi) | ⚪ **Thông thường** | Mở khung chat (Bỏ qua nếu user bật *Mute*) |
| `onsite_task_confirmed` *(Bổ sung)* | Chốt ca On-site | Trưởng ticket xác nhận lịch cho KTV | KTV được duyệt ca | ⭐ **Quan trọng** | Mở trang *Lịch của tôi* (`/schedule`) |
| `ticket_status_changed` *(Bổ sung)* | Đổi trạng thái đơn | Đơn chuyển sang *Hoàn thành*, *Chờ linh kiện*... | Các thành viên phụ trách | ⚪ **Thông thường** | Mở chi tiết đơn kiểm tra tiến độ |

---

## 3. Thiết Kế Cơ Sở Dữ Liệu (Database Schema)

### 3.1. Bảng `notifications` (Lưu trữ thông báo người dùng)
```sql
CREATE TABLE `notifications` (
    `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `user_id` BIGINT UNSIGNED NOT NULL COMMENT 'ID người nhận thông báo',
    `type` VARCHAR(50) NOT NULL COMMENT 'ticket_assigned, onsite_task_registered, ticket_mention...',
    `title` VARCHAR(255) NOT NULL COMMENT 'Tiêu đề ngắn gọn',
    `message` TEXT NOT NULL COMMENT 'Nội dung chi tiết thông báo',
    `link` VARCHAR(255) NULL COMMENT 'URL chuyển hướng khi nhấp chuột',
    `is_important` BOOLEAN NOT NULL DEFAULT FALSE COMMENT 'Đánh dấu thông báo quan trọng',
    `is_read` BOOLEAN NOT NULL DEFAULT FALSE COMMENT 'Trạng thái đã xem/check',
    `read_at` TIMESTAMP NULL COMMENT 'Thời điểm người dùng nhấp xem',
    `data` JSON NULL COMMENT 'Dữ liệu ngữ cảnh: ticket_id, actor_id, task_id...',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    INDEX `idx_user_read_created` (`user_id`, `is_read`, `created_at`)
);
```

### 3.2. Bảng `user_notification_settings` (Cấu hình người dùng)
Quản lý tùy chọn nhận thông báo cá nhân trong trang Cài đặt:
```sql
CREATE TABLE `user_notification_settings` (
    `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `user_id` BIGINT UNSIGNED NOT NULL,
    `notification_type` VARCHAR(50) NOT NULL COMMENT 'Mã loại thông báo',
    `is_important` BOOLEAN NOT NULL DEFAULT FALSE COMMENT 'User cấu hình loại này là Quan Trọng',
    `email_enabled` BOOLEAN NOT NULL DEFAULT FALSE COMMENT 'Bật gửi email cho loại này',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    UNIQUE KEY `uk_user_notification_type` (`user_id`, `notification_type`)
);
```

### 3.3. Cập nhật Bảng `ticket_user` (Tính năng Mute Ticket)
Bổ sung cột vào pivot table `ticket_user` thông qua migration:
```php
Schema::table('ticket_user', function (Blueprint $table) {
    $table->boolean('is_muted')->default(false)->after('role')
          ->comment('Tắt thông báo tin nhắn thường của ticket này');
});
```

---

## 4. Cơ Chế Realtime WebSocket & Hàng Đợi Email

### 4.1. Kênh WebSocket (Laravel Reverb)
* **Private Channel:** `user.{userId}`
* **Event Class:** `App\Events\NotificationSent`
  ```php
  class NotificationSent implements ShouldBroadcastNow
  {
      use Dispatchable, InteractsWithSockets, SerializesModels;

      public function __construct(
          public Notification $notification,
          public int $unreadCount
      ) {}

      public function broadcastOn(): array
      {
          return [new PrivateChannel('user.' . $this->notification->user_id)];
      }

      public function broadcastAs(): string
      {
          return 'notification.sent';
      }
  }
  ```

### 4.2. Xử Lý Gửi Email Ngầm (Queue Worker)
> [!IMPORTANT]
> Để tránh làm nghẽn tiến trình của người dùng khi gửi tin nhắn hoặc nhận đơn, việc gửi Email bắt buộc phải chạy qua Queue (`QUEUE_CONNECTION=database`), thực thi bởi worker chạy nền có sẵn trong Docker stack.

* **Job:** `App\Jobs\SendNotificationEmailJob`
* **Mailable:** `App\Mail\NotificationAlertMail` (Template email responsive, hiển thị nút bấm chuyển hướng trực tiếp vào đơn).

---

## 5. Thiết Kế Trải Nghiệm Người Dùng (UI/UX)

### 5.1. Header Bell Icon & Popover Menu ([AuthenticatedLayout.tsx](file:///home/danghoa/antigravity-portal/Warranty-Central/Warranty-Central-App/resources/js/Layouts/AuthenticatedLayout.tsx))
* **Vị trí:** Góc trên bên phải thanh TopBar (cạnh ảnh đại diện).
* **Trạng thái:**
  * Có thông báo mới: Hiển thị badge tròn màu đỏ với số lượng (`1`, `2`... hoặc `99+`).
  * Icon chuông rung nhẹ (bell swing animation) khi sự kiện WebSocket bắn xuống.
* **Nội dung Dropdown Popover:**
  * **Header:** Tiêu đề "Thông báo", nút bấm "Đánh dấu tất cả là đã đọc".
  * **Bộ lọc tab:** Tab `Tất cả` và Tab `Chưa đọc`.
  * **Danh sách thông báo:**
    * Icon đặc trưng từng loại (Người, Lịch, Chat, Cảnh báo).
    * Huy hiệu ngôi sao vàng ⭐ nếu là thông báo quan trọng.
    * Thời gian tương đối (`Vừa xong`, `5 phút trước`, `Hôm qua`).
    * Chấm xanh hiển thị thông báo chưa check.
    * Bấm vào item sẽ gọi API đánh dấu đã đọc và chuyển hướng đến trang tương ứng.

### 5.2. Tính Năng `@Mention` & Nút `Mute` Trong Chatbox ([TicketChatBox.tsx](file:///home/danghoa/antigravity-portal/Warranty-Central/Warranty-Central-App/resources/js/Pages/Tickets/Components/TicketChatBox.tsx))
* **Gợi ý `@mention`:**
  * Khi gõ ký tự `@`, hiển thị danh sách popup các thành viên đang tham gia xử lý đơn.
  * Hỗ trợ gõ tiếp để lọc tên, nhấn phím mũi tên và `Enter` hoặc chạm chọn trên điện thoại.
* **Nút Tắt thông báo (Mute Bell):**
  * Đặt tại header của khung chat: Nút icon chuông `notifications` / `notifications_off`.
  * Tooltip giải thích: *"Tắt thông báo tin nhắn thường (bạn vẫn nhận được thông báo khi có người @nhắc tên)"*.

### 5.3. Trang Cài Đặt Thông Báo ([Profile/Edit.tsx](file:///home/danghoa/antigravity-portal/Warranty-Central/Warranty-Central-App/resources/js/Pages/Profile/Edit.tsx))
* Bổ sung mục **"Cài đặt Thông báo & Email"** trong phần Cài đặt cá nhân.
* Danh sách từng loại thông báo kèm các Toggle Switch:
  * 🔔 **Nhận thông báo hệ thống (Web/Mobile)**
  * ⭐ **Đánh dấu là thông báo quan trọng**
  * ✉️ **Nhận thông báo trực tiếp qua Email**

---

## 6. Lộ Trình Triển Khai (Roadmap)

### Giai đoạn 1: Cơ Sở Dữ Liệu & Backend Core Service
1. Viết migrations: `create_notifications_table`, `create_user_notification_settings_table`, `add_is_muted_to_ticket_user_table`.
2. Tạo Models: `Notification`, `UserNotificationSetting`.
3. Xây dựng `NotificationService`:
   * Hàm `send(userId, type, title, message, link, data)`
   * Kiểm tra điều kiện `is_muted` của ticket.
   * Kiểm tra bảng cài đặt `user_notification_settings` để xác định cờ `is_important` và gửi mail.
   * Kích hoạt broadcast `NotificationSent` qua Reverb.
4. Xây dựng `NotificationController` và các API endpoints:
   * `GET /api/notifications`: Lấy danh sách thông báo và số lượng chưa đọc.
   * `PUT /api/notifications/{id}/read`: Đánh dấu đã đọc 1 thông báo.
   * `PUT /api/notifications/read-all`: Đánh dấu tất cả đã đọc.
   * `POST /tickets/{id}/toggle-mute`: Bật/tắt mute cho ticket hiện tại.
   * `PUT /profile/notification-settings`: Cập nhật cấu hình nhận thông báo.

### Giai đoạn 2: Tích Hợp Kích Hoạt Nghiệp Vụ (Business Triggers)
1. Hook gán thành viên: Trong `TicketController` (khi tạo) và `TicketMemberController` (khi thêm KTV).
2. Hook KTV đăng ký ca On-site: Trong `OnsiteTaskController::store` gửi thông báo cho Trưởng ticket.
3. Hook Chatbox: Trong `TicketMessageController`:
   * Regex quét các `@username` trong nội dung tin nhắn.
   * Gửi `ticket_mention` cho người được nhắc.
   * Gửi `ticket_message` cho các thành viên chưa mute đơn.

### Giai đoạn 3: Phát Triển Giao Diện (Frontend Realtime UI)
1. Tạo component `NotificationDropdown.tsx` tích hợp vào TopBar Header.
2. Lắng nghe WebSocket qua `window.Echo.private('user.' + user.id)`.
3. Tích hợp popup gợi ý `@mention` và nút Mute trong `TicketChatBox.tsx`.
4. Tạo form `NotificationSettingsForm.tsx` trong trang Cài đặt.

### Giai đoạn 4: Kiểm Thử & Tinh Chỉnh (QA & Verification)
1. Test đa thiết bị: Kiểm tra hiển thị chuông thông báo trên cả điện thoại di động và máy tính.
2. Test WebSocket: Mở 2 trình duyệt/tài khoản khác nhau, chat thử và kiểm tra độ trễ nhận tin (< 100ms).
3. Test Email Queue: Đảm bảo email gửi đầy đủ mà không làm treo request.
4. Đóng gói commit lên nhánh `ubutu` và kiểm tra container dev.
