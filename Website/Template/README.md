# WARRANTY STORE – Bộ giao diện HTML hoàn chỉnh

## 1. Phạm vi
Bộ mã nguồn gồm 8 trang HTML, CSS dùng chung, JavaScript mô phỏng tương tác và dữ liệu sản phẩm JSON. Dự án sử dụng HTML/CSS/JavaScript thuần, không dùng React và không có Backend.

## 2. Danh sách trang
- `index.html`: Trang chủ
- `02-danh-muc.html`: Danh mục, tìm kiếm, lọc theo danh mục/thương hiệu/khoảng giá, sắp xếp
- `03-chi-tiet.html`: Chi tiết sản phẩm theo SKU
- `04-gio-hang.html`: Giỏ hàng, tăng/giảm số lượng, xóa sản phẩm, tính tổng
- `05-thanh-toan.html`: Thông tin nhận hàng, vận chuyển và phương thức thanh toán mô phỏng
- `06-dat-hang-thanh-cong.html`: Xác nhận tiếp nhận đơn hàng
- `07-tra-cuu.html`: Tra cứu đơn hàng theo mã
- `08-tai-khoan.html`: Lịch sử đơn hàng trong trình duyệt

## 3. Cấu trúc
```
WARRANTY_STORE_HTML_VA_USE_CASE_BAN_GIAO_MOI/
├── index.html
├── 02-danh-muc.html
├── 03-chi-tiet.html
├── 04-gio-hang.html
├── 05-thanh-toan.html
├── 06-dat-hang-thanh-cong.html
├── 07-tra-cuu.html
├── 08-tai-khoan.html
├── Use_Case_Warranty_Store.docx
├── README.md
└── assets/
    ├── app.js
    ├── style.css
    ├── products.json
    └── images/
        ├── banner.svg
        ├── phone-screen.webp
        ├── iphone-battery.webp
        ├── motherboard.webp
        ├── ssd.webp
        ├── usb-c.webp
        ├── macbook-fan.webp
        └── no-image.svg
```

## 4. Cách chạy
1. Giải nén toàn bộ ZIP.
2. Mở thư mục gốc bằng VS Code.
3. Cài tiện ích Live Server nếu chưa có.
4. Nhấp phải `index.html` → **Open with Live Server**.
5. Không di chuyển riêng file HTML ra khỏi thư mục vì các trang dùng chung `assets/`.

## 5. Luồng kiểm thử đề xuất
1. Trang chủ → Sản phẩm.
2. Tìm kiếm `WS-OLED-15PM`, lọc theo thương hiệu Apple.
3. Mở chi tiết, chọn số lượng và thêm vào giỏ.
4. Quay lại danh mục, thêm một sản phẩm khác.
5. Mở giỏ hàng, tăng/giảm số lượng, xóa thử một sản phẩm.
6. Thanh toán với thông tin hợp lệ; thử cả COD và chuyển khoản mô phỏng.
7. Sao chép mã đơn ở trang xác nhận, mở Tra cứu và nhập mã.
8. Mở Tài khoản để xem lịch sử đơn hàng.

## 6. Ảnh sản phẩm
Ảnh sản phẩm WebP trong `assets/images/` là ảnh minh họa tạo bằng AI theo hình dáng linh kiện, được lưu cục bộ để ZIP hiển thị ổn định, không phụ thuộc website ảnh bên ngoài. Đây chưa phải ảnh chụp hàng hóa thật của nhà cung cấp. Có thể thay bằng ảnh chụp thực tế, nhưng phải giữ tên file hoặc cập nhật đường dẫn tương ứng trong `assets/products.json`.

## 7. Giới hạn phải ghi rõ khi bàn giao
- Đây là prototype Frontend HTML/CSS/JavaScript.
- Giỏ hàng và lịch sử đơn hàng lưu bằng `localStorage` trên trình duyệt hiện tại.
- Không có Backend, database dùng chung, API, đăng nhập thật, thanh toán thật, tích hợp hãng vận chuyển, tồn kho realtime hoặc kết nối Warranty Central.
- Dữ liệu giá, SKU, tồn kho, thông tin người nhận và trạng thái đơn hàng là dữ liệu demo.
- Tài liệu Use Case đi kèm là tài liệu nghiệp vụ bàn giao; cần nhóm xác nhận lại chính sách kinh doanh và tích hợp thực tế.
