<?php

namespace App\Http\Controllers\Inventory;

use App\Http\Controllers\Controller;
use App\Models\Part;
use App\Models\PartSerial;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PartSerialController extends Controller
{
    public function store(Request $request, Part $inventory)
    {
        abort_unless($inventory->is_serialized, 422, 'Mặt hàng này chưa bật quản lý serial.');
        $data = $request->validate([
            'warehouse_id' => ['required', 'exists:warehouses,id'],
            'serial_numbers' => ['required', 'array', 'min:1', 'max:100'],
            'serial_numbers.*' => ['required', 'string', 'max:255', 'distinct', 'unique:part_serials,serial_number'],
        ]);

        DB::transaction(function () use ($inventory, $data): void {
            $stock = (int) (DB::table('part_warehouse')->where('part_id', $inventory->id)
                ->where('warehouse_id', $data['warehouse_id'])->lockForUpdate()->value('stock') ?? 0);
            $available = PartSerial::query()->where('part_id', $inventory->id)->where('warehouse_id', $data['warehouse_id'])->where('status', 'available')->lockForUpdate()->count();
            if ($available + count($data['serial_numbers']) > $stock) {
                throw \Illuminate\Validation\ValidationException::withMessages(['serial_numbers' => "Số serial sẽ vượt số tồn ({$stock}). Hãy nhập kho số lượng hàng trước."]);
            }
            foreach ($data['serial_numbers'] as $serialNumber) {
                PartSerial::query()->create([
                    'part_id' => $inventory->id, 'warehouse_id' => $data['warehouse_id'],
                    'serial_number' => trim($serialNumber), 'status' => 'available',
                ]);
            }
        });

        return back()->with('success', 'Đã ghi nhận serial/IMEI vào kho.');
    }
}
