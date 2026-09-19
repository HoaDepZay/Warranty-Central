# Hướng dẫn Đóng gói & Chạy dự án bằng Docker

Tôi đã tạo sẵn cho bạn 2 file cấu hình cốt lõi trong thư mục gốc của dự án:
1. `Dockerfile`: Định nghĩa cách "đóng gói" toàn bộ mã nguồn Laravel, cài đặt thư viện PHP, Node.js, biên dịch frontend (Vite/React) và cấu hình web server (Apache).
2. `docker-compose.yml`: Định nghĩa hệ thống gồm 2 service chạy song song: ứng dụng web (`app`) và cơ sở dữ liệu MySQL (`db`).

---

### Bước 1: Build và khởi chạy các container

Mở terminal (PowerShell / Command Prompt) tại thư mục gốc của dự án (nơi chứa file `docker-compose.yml`) và chạy lệnh sau:

```bash
docker-compose up -d --build
```
*Lệnh này sẽ tải các image cần thiết, copy code của bạn vào trong container, build code và khởi động hệ thống ngầm. Lần chạy đầu tiên sẽ mất khoảng 3-5 phút.*

### Bước 2: Khởi tạo dữ liệu ban đầu (Migration)

Vì cơ sở dữ liệu trong container ban đầu là trống rỗng, bạn cần chạy migration để tạo các bảng. Chạy lệnh sau để ra lệnh cho container `warranty_app` thực thi artisan:

```bash
docker exec -it warranty_app php artisan migrate --force
```

Nếu bạn có Seeder để tạo dữ liệu mẫu, bạn có thể chạy:
```bash
docker exec -it warranty_app php artisan db:seed --force
```

### Bước 3: Generate Application Key

Bạn cần tạo một App Key cho môi trường bên trong Docker:
```bash
docker exec -it warranty_app php artisan key:generate
```

### Bước 4: Truy cập ứng dụng

Mở trình duyệt và truy cập vào:
👉 **[http://localhost:8080](http://localhost:8080)**

---

### Các lệnh quản lý hữu ích khác

- **Xem log của ứng dụng:**
  ```bash
  docker-compose logs -f app
  ```
- **Tắt hệ thống:**
  ```bash
  docker-compose down
  ```
- **Tắt và xóa sạch toàn bộ dữ liệu (Database Database):**
  ```bash
  docker-compose down -v
  ```

> **Lưu ý về Biến Môi Trường (.env)**
> Các thông số kết nối Database (Tên DB, User, Password) đã được tôi truyền trực tiếp vào cấu hình `docker-compose.yml` thông qua phần `environment`. Nên Docker sẽ ưu tiên sử dụng cấu hình này thay vì file `.env` ở local của bạn. Database trong Docker hoàn toàn biệt lập với Database MySQL bạn cài trên máy tính (XAMPP/Laragon...).
