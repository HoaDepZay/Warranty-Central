<?php
namespace Database\Seeders;
use Illuminate\Database\Seeder;
use App\Models\Part;
use App\Models\PartTransaction;
use App\Models\User;
use App\Models\Warehouse;

class InventorySeeder extends Seeder
{
    public function run()
    {
        $admin = User::first();
        if (!$admin) return;

        Part::query()->delete();
        Warehouse::query()->delete();

        $w1 = Warehouse::create(['name' => 'Main Warehouse', 'location' => 'District 1, HCMC']);
        $w2 = Warehouse::create(['name' => 'Branch A', 'location' => 'District 7, HCMC']);

        $p1 = Part::create(['sku' => 'CMP-1042', 'name' => 'Motherboard X-100', 'brand' => 'ASUS', 'price' => 120.00, 'cost_price' => 90.00, 'min_stock_level' => 10]);
        $p2 = Part::create(['sku' => 'CMP-8821', 'name' => 'Cooling Fan V2', 'brand' => 'CoolerMaster', 'price' => 15.50, 'cost_price' => 10.00, 'min_stock_level' => 10]);
        $p3 = Part::create(['sku' => 'CMP-3390', 'name' => 'SSD 1TB NVMe', 'brand' => 'Samsung', 'price' => 85.00, 'cost_price' => 60.00, 'min_stock_level' => 5]);
        $p4 = Part::create(['sku' => 'CMP-1102', 'name' => 'DDR4 16GB RAM', 'brand' => 'Corsair', 'price' => 45.00, 'cost_price' => 30.00, 'min_stock_level' => 20]);

        $p1->warehouses()->attach($w1->id, ['stock' => 35]);
        $p1->warehouses()->attach($w2->id, ['stock' => 10]);

        $p2->warehouses()->attach($w1->id, ['stock' => 5]);
        
        $p4->warehouses()->attach($w1->id, ['stock' => 50]);
        $p4->warehouses()->attach($w2->id, ['stock' => 39]);

        PartTransaction::create(['part_id' => $p1->id, 'warehouse_id' => $w1->id, 'user_id' => $admin->id, 'type' => 'in', 'quantity' => 50, 'description' => 'Restock from supplier']);
        PartTransaction::create(['part_id' => $p2->id, 'warehouse_id' => $w1->id, 'user_id' => $admin->id, 'type' => 'out', 'quantity' => -1, 'description' => 'Used for repair']);
        PartTransaction::create(['part_id' => $p1->id, 'warehouse_id' => $w1->id, 'to_warehouse_id' => $w2->id, 'user_id' => $admin->id, 'type' => 'transfer', 'quantity' => 10, 'description' => 'Transfer to Branch A']);
    }
}
