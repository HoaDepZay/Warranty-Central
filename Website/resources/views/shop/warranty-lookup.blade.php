@extends('layouts.store')
@section('title', 'Tra cứu bảo hành điện tử')
@section('content')
<section style="max-width:780px;margin:24px auto;">
    <div style="background:#fff;border:1px solid #e2e8f0;border-radius:18px;padding:28px;box-shadow:0 4px 20px rgba(15,23,42,.05);">
        <h1 style="margin:0 0 8px;font-size:24px;color:#0f172a;">Tra cứu bảo hành điện tử theo Serial / IMEI</h1>
        <p style="margin:0 0 20px;color:#64748b;font-size:14px;">
            Nhập số Serial hoặc IMEI trên sản phẩm để kiểm tra nguồn gốc chính hãng, thời hạn bảo hành và lịch sử tiếp nhận sửa chữa.
        </p>

        <form method="get" action="{{ route('warranty.lookup') }}" style="display:flex;gap:10px;flex-wrap:wrap;">
            <input
                type="text"
                name="serial"
                value="{{ $serial }}"
                placeholder="Nhập số Serial / IMEI (VD: SN-LAP-001)..."
                required
                style="flex:1;min-width:240px;padding:12px 16px;border:1px solid #cbd5e1;border-radius:12px;font-size:15px;"
            >
            <button
                type="submit"
                style="padding:12px 24px;border:none;border-radius:12px;background:#0f172a;color:#fff;font-weight:700;cursor:pointer;"
            >
                Tra cứu ngay
            </button>
        </form>

        @if($serial !== '' && $result === null)
            <div style="margin-top:20px;padding:14px 16px;border-radius:12px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;">
                Không thể kết nối máy chủ tra cứu lúc này. Vui lòng thử lại sau.
            </div>
        @elseif($result !== null)
            @php
                $isCompany = !empty($result['is_company_product']);
                $isUnder = !empty($result['is_under_warranty']);
                $bg = !$isCompany ? '#fef2f2' : ($isUnder ? '#ecfdf5' : '#fffbeb');
                $border = !$isCompany ? '#fecaca' : ($isUnder ? '#a7f3d0' : '#fde68a');
                $color = !$isCompany ? '#991b1b' : ($isUnder ? '#065f46' : '#92400e');
            @endphp

            <div style="margin-top:22px;padding:18px;border-radius:14px;background:{{ $bg }};border:1px solid {{ $border }};color:{{ $color }};">
                <div style="font-weight:700;font-size:16px;margin-bottom:6px;">
                    {{ $result['message'] ?? 'Kết quả tra cứu' }}
                </div>
                <div style="font-size:13px;opacity:.9;">
                    Serial: <strong style="font-family:monospace;">{{ $result['serial_number'] ?? $serial }}</strong>
                </div>
            </div>

            @if(!empty($result['part']))
                <div style="margin-top:16px;padding:18px;border-radius:14px;background:#f8fafc;border:1px solid #e2e8f0;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;font-size:14px;">
                    <div>
                        <div style="color:#64748b;font-size:12px;">Sản phẩm</div>
                        <div style="font-weight:700;color:#0f172a;">{{ $result['part']['name'] }}</div>
                        <div style="color:#64748b;font-size:12px;">SKU: {{ $result['part']['sku'] }}</div>
                    </div>
                    @if(!empty($result['customer']))
                        <div>
                            <div style="color:#64748b;font-size:12px;">Chủ sở hữu</div>
                            <div style="font-weight:700;color:#0f172a;">{{ $result['customer']['name'] ?? '—' }}</div>
                            <div style="color:#64748b;font-size:12px;">SĐT: {{ $result['customer']['phone_masked'] ?? '***' }}</div>
                        </div>
                    @endif
                    @if(!empty($result['order']))
                        <div>
                            <div style="color:#64748b;font-size:12px;">Đơn hàng bán ra</div>
                            <div style="font-weight:700;color:#0f172a;">{{ $result['order']['order_code'] }}</div>
                            <div style="color:#64748b;font-size:12px;">Ngày mua: {{ $result['order']['purchased_at'] ? \Carbon\Carbon::parse($result['order']['purchased_at'])->format('d/m/Y') : '—' }}</div>
                        </div>
                    @endif
                    <div>
                        <div style="color:#64748b;font-size:12px;">Thời hạn bảo hành</div>
                        <div style="font-weight:700;color:#0f172a;">
                            {{ !empty($result['warranty_expires_at']) ? \Carbon\Carbon::parse($result['warranty_expires_at'])->format('d/m/Y') : 'Chưa kích hoạt' }}
                        </div>
                    </div>
                </div>
            @endif

            @if(!empty($result['ticket_history']))
                <div style="margin-top:18px;">
                    <h3 style="margin:0 0 10px;font-size:15px;color:#0f172a;">Lịch sử bảo hành / sửa chữa</h3>
                    <div style="border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
                        <table style="width:100%;border-collapse:collapse;font-size:13px;">
                            <thead style="background:#f8fafc;color:#475569;">
                                <tr>
                                    <th style="padding:10px 12px;text-align:left;">Mã phiếu</th>
                                    <th style="padding:10px 12px;text-align:left;">Loại</th>
                                    <th style="padding:10px 12px;text-align:left;">Trạng thái</th>
                                    <th style="padding:10px 12px;text-align:left;">Ngày tiếp nhận</th>
                                </tr>
                            </thead>
                            <tbody>
                                @foreach($result['ticket_history'] as $t)
                                    <tr style="border-top:1px solid #e2e8f0;">
                                        <td style="padding:10px 12px;font-weight:700;">{{ $t['ticket_code'] }}</td>
                                        <td style="padding:10px 12px;">{{ $t['type'] }}</td>
                                        <td style="padding:10px 12px;">{{ $t['status'] }}</td>
                                        <td style="padding:10px 12px;">{{ $t['created_at'] ? \Carbon\Carbon::parse($t['created_at'])->format('d/m/Y') : '—' }}</td>
                                    </tr>
                                @endforeach
                            </tbody>
                        </table>
                    </div>
                </div>
            @endif
        @endif
    </div>
</section>
@endsection
