<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Customer;
use App\Models\Ticket;
use App\Models\Part;
use App\Models\Warehouse;
use App\Models\Brand;
use App\Models\Category;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Carbon\Carbon;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Tạo Users (Các Roles)
        $admin = User::firstOrCreate(
            ['email' => 'dangquanghoa206@gmail.com'],
            ['name' => 'Admin System', 'password' => Hash::make('Admin123*'), 'role' => 'admin', 'status' => 'active']
        );

        $manager = User::firstOrCreate(
            ['email' => 'manager@test.com'],
            ['name' => 'Quản lý Kho', 'password' => Hash::make('password'), 'role' => 'manager', 'status' => 'active']
        );

        $receptionist = User::firstOrCreate(
            ['email' => 'letan@test.com'],
            ['name' => 'Lễ Tân', 'password' => Hash::make('password'), 'role' => 'receptionist', 'status' => 'active']
        );

        $tech1 = User::firstOrCreate(
            ['email' => 'tech1@test.com'],
            ['name' => 'Kỹ thuật viên 1', 'password' => Hash::make('password'), 'role' => 'technician', 'status' => 'active']
        );

        $tech2 = User::firstOrCreate(
            ['email' => 'tech2@test.com'],
            ['name' => 'Kỹ thuật viên 2', 'password' => Hash::make('password'), 'role' => 'technician', 'status' => 'active']
        );

        // 2. Tạo Customers
        $customers = [];
        for ($i = 1; $i <= 10; $i++) {
            $customers[] = Customer::firstOrCreate(
                ['phone' => '090' . rand(1000000, 9999999)],
                [
                    'name' => 'Khách hàng ' . $i,
                    'email' => 'khachhang'.$i.'@gmail.com',
                    'address' => 'Quận ' . rand(1, 12) . ', TP. HCM'
                ]
            );
        }

        // 3. Tạo Brands & Categories
        $brandApple = Brand::firstOrCreate(['name' => 'Apple']);
        $brandSamsung = Brand::firstOrCreate(['name' => 'Samsung']);
        $brandAsus = Brand::firstOrCreate(['name' => 'ASUS']);

        $catScreen = Category::firstOrCreate(['name' => 'Màn hình']);
        $catBattery = Category::firstOrCreate(['name' => 'Pin']);
        $catBoard = Category::firstOrCreate(['name' => 'Bo mạch chủ']);

        // 4. Tạo Warehouses
        $mainWarehouse = Warehouse::firstOrCreate(
            ['name' => 'Kho Tổng TP.HCM'],
            ['location' => 'Quận 1, TP. HCM', ]
        );
        $branchWarehouse = Warehouse::firstOrCreate(
            ['name' => 'Kho Chi Nhánh'],
            ['location' => 'Quận 7, TP. HCM', ]
        );

        // 5. Tạo Parts (Linh kiện)
        $partsData = [
            ['sku' => 'IP13-SCR', 'name' => 'Màn hình iPhone 13 Pro', 'brand_id' => $brandApple->id, 'category_id' => $catScreen->id, 'price' => 3000000, 'cost_price' => 2500000, 'min_stock_level' => 5],
            ['sku' => 'SS-S23-BAT', 'name' => 'Pin Samsung Galaxy S23', 'brand_id' => $brandSamsung->id, 'category_id' => $catBattery->id, 'price' => 500000, 'cost_price' => 350000, 'min_stock_level' => 10],
            ['sku' => 'AS-MB-ROG', 'name' => 'Mainboard ASUS ROG Strix', 'brand_id' => $brandAsus->id, 'category_id' => $catBoard->id, 'price' => 4500000, 'cost_price' => 4000000, 'min_stock_level' => 2],
        ];

        $parts = [];
        foreach ($partsData as $data) {
            $part = Part::firstOrCreate(['sku' => $data['sku']], $data);
            $part->warehouses()->syncWithoutDetaching([
                $mainWarehouse->id => ['stock' => 50],
                $branchWarehouse->id => ['stock' => 20]
            ]);
            $parts[] = $part;
        }

        // 6. Tạo Tickets (Đơn bảo hành)
        $statuses = ['pending', 'repairing', 'waiting_for_parts', 'completed', 'cancelled'];
        
        for ($i = 1; $i <= 15; $i++) {
            $status = $statuses[array_rand($statuses)];
            $customer = $customers[array_rand($customers)];
            
            $ticket = Ticket::firstOrCreate(
                ['ticket_code' => 'TCK-2026-' . str_pad($i, 4, '0', STR_PAD_LEFT)],
                [
                    'customer_id' => $customer->id,
                    'device_name' => 'Thiết bị cần sửa ' . $i,
                    'device_serial' => 'SN-9988' . $i,
                    'issue_description' => 'Mô tả lỗi của thiết bị ' . $i,
                    'status' => $status,
                    'estimated_cost' => rand(1, 10) * 100000,
                    'created_at' => Carbon::now()->subDays(rand(1, 30))
                ]
            );

            if ($status != 'pending') {
                $techId = rand(0, 1) ? $tech1->id : $tech2->id;
                $ticket->users()->syncWithoutDetaching([
                    $techId 
                ]);
            }

            if ($status == 'repairing' || $status == 'completed') {
                $part = $parts[array_rand($parts)];
                $ticket->parts()->syncWithoutDetaching([
                    $part->id => ['quantity' => 1, 'price' => $part->price, 'created_at' => now(), 'updated_at' => now()]
                ]);
            }
        }
    }
}
