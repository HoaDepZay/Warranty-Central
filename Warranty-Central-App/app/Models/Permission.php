<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Permission extends Model
{
    protected $fillable = ['code', 'name', 'module', 'description'];

    public static function definitions(): array
    {
        return [
            // Phiếu bảo hành / Sửa chữa
            ['code' => 'tickets.view', 'module' => 'tickets', 'name' => 'Xem phiếu bảo hành / sửa chữa', 'description' => 'Xem danh sách và chi tiết phiếu bảo hành'],
            ['code' => 'tickets.create', 'module' => 'tickets', 'name' => 'Tạo phiếu tiếp nhận', 'description' => 'Tạo mới phiếu bảo hành / sửa chữa'],
            ['code' => 'tickets.update', 'module' => 'tickets', 'name' => 'Cập nhật phiếu', 'description' => 'Chỉnh sửa thông tin và ghi chú phiếu'],
            ['code' => 'tickets.assign', 'module' => 'tickets', 'name' => 'Phân công kỹ thuật viên', 'description' => 'Gán KTV xử lý và điều phối phiếu'],
            ['code' => 'tickets.complete', 'module' => 'tickets', 'name' => 'Hoàn thành / Trả máy', 'description' => 'Xác nhận hoàn tất và xuất linh kiện'],
            ['code' => 'tickets.delete', 'module' => 'tickets', 'name' => 'Xóa phiếu', 'description' => 'Xóa phiếu bảo hành khỏi hệ thống'],

            // Yêu cầu hỗ trợ khách hàng (Support Requests)
            ['code' => 'support_requests.view', 'module' => 'tickets', 'name' => 'Xem yêu cầu hỗ trợ khách hàng', 'description' => 'Xem danh sách yêu cầu hỗ trợ từ Website'],
            ['code' => 'support_requests.process', 'module' => 'tickets', 'name' => 'Xử lý & Phản hồi yêu cầu hỗ trợ', 'description' => 'Nhận xử lý, trả lời khách và chuyển sang phiếu sửa chữa'],

            // Lịch & Sửa chữa tại nhà
            ['code' => 'schedule.view_all', 'module' => 'schedule', 'name' => 'Xem lịch tất cả KTV', 'description' => 'Theo dõi lịch sửa chữa tại nhà toàn hệ thống'],
            ['code' => 'schedule.view_own', 'module' => 'schedule', 'name' => 'Xem lịch cá nhân', 'description' => 'Xem lịch hẹn được phân công của bản thân'],
            ['code' => 'schedule.assign', 'module' => 'schedule', 'name' => 'Điều phối lịch tại nhà', 'description' => 'Tạo và cập nhật lịch hẹn onsite'],

            // Bán lẻ & Đơn hàng
            ['code' => 'orders.view', 'module' => 'orders', 'name' => 'Xem đơn bán lẻ & Website', 'description' => 'Xem danh sách và chi tiết đơn hàng'],
            ['code' => 'orders.pos_create', 'module' => 'orders', 'name' => 'Tạo đơn bán tại quầy (POS)', 'description' => 'Bán hàng trực tiếp tại quầy POS'],
            ['code' => 'orders.website_process', 'module' => 'orders', 'name' => 'Xử lý đơn Website', 'description' => 'Cập nhật trạng thái chuẩn bị, giao hàng, hoàn tất'],
            ['code' => 'orders.payment_manage', 'module' => 'orders', 'name' => 'Quản lý thanh toán & Đặt cọc', 'description' => 'Xác nhận đặt cọc, thu tiền và hoàn tiền'],
            ['code' => 'orders.cancel', 'module' => 'orders', 'name' => 'Hủy đơn hàng', 'description' => 'Hủy đơn và hoàn tồn kho'],

            // Kho & Sản phẩm
            ['code' => 'inventory.view', 'module' => 'inventory', 'name' => 'Xem kho & Sản phẩm', 'description' => 'Xem tồn kho, sản phẩm và biến thể'],
            ['code' => 'inventory.create', 'module' => 'inventory', 'name' => 'Thêm sản phẩm / linh kiện', 'description' => 'Tạo mới sản phẩm và biến thể'],
            ['code' => 'inventory.update', 'module' => 'inventory', 'name' => 'Cập nhật sản phẩm', 'description' => 'Sửa giá, thông số và hình ảnh'],
            ['code' => 'inventory.adjust_stock', 'module' => 'inventory', 'name' => 'Nhập / Xuất / Điều chỉnh kho', 'description' => 'Điều chỉnh số lượng tồn kho'],
            ['code' => 'inventory.transfer', 'module' => 'inventory', 'name' => 'Chuyển kho hàng loạt', 'description' => 'Tạo phiếu điều chuyển giữa các kho'],
            ['code' => 'inventory.delete', 'module' => 'inventory', 'name' => 'Xóa sản phẩm', 'description' => 'Xóa sản phẩm khỏi danh mục'],

            // Bảo hành Serial/IMEI
            ['code' => 'warranty_serials.view', 'module' => 'warranty_serials', 'name' => 'Xem bảo hành Serial/IMEI', 'description' => 'Tra cứu danh sách Serial bảo hành'],
            ['code' => 'warranty_serials.create', 'module' => 'warranty_serials', 'name' => 'Kích hoạt Serial bảo hành', 'description' => 'Gán Serial khi xuất kho đơn hàng'],
            ['code' => 'warranty_serials.delete', 'module' => 'warranty_serials', 'name' => 'Hủy / Xóa Serial bảo hành', 'description' => 'Thu hồi hoặc xóa bản ghi Serial'],

            // Khách hàng
            ['code' => 'customers.view', 'module' => 'customers', 'name' => 'Xem khách hàng', 'description' => 'Xem hồ sơ và lịch sử khách hàng'],
            ['code' => 'customers.create', 'module' => 'customers', 'name' => 'Thêm khách hàng', 'description' => 'Tạo mới hồ sơ khách hàng'],
            ['code' => 'customers.update', 'module' => 'customers', 'name' => 'Cập nhật khách hàng', 'description' => 'Sửa thông tin liên hệ khách hàng'],
            ['code' => 'customers.delete', 'module' => 'customers', 'name' => 'Xóa khách hàng', 'description' => 'Xóa khách hàng khỏi hệ thống'],

            // Lương & Hoa hồng
            ['code' => 'commissions.view_own', 'module' => 'commissions', 'name' => 'Xem hoa hồng cá nhân', 'description' => 'Xem thống kê hoa hồng của bản thân'],
            ['code' => 'commissions.view_all', 'module' => 'commissions', 'name' => 'Xem lương & hoa hồng toàn bộ', 'description' => 'Xem bảng lương và hoa hồng mọi nhân viên'],
            ['code' => 'commissions.pay', 'module' => 'commissions', 'name' => 'Quyết toán chi trả hoa hồng', 'description' => 'Xác nhận đã chi trả hoa hồng cho KTV'],

            // Hệ thống & Nhân sự
            ['code' => 'staff.manage', 'module' => 'system', 'name' => 'Quản lý nhân sự', 'description' => 'Thêm, sửa, khóa tài khoản nhân viên'],
            ['code' => 'permissions.grant', 'module' => 'system', 'name' => 'Phân quyền nhân sự', 'description' => 'Cấp và thu hồi quyền cho nhân viên'],
            ['code' => 'storefront.settings', 'module' => 'system', 'name' => 'Cấu hình cửa hàng & SePay', 'description' => 'Cài đặt kho online, ngân hàng, Webhook SePay'],
        ];
    }

    public static function syncDefinitions(): void
    {
        foreach (static::definitions() as $def) {
            static::query()->updateOrCreate(
                ['code' => $def['code']],
                ['name' => $def['name'], 'module' => $def['module'], 'description' => $def['description']]
            );
        }
    }
}
