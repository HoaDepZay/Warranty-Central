# Cơ chế hoạt động của Realtime (Laravel Reverb & Queue Worker)

Tài liệu này giải thích cách hoạt động của hệ thống Realtime trong dự án Warranty Central, cụ thể là sự kết hợp giữa **Laravel Reverb** và **Queue Worker**.

## 1. Thành phần hệ thống

Hệ thống Realtime của chúng ta bao gồm 3 thành phần chính:

1. **Web Server (Laravel App)**: Nơi nhận các Request từ người dùng (như gửi tin nhắn, cập nhật trạng thái).
2. **Queue Worker (`php artisan queue:work`)**: Tiến trình chạy ngầm, làm nhiệm vụ "nhặt" các công việc nặng (jobs) từ hàng đợi (database) và xử lý chúng ở chế độ nền (background).
3. **Laravel Reverb (`php artisan reverb:start`)**: Máy chủ WebSocket tích hợp sẵn của Laravel (từ phiên bản 11), làm nhiệm vụ duy trì kết nối liên tục với các trình duyệt web và đẩy dữ liệu realtime (Broadcast) xuống client.

## 2. Tại sao cần Queue Worker cho Realtime?

Khi một sự kiện cần được phát đi (ví dụ: `MessageSent`), thay vì Web Server phải kết nối đến máy chủ WebSocket (Reverb) ngay lập tức và đợi Reverb xử lý, Web Server chỉ đơn giản tạo ra một **Job** (công việc) và ném vào bảng `jobs` trong Database.

**Lợi ích:**
- **Không độ trễ cho người dùng**: Giao diện của người gửi tin nhắn (Request) sẽ phản hồi ngay lập tức, không bị chậm lại do quá trình đẩy tín hiệu Realtime.
- **Tính ổn định (Reliability)**: Nếu máy chủ WebSocket gặp sự cố mạng, Queue Worker có thể thử gửi lại nhiều lần (retries) mà không làm sập luồng chính của hệ thống Web.

## 3. Luồng đi của một thông báo Realtime

Hãy lấy ví dụ: "Người dùng A gửi một tin nhắn trong Ticket, và Người dùng B nhận được ngay lập tức trên màn hình".

1. **Gửi Request**: Người dùng A gõ tin nhắn và bấm "Gửi". Trình duyệt gọi API `POST /tickets/{id}/messages`.
2. **Xử lý Logic & Đẩy vào Queue**: Controller nhận API, lưu tin nhắn vào Database. Sau đó gọi sự kiện `broadcast(new MessageSent($message))`. Thay vì gửi ngay, Laravel ghi một dòng vào bảng `jobs` trong Database. Máy chủ Web lập tức trả về `200 OK` cho người dùng A.
3. **Queue Worker nhặt việc**: Tiến trình `queue:work` đang chạy ngầm liên tục quét bảng `jobs`. Nó thấy có công việc `MessageSent` mới, liền lấy ra xử lý.
4. **Bắn tín hiệu đến Reverb**: Queue Worker thực thi job này bằng cách kết nối với máy chủ **Laravel Reverb** (qua cổng API nội bộ) và nói: *"Reverb ơi, hãy đẩy tin nhắn này vào channel `ticket.{id}`"*.
5. **Reverb đẩy tới Trình duyệt**: Reverb đang duy trì kết nối WebSocket liên tục với trình duyệt của người dùng B. Nó lập tức truyền gói tin nhắn này xuống qua WebSocket.
6. **Cập nhật Giao diện**: React/Inertia (với Laravel Echo) ở trình duyệt của người dùng B nhận được sự kiện, cập nhật State, và tin nhắn mới hiện ra nhấp nháy trên màn hình.

## 4. Cách khởi chạy khi phát triển

Để hệ thống Realtime hoạt động đầy đủ ở môi trường Local, bạn phải mở 3 terminal (tiến trình) khác nhau:

```bash
# Terminal 1: Chạy Web Server PHP
php artisan serve

# Terminal 2: Chạy máy chủ WebSocket Reverb
php artisan reverb:start

# Terminal 3: Chạy Queue Worker để xử lý Broadcast Jobs
php artisan queue:work
```
*(Trong dự án này, hệ thống Agent AI đã khởi chạy ngầm tự động các tiến trình này dưới dạng Daemon Tasks)*

---
*Lưu ý: Bạn không được tắt Queue Worker, nếu không các tin nhắn sẽ bị dồn ứ trong bảng `jobs` và Reverb sẽ không nhận được bất kỳ tín hiệu nào để đẩy xuống Client.*