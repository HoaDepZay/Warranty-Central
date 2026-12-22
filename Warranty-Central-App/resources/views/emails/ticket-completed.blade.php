<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <title>Hoàn thành sửa chữa</title>
</head>
<body style="margin:0;padding:24px;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:14px;padding:28px;border:1px solid #e4e4e7;">
        <h2 style="margin:0 0 12px;font-size:20px;color:#0f172a;">Thiết bị của bạn đã hoàn thành sửa chữa</h2>
        <p style="margin:0 0 12px;font-size:14.5px;line-height:1.6;">
            Xin chào <strong>{{ $ticket->customer?->name ?? 'Quý khách' }}</strong>,
        </p>
        <p style="margin:0 0 14px;font-size:14.5px;line-height:1.6;">
            Phiếu sửa chữa / bảo hành <strong>{{ $ticket->ticket_code }}</strong> cho thiết bị <strong>{{ $ticket->device_name }}</strong> đã được kỹ thuật viên hoàn tất.
        </p>
        @if((float) ($ticket->actual_cost ?? 0) > 0)
            <p style="margin:0 0 14px;font-size:14.5px;">
                Tổng chi phí: <strong style="color:#2563eb;">{{ number_format((float) $ticket->actual_cost, 0, ',', '.') }} ₫</strong>
            </p>
        @endif
        <p style="margin:0 0 18px;font-size:14px;color:#52525b;line-height:1.6;">
            Bạn có thể truy cập trang tài khoản để xem hình ảnh/video tình trạng hoàn thành của thiết bị, thanh toán QR trực tuyến và chọn lịch nhận lại máy (tại trung tâm hoặc đặt ship).
        </p>
        <div style="text-align:center;margin:22px 0;">
            <a href="{{ $portalUrl }}"
               style="display:inline-block;padding:12px 24px;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:700;border-radius:10px;font-size:14.5px;">
                Xem tình trạng &amp; Thanh toán / Đặt lịch trả máy
            </a>
        </div>
    </div>
</body>
</html>
