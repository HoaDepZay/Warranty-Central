<?php
namespace Database\Seeders;
use Illuminate\Database\Seeder;
use App\Models\Part;
use App\Models\PartTransaction;
use App\Models\User;

class InventorySeeder extends Seeder
{
    public function run()
    {
        $admin = User::first();
        if (!$admin) return;

        Part::query()->delete();

        $p1 = Part::create(['sku' => 'CMP-1042', 'name' => 'Motherboard X-100', 'price' => 120.00, 'cost_price' => 90.00, 'stock' => 45, 'min_stock_level' => 10]);
        $p2 = Part::create(['sku' => 'CMP-8821', 'name' => 'Cooling Fan V2', 'price' => 15.50, 'cost_price' => 10.00, 'stock' => 5, 'min_stock_level' => 10]);
        $p3 = Part::create(['sku' => 'CMP-3390', 'name' => 'SSD 1TB NVMe', 'price' => 85.00, 'cost_price' => 60.00, 'stock' => 0, 'min_stock_level' => 5]);
        $p4 = Part::create(['sku' => 'CMP-1102', 'name' => 'DDR4 16GB RAM', 'price' => 45.00, 'cost_price' => 30.00, 'stock' => 89, 'min_stock_level' => 20]);

        PartTransaction::create(['part_id' => $p1->id, 'user_id' => $admin->id, 'type' => 'in', 'quantity' => 50, 'description' => 'Restock from supplier']);
        PartTransaction::create(['part_id' => $p2->id, 'user_id' => $admin->id, 'type' => 'out', 'quantity' => -1, 'description' => 'Used for repair']);
        PartTransaction::create(['part_id' => $p3->id, 'user_id' => $admin->id, 'type' => 'adjustment', 'quantity' => -5, 'description' => 'Damaged parts removed']);
    }
}
