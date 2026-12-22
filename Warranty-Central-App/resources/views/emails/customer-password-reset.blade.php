<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <title>Đặt lại mật khẩu</title>
</head>
<body style="margin:0;padding:24px;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:14px;padding:28px;border:1px solid #e4e4e7;">
        <h2 style="margin:0 0 12px;font-size:20px;color:#0f172a;">Đặt lại mật khẩu WarrantyStore</h2>
        <p style="margin:0 0 14px;font-size:14.5px;line-height:1.6;">
            Xin chào <strong>{{ $customerName }}</strong>,
        </p>
        <p style="margin:0 0 18px;font-size:14.5px;line-height:1.6;">
            Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn. Nhấn vào nút bên dưới để tạo mật khẩu mới:
        </p>
        <div style="text-align:center;margin:24px 0;">
            <a href="{{ $resetUrl }}"
               style="display:inline-block;padding:12px 24px;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:700;border-radius:10px;font-size:14.5px;">
                Đặt lại mật khẩu
            </a>
        </div>
        <p style="margin:0 0 12px;font-size:13px;color:#52525b;line-height:1.6;">
            Liên kết này có hiệu lực trong <strong>{{ $expireMinutes }} phút</strong>. Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.
        </p>
        <hr style="border:0;border-top:1px solid #e4e4e7;margin:18px 0;">
        <p style="margin:0;font-size:12px;color:#71717a;word-break:break-all;">
            Nếu nút không hoạt động, hãy sao chép đường dẫn sau vào trình duyệt:<br>
            <a href="{{ $resetUrl }}" style="color:#2563eb;">{{ $resetUrl }}</a>
        </p>
    </div>
</body>
</html>
