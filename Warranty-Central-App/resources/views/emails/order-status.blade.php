@php
    $statusLabels = [
        'pending' => 'Chờ xác nhận',
        'processing' => 'Đang chuẩn bị hàng',
        'shipped' => 'Đang giao hàng',
        'completed' => 'Đã giao hoàn tất',
        'cancelled' => 'Đã hủy',
    ];
    $headline = match ($eventType) {
        'completed' => 'Đơn hàng của bạn đã được giao hoàn tất!',
        'status_changed' => 'Đơn hàng của bạn vừa được cập nhật trạng thái',
        default => 'Cảm ơn bạn đã đặt hàng tại Warranty Store!',
    };
@endphp
<!doctype html>
<html lang="vi">
<head><meta charset="utf-8"><title>{{ $headline }}</title></head>
<body style="font-family:Arial,sans-serif;background:#f4f4f5;margin:0;padding:24px;color:#18181b;">
    <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:14px;padding:28px;border:1px solid #e4e4e7;">
        <h2 style="margin:0 0 8px;color:#2563eb;">{{ $headline }}</h2>
        <p style="margin:0 0 18px;color:#52525b;">Xin chào <b>{{ $order->shipping_name ?: 'Quý khách' }}</b>,</p>

        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;margin-bottom:18px;">
            <p style="margin:4px 0;"><b>Mã đơn hàng:</b> {{ $order->order_code }}</p>
            <p style="margin:4px 0;"><b>Trạng thái hiện tại:</b> {{ $statusLabels[$order->status] ?? $order->status }}</p>
            <p style="margin:4px 0;"><b>Tổng tiền:</b> {{ number_format((float) $order->total_amount, 0, ',', '.') }} ₫</p>
            <p style="margin:4px 0;"><b>Phương thức thanh toán:</b> {{ $order->payment_method === 'cod' ? 'COD (Thanh toán khi nhận hàng)' : 'Chuyển khoản VietQR (SePay)' }}</p>
        </div>

        <h3 style="margin:0 0 10px;font-size:15px;">Sản phẩm trong đơn</h3>
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
            @foreach($order->orderDetails as $item)
                <tr>
                    <td style="padding:8px 0;border-bottom:1px solid #f4f4f5;">{{ $item->part_name }} × {{ $item->quantity }}</td>
                    <td style="padding:8px 0;border-bottom:1px solid #f4f4f5;text-align:right;font-weight:bold;">{{ number_format((float) $item->subtotal, 0, ',', '.') }} ₫</td>
                </tr>
            @endforeach
        </table>

        <p style="margin:20px 0 0;font-size:12.5px;color:#717171;">
            Mọi thắc mắc hoặc yêu cầu bảo hành Serial/IMEI vui lòng liên hệ Hotline 1900.63.3579.
        </p>
    </div>
</body>
</html>
