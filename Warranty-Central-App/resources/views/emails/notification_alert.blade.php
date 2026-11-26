<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <title>{{ $notification->title }}</title>
</head>
<body style="font-family: Arial, sans-serif; background-color: #f4f4f5; margin: 0; padding: 24px; color: #18181b;">
    <div style="max-width: 580px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; border: 1px solid #e4e4e7; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
        <div style="background-color: #18181b; padding: 20px 24px; color: #ffffff;">
            <h1 style="margin: 0; font-size: 20px; font-weight: bold; letter-spacing: 0.5px;">WarrantyPro</h1>
            <p style="margin: 4px 0 0; font-size: 12px; color: #a1a1aa;">Hệ thống quản lý dịch vụ bảo hành</p>
        </div>
        
        <div style="padding: 24px;">
            <div style="display: inline-block; padding: 4px 10px; background-color: #fef3c7; color: #92400e; border-radius: 6px; font-size: 12px; font-weight: bold; margin-bottom: 12px;">
                ⭐ THÔNG BÁO QUAN TRỌNG
            </div>
            
            <h2 style="margin: 0 0 12px; font-size: 18px; color: #09090b;">{{ $notification->title }}</h2>
            
            <p style="font-size: 14px; line-height: 1.6; color: #3f3f46; margin: 0 0 20px;">
                {!! nl2br(e($notification->message)) !!}
            </p>

            @if(!empty($notification->link))
            <div style="margin-top: 24px; margin-bottom: 24px;">
                <a href="{{ url($notification->link) }}" style="display: inline-block; padding: 12px 24px; background-color: #18181b; color: #ffffff; text-decoration: none; border-radius: 8px; font-size: 14px; font-weight: bold;">
                    Xem Chi Tiết Ngay &rarr;
                </a>
            </div>
            @endif

            <hr style="border: none; border-top: 1px solid #e4e4e7; margin: 24px 0;" />

            <p style="font-size: 12px; color: #71717a; margin: 0;">
                Bạn nhận được email này vì bạn đã bật nhận thông báo quan trọng trong cài đặt tài khoản của hệ thống WarrantyPro.
            </p>
        </div>
    </div>
</body>
</html>
