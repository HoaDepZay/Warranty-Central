# Sơ Đồ Luồng Nghiệp Vụ & Liên Kết Dữ Liệu — Warranty-Central

Tài liệu mô tả luồng nghiệp vụ khép kín **Bán hàng (Website / POS) → Định danh Serial/IMEI → Bảo hành / Sửa chữa (4 loại Ticket) → Hoa hồng KTV → Hậu mãi**.

---

## 1. Luồng Nghiệp Vụ Khép Kín (End-to-End Business Flow)

```mermaid
flowchart TD
    subgraph S1["1. BÁN HÀNG & ĐỊNH DANH SERIAL / IMEI"]
        W["Website Bán Hàng (Online)"] -->|"Đặt đơn: giữ chỗ Serial"| WO["Xuất kho Online & Xác nhận giao thành công"]
        P["POS Bán Lẻ tại quầy"] -->|"Quét/Chọn Serial + Tên & SĐT khách"| PO["Hoàn tất đơn tại quầy"]
        WO --> ACT["Kích hoạt Bảo hành điện tử\nGhi nhận Serial + Tên + SĐT + Hạn BH"]
        PO --> ACT
    end

    subgraph S2["2. TIẾP NHẬN TICKET & TRA CỨU BẢO HÀNH"]
        ACT -.->|"Lưu sổ part_serials"| IN["Tạo Ticket mới\nChọn loại & Nhập Serial/IMEI"]
        IN --> CHK{"Kiểm tra Serial trên hệ thống"}
        CHK -->|"Không có / Không phải SP CTY bán"| REJ["Từ chối Bảo hành\nGợi ý chuyển Sửa chữa dịch vụ"]
        CHK -->|"Có & Còn hạn BH"| VAL_W["Chấp nhận Bảo hành\nTự điền Khách + Thiết bị"]
        CHK -->|"Có nhưng Hết hạn BH"| AUTO_R["Tự động chuyển loại Ticket\nsang Sửa chữa có tính phí"]
    end

    subgraph S3["3. XỬ LÝ KỸ THUẬT & LỊCH TẠI NHÀ"]
        VAL_W --> TYPE{"Phân loại 4 hình thức"}
        AUTO_R --> TYPE
        REJ --> TYPE
        TYPE --> T1["Bảo hành tại cửa hàng (warranty)"]
        TYPE --> T2["Sửa chữa tại cửa hàng (repair)"]
        TYPE --> T3["Bảo hành tại nhà (warranty_onsite)"]
        TYPE --> T4["Sửa chữa tại nhà (repair_onsite)"]

        T3 & T4 --> OS["KTV đăng ký khung giờ đi được\n(Kiểm tra trùng lịch)"]
        OS --> LEAD["Trưởng Ticket trao đổi khách & Chốt đơn"]
        T1 & T2 & LEAD --> EXEC["Thực hiện: Kiểm tra -> Chờ linh kiện -> Sửa -> Test"]
    end

    subgraph S4["4. NGHIỆM THU, HOA HỒNG KTV & HẬU MÃI"]
        EXEC --> DONE["Hoàn thành & Bàn giao (completed / returned)"]
        DONE --> COMM["Tính Hoa hồng / Phụ cấp KTV theo Ticket\n(Sửa chữa: % phí dịch vụ | Bảo hành: Phụ cấp ca)"]
        DONE --> HIST["Ghi lịch sử bảo hành/sửa chữa vào Serial máy"]
        COMM --> PAY["Bảng Lương & Hoa hồng KTV hàng tháng"]
        HIST --> LOOKUP["Khách tra cứu Bảo hành điện tử & Lịch sử sửa chữa"]
        WO -.->|"Trong hạn đổi trả"| RET["Yêu cầu Đổi/Trả hàng & Hoàn kho Serial"]
    end
```

---

## 2. Sơ Đồ Liên Kết Dữ Liệu Khép Kín (Core Entity Relationships)

```mermaid
erDiagram
    CUSTOMERS ||--o{ ORDERS : "mua hàng"
    CUSTOMERS ||--o{ PART_SERIALS : "sở hữu (tên + SĐT)"
    CUSTOMERS ||--o{ TICKETS : "tạo phiếu BH/SC"

    PARTS ||--o{ PART_SERIALS : "quản lý từng máy"
    PARTS ||--o{ ORDER_DETAILS : "chi tiết bán"
    ORDERS ||--|{ ORDER_DETAILS : "bao gồm"
    ORDERS ||--o{ PART_SERIALS : "xuất bán"

    PART_SERIALS ||--o{ TICKETS : "gắn lịch sử sửa chữa"
    TICKETS ||--o{ ONSITE_TASKS : "lịch hẹn tại nhà"
    TICKETS ||--o{ TICKET_COMMISSIONS : "sinh hoa hồng"

    USERS ||--o{ TICKET_COMMISSIONS : "nhận lương / hoa hồng"
    USERS ||--o{ ONSITE_TASKS : "KTV thực hiện"
```
