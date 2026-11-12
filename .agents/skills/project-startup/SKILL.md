---
name: project-startup
description: >-
  Quy trình chuẩn khởi chạy, kiểm tra sức khỏe và khắc phục sự cố toàn bộ hệ sinh thái dự án Warranty-Central (MySQL, Laravel Backend, Vite Frontend, Laravel Reverb WebSocket, Queue Worker). Kích hoạt kỹ năng này khi người dùng yêu cầu khởi động dự án ("khởi chạy dự án", "start up", "bật server"), kiểm tra trạng thái cổng (port), hoặc xử lý lỗi xung đột tiến trình / mất kết nối dịch vụ.
---

# KỸ NĂNG KHỞI CHẠY & QUẢN TRỊ HỆ SINH THÁI DỰ ÁN (PROJECT STARTUP)

Kỹ năng này chuẩn hóa quy trình khởi động, kiểm tra sức khỏe mạng và xử lý sự cố cho toàn bộ stack công nghệ của dự án **Warranty-Central**.

---

## 1. BẢN ĐỒ DỊCH VỤ & CỔNG MẠNG (PORT MAP)

| Dịch vụ | Cổng (Port) | Lệnh cốt lõi | Vai trò nghiệp vụ |
| :--- | :--- | :--- | :--- |
| **MySQL (Laragon 8.4)** | `3306` | `mysqld.exe --standalone` | CSDL chính (`waranty-central`) |
| **Laravel App Server** | `8000` | `php artisan serve` | Web & REST API Backend |
| **Vite Dev Server** | `5173` | `npm run dev` (Vite) | Frontend React, Inertia, Tailwind & HMR |
| **Laravel Reverb (WS)** | `8080` | `php artisan reverb:start` | WebSocket thời gian thực (Chat, Thông báo) |
| **Queue Worker** | Background | `php artisan queue:work` | Xử lý hàng đợi CSDL (Gửi email kích hoạt, event) |

---

## 2. QUY TRÌNH KHỞI ĐỘNG CHUẨN (STANDARD STARTUP RUNBOOK)

Dự án đã được tích hợp toàn bộ các dịch vụ chạy đồng bộ thông qua câu lệnh:
```bash
cd "D:\Warranty-Central\Warranty-Central-App"
npm run start
```
*Script này thực thi: `concurrently "php artisan serve" "npm run dev" "php artisan reverb:start" "php artisan queue:work"`.*

### Các bước thực thi từ Agent / Tester:

### Bước 1: Kiểm tra CSDL MySQL (Port 3306)
Kiểm tra xem MySQL của Laragon đã lắng nghe chưa:
```powershell
Get-NetTCPConnection -LocalPort 3306 -State Listen -ErrorAction SilentlyContinue
```
Nếu chưa chạy, khởi động daemon MySQL standalone:
```powershell
& "C:\laragon\bin\mysql\mysql-8.4.3-winx64\bin\mysqld.exe" --standalone
```

### Bước 2: Dọn dẹp & giải phóng các cổng bị xung đột
Trước khi khởi động, luôn kiểm tra xem các port `8000`, `5173`, `8080` có bị tiến trình lạ/cũ chiếm giữ không (ví dụ: các server PHP cũ, tiến trình Node treo):
```powershell
$ports = @(8000, 5173, 8080)
foreach ($port in $ports) {
    $conn = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($conn) {
        Stop-Process -Id $conn.OwningProcess -Force -ErrorAction SilentlyContinue
    }
}
```

### Bước 3: Khởi chạy Cụm dịch vụ
Khởi chạy lệnh `npm run start` dưới dạng tiến trình nền (`IsDaemon: true`):
```powershell
cd "D:\Warranty-Central\Warranty-Central-App"; npm run start
```

### Bước 4: Kiểm tra sức khỏe (Health Check)
Xác nhận backend đã sẵn sàng phản hồi `HTTP 200`:
```powershell
powershell -ExecutionPolicy Bypass -File ".agents/skills/project-startup/scripts/check-health.ps1"
```
Hoặc kiểm tra trực tiếp:
```powershell
curl.exe -I http://127.0.0.1:8000/login
```

---

## 3. CẨM NANG XỬ LÝ SỰ CỐ THƯỜNG GẶP (TROUBLESHOOTING)

### Sự cố 1: Lỗi 404 hoặc xung đột cổng 8000
- **Hiện tượng**: `curl http://127.0.0.1:8000/login` trả về `404 Not Found` hoặc giao diện hiển thị ứng dụng lạ.
- **Nguyên nhân**: Một dự án web khác (như bài lab cũ trong Laragon `C:\laragon\www\...`) đang chạy ngầm trên port 8000.
- **Cách xử lý**:
  1. Tìm PID đang chiếm cổng:
     ```powershell
     (Get-NetTCPConnection -LocalPort 8000 -State Listen).OwningProcess
     ```
  2. Xem tên ứng dụng gây xung đột:
     ```powershell
     Get-CimInstance Win32_Process -Filter "ProcessId = <PID>" | Select-Object CommandLine
     ```
  3. Dừng tiến trình đó và khởi động lại Laravel:
     ```powershell
     Stop-Process -Id <PID> -Force
     ```

### Sự cố 2: Lỗi WebSocket Reverb (`net::ERR_CONNECTION_REFUSED`)
- **Hiện tượng**: Console trình duyệt báo lỗi kết nối `ws://localhost:8080/app/secret...`.
- **Nguyên nhân**: `php artisan reverb:start` chưa được bật hoặc bị chết tiến trình.
- **Cách xử lý**: Chạy riêng Reverb trong `Warranty-Central-App`:
  ```bash
  php artisan reverb:start --host=0.0.0.0 --port=8080
  ```

### Sự cố 3: Không nhận được Email kích hoạt tài khoản
- **Hiện tượng**: Tạo nhân viên mới trong Module 2 nhưng không có email gửi đến hòm thư thật.
- **Nguyên nhân**: `QUEUE_CONNECTION=database` yêu cầu tiến trình `queue:work` lấy job ra gửi. Nếu queue worker không chạy, job sẽ bị lưu trong bảng `jobs`.
- **Cách xử lý**:
  1. Đảm bảo `php artisan queue:work` đang chạy.
  2. Kiểm tra hàng đợi tồn đọng: `php artisan queue:listen` hoặc kiểm tra bảng `jobs`.

---

## 4. TIỆN ÍCH SCRIPTS ĐI KÈM (HELPER SCRIPTS)

Thư mục `scripts/` cung cấp các script tự động hóa sẵn:

- [`scripts/start-all.ps1`](./scripts/start-all.ps1): Tự động kiểm tra MySQL, giải phóng cổng trùng, khởi động `npm run start` và kiểm tra sức khỏe.
- [`scripts/check-health.ps1`](./scripts/check-health.ps1): Kiểm tra nhanh trạng thái 4 cổng và phản hồi HTTP của Laravel.
- [`scripts/stop-all.ps1`](./scripts/stop-all.ps1): Dừng nhanh các tiến trình dev trên các cổng `8000`, `5173`, `8080`.
