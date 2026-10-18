# MA TRẬN THIẾT KẾ TEST CASE (TEST DESIGN MATRIX)

Tài liệu này là cẩm nang kiểm tra chéo (Checklist) dành cho Tester khi phân tích bất kỳ Use Case nào trong hệ thống trước khi bắt tay vào viết code Playwright.

---

## 1. BẢNG CHECKLIST 4 GÓC ĐỘ CHO MỖI FORM / TÍNH NĂNG

### A. Nhóm Kiểm Thử Tích Cực (Positive / Happy Path)
- [ ] Điền toàn bộ thông tin hợp lệ (cả trường bắt buộc và trường tùy chọn).
- [ ] Chỉ điền các trường bắt buộc (bỏ trống trường tùy chọn) -> Phải tạo thành công.
- [ ] Kiểm tra giá trị mặc định (Default values) của các dropdown, radio, switch.
- [ ] Kiểm tra phản hồi sau khi lưu: Toast thông báo thành công, redirect sang trang chi tiết/danh sách.
- [ ] Kiểm tra dữ liệu hiển thị đúng trong bảng (Table grid/list) sau khi reload.

### B. Nhóm Kiểm Thử Bắt Lỗi (Negative / Validation Path)
- [ ] **Required fields**: Bỏ trống từng trường bắt buộc một -> Kiểm tra hiển thị đúng thông báo lỗi dưới từng input.
- [ ] **Sai định dạng Email**: Nhập `user@`, `user@domain`, `user.com` -> Báo lỗi format.
- [ ] **Sai định dạng Số điện thoại**: Nhập chữ, ký tự đặc biệt, số ngắn hơn hoặc dài hơn quy định.
- [ ] **Số tiền / Số lượng**: Nhập số âm, nhập ký tự chữ vào ô `type="number"`.
- [ ] **Trùng lặp Unique Constraint**: Cố ý tạo bản ghi với Email / SĐT / Serial / SKU đã tồn tại trong DB -> Báo lỗi trùng lặp rõ ràng, không văng lỗi 500 crash server.

### C. Nhóm Kiểm Thử Biên & Ngoại Lệ (Boundary & Edge Cases)
- [ ] **Độ dài chuỗi**: Nhập chuỗi 255 ký tự (hợp lệ) và 256 ký tự (vượt quá giới hạn `max:255`).
- [ ] **XSS Injection**: Thử nhập `<script>alert('xss')</script>` vào ô Tên, Ghi chú -> Đảm bảo chuỗi được escape an toàn khi hiển thị.
- [ ] **Upload File**:
  - Upload file đúng định dạng (`.png`, `.jpg`, `.pdf`).
  - Thử upload file cấm (`.exe`, `.sh`, `.php`, `.js`) -> Phải bị chặn validate.
  - Thử upload file vượt quá kích thước (ví dụ >5MB).
- [ ] **Trường hợp danh sách trống (Empty State)**: Khi chưa có dữ liệu, trang có hiển thị placeholder hướng dẫn thân thiện không.

### D. Nhóm Phân Quyền & Bảo Mật (Authorization / RBAC)
- [ ] **Quyền Admin**: Được phép truy cập và thực hiện đầy đủ Create, Read, Update, Delete.
- [ ] **Quyền Nhân viên (Non-admin)**:
  - Nút bấm/chức năng quản trị bị ẩn trên UI.
  - Cố tình gõ trực tiếp URL quản trị trên trình duyệt (Direct URL Access) -> Bị chặn 403 Forbidden hoặc đẩy về Dashboard.
- [ ] **Hết hạn phiên làm việc**: Thử gửi thao tác sau khi đã đăng xuất hoặc token hết hạn -> Bị chuyển hướng về `/login`.
