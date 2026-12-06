<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Part;
use App\Models\PartImage;
use App\Models\PartSerial;
use App\Models\StorefrontSetting;
use App\Models\Supplier;
use App\Models\Unit;
use App\Models\Warehouse;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

class StorefrontCatalogSeeder extends Seeder
{
    public function run(): void
    {
        $warehouse = Warehouse::query()->firstOrCreate(
            ['id' => 1],
            ['name' => 'Kho Tổng TP.HCM', 'location' => 'TP. Hồ Chí Minh']
        );

        $settings = StorefrontSetting::query()->first();
        if (! $settings) {
            $settings = StorefrontSetting::query()->create([
                'online_warehouse_id' => $warehouse->id,
                'shipping_fee' => 30000,
                'return_window_days' => 7,
                'bank_name' => 'Vietcombank',
                'bank_account_name' => 'WARRANTY CENTRAL CO., LTD',
                'bank_account_number' => '1029384756',
            ]);
        } elseif (! $settings->online_warehouse_id) {
            $settings->update(['online_warehouse_id' => $warehouse->id]);
        }

        $warehouseId = $settings->online_warehouse_id ?: $warehouse->id;

        $brands = collect([
            'Apple' => 'Thương hiệu công nghệ cao cấp từ Hoa Kỳ',
            'Samsung' => 'Tập đoàn điện tử hàng đầu Hàn Quốc',
            'Xiaomi' => 'Thiết bị thông minh & di động hiệu năng cao',
            'ASUS' => 'Laptop, PC Gaming và linh kiện phần cứng hàng đầu',
            'Dell' => 'Máy tính xách tay & PC doanh nghiệp bền bỉ',
            'Kingston' => 'Bộ nhớ RAM & giải pháp lưu trữ chuyên nghiệp',
        ])->mapWithKeys(fn ($desc, $name) => [
            $name => Brand::query()->firstOrCreate(['name' => $name], ['description' => $desc])->id,
        ]);

        $categories = collect([
            'Điện thoại' => 'Smartphone chính hãng bảo hành theo IMEI',
            'Laptop' => 'Máy tính xách tay văn phòng, đồ họa & gaming',
            'PC để bàn' => 'Máy tính để bàn đồng bộ & PC Gaming lắp sẵn',
            'Card màn hình (VGA)' => 'Card đồ họa rời cho PC Gaming & Workstation',
            'Bo mạch chủ' => 'Mainboard nền tảng Intel & AMD',
            'Ổ cứng SSD' => 'Ổ cứng thể rắn NVMe tốc độ cao',
            'RAM PC' => 'Bộ nhớ trong DDR4 / DDR5 cho máy tính bàn',
        ])->mapWithKeys(fn ($desc, $name) => [
            $name => Category::query()->firstOrCreate(['name' => $name], ['description' => $desc])->id,
        ]);

        $units = [
            'Chiếc' => Unit::query()->firstOrCreate(['name' => 'Chiếc'], ['short_name' => 'chiếc'])->id,
            'Bộ' => Unit::query()->firstOrCreate(['name' => 'Bộ'], ['short_name' => 'bộ'])->id,
            'Thanh' => Unit::query()->firstOrCreate(['name' => 'Thanh'], ['short_name' => 'thanh'])->id,
        ];

        $supplierId = Supplier::query()->firstOrCreate(
            ['name' => 'FPT Synnex Việt Nam'],
            [
                'contact_name' => 'Phòng Kinh Doanh Dự Án',
                'phone' => '02873008899',
                'email' => 'sales@synnexfpt.vn',
                'address' => 'Quận 1, TP. Hồ Chí Minh',
            ]
        )->id;

        $catalog = [
            // === ĐIỆN THOẠI ===
            [
                'sku' => 'APL-IP15PM-256',
                'source_image_url' => 'https://cdsassets.apple.com/live/7WUAS350/images/tech-specs/iphone-15-pro-max.png',
                'name' => 'iPhone 15 Pro Max 256GB Titan Tự Nhiên',
                'brand' => 'Apple',
                'category' => 'Điện thoại',
                'unit' => 'Chiếc',
                'item_type' => 'device',
                'is_serialized' => true,
                'is_repairable' => true,
                'warranty_months' => 12,
                'price' => 32990000,
                'cost_price' => 29500000,
                'stock' => 6,
                'visual' => 'phone',
                'accent' => [110, 114, 120],
                'description' => 'iPhone 15 Pro Max khung viền Titan cấp hàng không, chip A17 Pro 3nm, camera Telephoto 5x và cổng USB-C. Bảo hành chính hãng 12 tháng theo IMEI tại Warranty Central.',
                'specifications' => [
                    'Màn hình' => '6.7" Super Retina XDR OLED 120Hz',
                    'Chip xử lý' => 'Apple A17 Pro (3nm)',
                    'RAM / Bộ nhớ' => '8GB / 256GB',
                    'Camera sau' => '48MP + 12MP + 12MP (Zoom quang 5x)',
                    'Pin & Sạc' => '4422 mAh, USB-C, MagSafe',
                    'Bảo hành' => '12 tháng chính hãng theo IMEI',
                ],
            ],
            [
                'sku' => 'SAM-S24U-256',
                'source_image_url' => 'https://www.mobiledokan.com/media/samsung-galaxy-s24-ultra-titanium-gray-official-image.webp',
                'name' => 'Samsung Galaxy S24 Ultra 5G 256GB Xám Titan',
                'brand' => 'Samsung',
                'category' => 'Điện thoại',
                'unit' => 'Chiếc',
                'item_type' => 'device',
                'is_serialized' => true,
                'is_repairable' => true,
                'warranty_months' => 12,
                'price' => 29490000,
                'cost_price' => 26000000,
                'stock' => 6,
                'visual' => 'phone',
                'accent' => [55, 65, 81],
                'description' => 'Flagship Galaxy S24 Ultra tích hợp bút S-Pen, khung Titan siêu bền, Galaxy AI và camera 200MP. Kích hoạt bảo hành điện tử ngay khi giao hàng.',
                'specifications' => [
                    'Màn hình' => '6.8" Dynamic AMOLED 2X QHD+ 120Hz',
                    'Chip xử lý' => 'Snapdragon 8 Gen 3 for Galaxy',
                    'RAM / Bộ nhớ' => '12GB / 256GB',
                    'Camera sau' => '200MP + 50MP + 12MP + 10MP',
                    'Pin & Sạc' => '5000 mAh, Sạc nhanh 45W',
                    'Bảo hành' => '12 tháng chính hãng theo IMEI',
                ],
            ],
            [
                'sku' => 'XIA-14-256',
                'source_image_url' => 'https://www.mobiledokan.com/media/xiaomi-14-matte-black-official-image.webp',
                'name' => 'Xiaomi 14 5G 12GB/256GB Đen Chính Hãng',
                'brand' => 'Xiaomi',
                'category' => 'Điện thoại',
                'unit' => 'Chiếc',
                'item_type' => 'device',
                'is_serialized' => true,
                'is_repairable' => true,
                'warranty_months' => 18,
                'price' => 19990000,
                'cost_price' => 17200000,
                'stock' => 8,
                'visual' => 'phone',
                'accent' => [30, 41, 59],
                'description' => 'Xiaomi 14 5G nhỏ gọn cao cấp với ống kính Leica Summilux, Snapdragon 8 Gen 3 và sạc siêu nhanh HyperCharge 90W. Bảo hành 18 tháng.',
                'specifications' => [
                    'Màn hình' => '6.36" LTPO OLED 1.5K 120Hz',
                    'Chip xử lý' => 'Snapdragon 8 Gen 3',
                    'RAM / Bộ nhớ' => '12GB / 256GB',
                    'Camera' => 'Leica 50MP + 50MP + 50MP',
                    'Pin & Sạc' => '4610 mAh, Sạc nhanh 90W',
                    'Bảo hành' => '18 tháng chính hãng theo IMEI',
                ],
            ],

            // === LAPTOP / MÁY TÍNH ===
            [
                'sku' => 'APL-MBP14-M3',
                'source_image_url' => 'https://cdsassets.apple.com/live/7WUAS350/images/tech-specs/macbook-pro-14-inch-m3-pro-or-m3.png',
                'name' => 'MacBook Pro 14 inch M3 16GB/512GB Space Black',
                'brand' => 'Apple',
                'category' => 'Laptop',
                'unit' => 'Chiếc',
                'item_type' => 'device',
                'is_serialized' => true,
                'is_repairable' => true,
                'warranty_months' => 12,
                'price' => 42990000,
                'cost_price' => 38800000,
                'stock' => 5,
                'visual' => 'laptop',
                'accent' => [24, 24, 27],
                'description' => 'MacBook Pro 14 inch chip Apple M3 mạnh mẽ, màn hình Liquid Retina XDR 120Hz, thời lượng pin lên đến 22 giờ. Hỗ trợ kiểm tra & bảo hành chính hãng theo Serial.',
                'specifications' => [
                    'CPU' => 'Apple M3 (8-core CPU, 10-core GPU)',
                    'RAM' => '16GB Unified Memory',
                    'Ổ cứng' => '512GB SSD NVMe',
                    'Màn hình' => '14.2" Liquid Retina XDR (3024x1964) 120Hz',
                    'Trọng lượng' => '1.55 kg',
                    'Bảo hành' => '12 tháng chính hãng theo Serial',
                ],
            ],
            [
                'sku' => 'ASU-ROG-G16',
                'source_image_url' => 'https://dlcdnwebimgs.asus.com/files/media/601ee339-f392-4b62-87c3-972107bda726/v1/img/kv/pd-front.png',
                'name' => 'Laptop ASUS ROG Strix G16 i7-13650HX / RTX 4060',
                'brand' => 'ASUS',
                'category' => 'Laptop',
                'unit' => 'Chiếc',
                'item_type' => 'device',
                'is_serialized' => true,
                'is_repairable' => true,
                'warranty_months' => 24,
                'price' => 35990000,
                'cost_price' => 32000000,
                'stock' => 5,
                'visual' => 'laptop',
                'accent' => [220, 38, 38],
                'description' => 'Laptop Gaming & Đồ họa hiệu năng cao với Intel Core i7 Gen 13 HX, GPU RTX 4060 8GB và hệ thống tản nhiệt 3 quạt. Bảo hành tận nơi 24 tháng.',
                'specifications' => [
                    'CPU' => 'Intel Core i7-13650HX (14 nhân 20 luồng)',
                    'GPU' => 'NVIDIA GeForce RTX 4060 8GB GDDR6',
                    'RAM' => '16GB DDR5 4800MHz',
                    'Ổ cứng' => '512GB PCIe 4.0 NVMe SSD',
                    'Màn hình' => '16" FHD+ 165Hz 100% sRGB',
                    'Bảo hành' => '24 tháng chính hãng theo Serial',
                ],
            ],
            [
                'sku' => 'DEL-XPS13-9340',
                'source_image_url' => 'https://i.dell.com/is/image/DellContent/content/dam/ss2/product-images/dell-client-products/notebooks/xps-notebooks/13-9340/media-gallery/silver/touch/notebook-xps-13-9340-t-sl-gallery-2.psd?fmt=png-alpha&pscan=auto&scl=1&hei=600&wid=1000&qlt=100,1&resMode=sharp2&chrss=full',
                'name' => 'Laptop Dell XPS 13 9340 Core Ultra 7 / 16GB / 512GB',
                'brand' => 'Dell',
                'category' => 'Laptop',
                'unit' => 'Chiếc',
                'item_type' => 'device',
                'is_serialized' => true,
                'is_repairable' => true,
                'warranty_months' => 12,
                'price' => 38500000,
                'cost_price' => 34500000,
                'stock' => 4,
                'visual' => 'laptop',
                'accent' => [37, 99, 235],
                'description' => 'Ultrabook doanh nhân cao cấp Dell XPS 13 vỏ nhôm CNC nguyên khối siêu mỏng nhẹ 1.19kg, trang bị chip Intel Core Ultra 7 tích hợp NPU AI.',
                'specifications' => [
                    'CPU' => 'Intel Core Ultra 7 155H',
                    'RAM' => '16GB LPDDR5x 7467MHz',
                    'Ổ cứng' => '512GB M.2 PCIe NVMe SSD',
                    'Màn hình' => '13.4" FHD+ InfinityEdge 120Hz',
                    'Trọng lượng' => '1.19 kg',
                    'Bảo hành' => '12 tháng Dell ProSupport theo Service Tag',
                ],
            ],

            // === PC ĐỂ BÀN ===
            [
                'sku' => 'WPC-GM-4070S',
                'source_image_url' => 'https://dlcdnwebimgs.asus.com/gain/41D9E772-EAAC-47AE-B0B9-AA26251A9623/w1000/h732',
                'name' => 'PC Gaming WarrantyPro RTX 4070 Super (i7-14700K / 32GB)',
                'brand' => 'ASUS',
                'category' => 'PC để bàn',
                'unit' => 'Bộ',
                'item_type' => 'device',
                'is_serialized' => true,
                'is_repairable' => true,
                'warranty_months' => 36,
                'price' => 45900000,
                'cost_price' => 40500000,
                'stock' => 4,
                'visual' => 'pc',
                'accent' => [14, 165, 233],
                'description' => 'Bộ PC Gaming & Render chuyên nghiệp lắp ráp chuẩn kỹ thuật tại Warranty Central, quản lý bảo hành toàn bộ máy 36 tháng và hỗ trợ sửa chữa tận nhà.',
                'specifications' => [
                    'CPU' => 'Intel Core i7-14700K (20 nhân 28 luồng)',
                    'Mainboard' => 'ASUS ROG Strix B760-F Gaming WiFi',
                    'VGA' => 'ASUS TUF RTX 4070 Super 12GB OC',
                    'RAM' => '32GB DDR5 5600MHz',
                    'SSD' => '1TB Samsung 990 Pro NVMe',
                    'Bảo hành' => '36 tháng đồng bộ & hỗ trợ tại nhà',
                ],
            ],
            [
                'sku' => 'WPC-OF-13400',
                'source_image_url' => 'https://i.dell.com/assetlink/img/global/desktop-pro-qcm1250-micro-black-gallery-1-dl11avy1-original.png?fmt=png-alpha&pscan=auto&scl=1&hei=804&wid=560&qlt=100,0&resMode=sharp2&size=560,804',
                'name' => 'PC Văn Phòng ProDesk Core i5-13400 (16GB / 512GB)',
                'brand' => 'Dell',
                'category' => 'PC để bàn',
                'unit' => 'Bộ',
                'item_type' => 'device',
                'is_serialized' => true,
                'is_repairable' => true,
                'warranty_months' => 24,
                'price' => 13490000,
                'cost_price' => 11200000,
                'stock' => 7,
                'visual' => 'pc',
                'accent' => [22, 163, 74],
                'description' => 'Bộ máy tính để bàn tối ưu cho văn phòng, kế toán và doanh nghiệp. Vận hành êm ái, tiết kiệm điện, bảo hành chính hãng 24 tháng.',
                'specifications' => [
                    'CPU' => 'Intel Core i5-13400 (10 nhân 16 luồng)',
                    'RAM' => '16GB DDR4 3200MHz',
                    'Ổ cứng' => '512GB NVMe PCIe Gen 4',
                    'Nguồn' => '550W 80 Plus Bronze',
                    'Kết nối' => 'WiFi 6 + LAN Gigabit + HDMI/DP',
                    'Bảo hành' => '24 tháng theo Serial máy',
                ],
            ],

            // === LINH KIỆN PC ===
            [
                'sku' => 'ASU-VGA-4070',
                'source_image_url' => 'https://dlcdnwebimgs.asus.com/gain/c9b4d87a-1925-473d-aefe-cefdb25b0c6d/w800',
                'name' => 'Card màn hình ASUS TUF Gaming RTX 4070 12GB OC',
                'brand' => 'ASUS',
                'category' => 'Card màn hình (VGA)',
                'unit' => 'Chiếc',
                'item_type' => 'component',
                'is_serialized' => true,
                'is_repairable' => true,
                'warranty_months' => 36,
                'price' => 17990000,
                'cost_price' => 15800000,
                'stock' => 6,
                'visual' => 'vga',
                'accent' => [234, 88, 12],
                'description' => 'Card đồ họa ASUS TUF Gaming RTX 4070 12GB GDDR6X với 3 quạt Axial-tech tản nhiệt mát mẻ, hỗ trợ DLSS 3. Bảo hành 36 tháng theo Serial.',
                'specifications' => [
                    'GPU' => 'NVIDIA GeForce RTX 4070',
                    'VRAM' => '12GB GDDR6X (192-bit)',
                    'Chuẩn giao tiếp' => 'PCIe 4.0 x16',
                    'Cổng xuất hình' => '3x DisplayPort 1.4a, 1x HDMI 2.1a',
                    'Nguồn đề xuất' => '650W trở lên',
                    'Bảo hành' => '36 tháng chính hãng theo Serial',
                ],
            ],
            [
                'sku' => 'ASU-MB-B760F',
                'source_image_url' => 'https://dlcdnwebimgs.asus.com/files/media/53D30A49-0B79-48F2-AD43-DEB7F954AE2B/v1/img/kv/ROG-Strix-B760-F-Gaming.png',
                'name' => 'Bo mạch chủ ASUS ROG Strix B760-F Gaming WiFi DDR5',
                'brand' => 'ASUS',
                'category' => 'Bo mạch chủ',
                'unit' => 'Chiếc',
                'item_type' => 'component',
                'is_serialized' => true,
                'is_repairable' => true,
                'warranty_months' => 36,
                'price' => 5890000,
                'cost_price' => 5050000,
                'stock' => 8,
                'visual' => 'mainboard',
                'accent' => [185, 28, 28],
                'description' => 'Mainboard Socket LGA 1700 hỗ trợ Intel Core Gen 12/13/14, RAM DDR5, 3 khe M.2 PCIe 4.0 và WiFi 6E tích hợp.',
                'specifications' => [
                    'Socket' => 'LGA 1700 (Intel Gen 12 / 13 / 14)',
                    'Kích thước' => 'ATX',
                    'Hỗ trợ RAM' => '4 khe DDR5 tối đa 192GB',
                    'Khe M.2' => '3x M.2 PCIe 4.0',
                    'Mạng' => 'Intel 2.5Gb Ethernet + WiFi 6E',
                    'Bảo hành' => '36 tháng theo Serial',
                ],
            ],
            [
                'sku' => 'SAM-SSD-990P1T',
                'source_image_url' => 'https://images.samsung.com/is/image/samsung/p6pim/sg/mz-v9p1t0bw/gallery/sg-990pro-nvme-m2-ssd-mz-v9p1t0bw-533720687?$1164_776_PNG$',
                'name' => 'Ổ cứng SSD Samsung 990 Pro 1TB NVMe M.2 PCIe 4.0',
                'brand' => 'Samsung',
                'category' => 'Ổ cứng SSD',
                'unit' => 'Chiếc',
                'item_type' => 'component',
                'is_serialized' => true,
                'is_repairable' => true,
                'warranty_months' => 60,
                'price' => 3290000,
                'cost_price' => 2750000,
                'stock' => 10,
                'visual' => 'ssd',
                'accent' => [29, 78, 216],
                'description' => 'SSD NVMe PCIe Gen 4 hiệu năng hàng đầu với tốc độ đọc lên đến 7450 MB/s, phù hợp nâng cấp PC & Laptop Gaming. Bảo hành 60 tháng.',
                'specifications' => [
                    'Dung lượng' => '1TB',
                    'Chuẩn giao tiếp' => 'M.2 2280 PCIe Gen 4.0 x4 NVMe 2.0',
                    'Tốc độ đọc/ghi' => '7.450 MB/s / 6.900 MB/s',
                    'Độ bền (TBW)' => '600 TBW',
                    'Bảo hành' => '60 tháng theo Serial',
                ],
            ],
            [
                'sku' => 'KIN-RAM-32GD5',
                'source_image_url' => 'https://media.kingston.com/kingston/product/FURY_Beast_Black_RGB_DDR5_1-sm.jpg',
                'name' => 'RAM Kingston Fury Beast 32GB (2x16GB) DDR5 5600MHz',
                'brand' => 'Kingston',
                'category' => 'RAM PC',
                'unit' => 'Bộ',
                'item_type' => 'component',
                'is_serialized' => false,
                'is_repairable' => true,
                'warranty_months' => 36,
                'price' => 2890000,
                'cost_price' => 2400000,
                'stock' => 12,
                'visual' => 'ram',
                'accent' => [15, 23, 42],
                'description' => 'Kit RAM DDR5 hiệu năng cao hỗ trợ Intel XMP 3.0 & AMD EXPO, tản nhiệt nhôm mỏng gọn dễ lắp đặt mọi cấu hình PC.',
                'specifications' => [
                    'Dung lượng' => '32GB (2 x 16GB)',
                    'Chuẩn RAM' => 'DDR5',
                    'Bus' => '5600 MHz (CL36)',
                    'Điện áp' => '1.25V',
                    'Bảo hành' => '36 tháng chính hãng',
                ],
            ],
        ];

        $uploadedCount = 0;

        foreach ($catalog as $item) {
            $part = Part::withTrashed()->updateOrCreate(
                ['sku' => $item['sku']],
                [
                    'name' => $item['name'],
                    'brand_id' => $brands[$item['brand']],
                    'category_id' => $categories[$item['category']],
                    'unit_id' => $units[$item['unit']],
                    'supplier_id' => $supplierId,
                    'is_active' => true,
                    'is_published' => true,
                    'item_type' => $item['item_type'],
                    'is_sellable' => true,
                    'is_repairable' => $item['is_repairable'],
                    'is_serialized' => $item['is_serialized'],
                    'warranty_months' => $item['warranty_months'],
                    'description' => $item['description'],
                    'specifications' => $item['specifications'],
                    'price' => $item['price'],
                    'cost_price' => $item['cost_price'],
                    'min_stock_level' => 2,
                    'deleted_at' => null,
                ]
            );

            // 1. Tải ảnh thật từ hãng (fallback về ảnh GD nếu mạng lỗi) và upload lên MinIO
            [$imageBinary, $contentType, $ext, $isReal] = $this->fetchRealOrFallbackImage($item);
            $objectKey = 'products/real/' . strtolower($item['sku']) . '.' . $ext;
            $publicUrl = $this->uploadToMinio($objectKey, $imageBinary, $contentType);
            if (! $isReal) {
                $this->command?->warn("Used fallback GD for {$item['sku']}");
            }
            if ($publicUrl) {
                $uploadedCount++;
                PartImage::query()->where('part_id', $part->id)->delete();
                PartImage::query()->create([
                    'part_id' => $part->id,
                    'image_url' => $publicUrl,
                    'is_primary' => true,
                ]);
            }

            // 2. Cập nhật tồn kho ở kho online
            DB::table('part_warehouse')->updateOrInsert(
                ['part_id' => $part->id, 'warehouse_id' => $warehouseId],
                [
                    'stock' => $item['stock'],
                    'rack_location' => 'KE-' . strtoupper(substr($item['visual'], 0, 2)) . '-01',
                    'min_stock_level' => 2,
                    'updated_at' => now(),
                    'created_at' => now(),
                ]
            );

            // 3. Nếu quản lý theo Serial/IMEI, tạo sẵn số lượng Serial khả dụng khớp với tồn kho
            if ($item['is_serialized']) {
                $existingAvailable = PartSerial::query()
                    ->where('part_id', $part->id)
                    ->where('warehouse_id', $warehouseId)
                    ->where('status', 'available')
                    ->count();

                for ($i = $existingAvailable + 1; $i <= $item['stock']; $i++) {
                    $serialCode = 'SN-' . $item['sku'] . '-' . str_pad((string) $i, 3, '0', STR_PAD_LEFT);
                    PartSerial::query()->firstOrCreate(
                        ['serial_number' => $serialCode],
                        [
                            'part_id' => $part->id,
                            'warehouse_id' => $warehouseId,
                            'status' => 'available',
                            'supplier_id' => $supplierId,
                        ]
                    );
                }
            }
        }

        $this->command?->info("Seeded " . count($catalog) . " products, uploaded {$uploadedCount} real images to MinIO.");
    }

    private function fetchRealOrFallbackImage(array $item): array
    {
        $url = $item['source_image_url'] ?? null;
        if ($url) {
            try {
                $resp = Http::withHeaders([
                    'User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
                    'Accept' => 'image/avif,image/webp,image/png,image/jpeg,image/*,*/*;q=0.8',
                ])->timeout(20)->get($url);

                if ($resp->successful() && strlen($resp->body()) > 2048) {
                    $body = $resp->body();
                    $info = @getimagesizefromstring($body);
                    if ($info && ! empty($info['mime'])) {
                        $mime = $info['mime'];
                        $ext = match ($mime) {
                            'image/jpeg' => 'jpg',
                            'image/webp' => 'webp',
                            default => 'png',
                        };
                        return [$body, $mime, $ext, true];
                    }
                }
            } catch (\Throwable $e) {
                $this->command?->warn("Fallback GD for {$item['sku']}: " . $e->getMessage());
            }
        }

        $png = $this->renderProductPng(
            $item['visual'],
            $item['brand'],
            $item['category'],
            $item['sku'],
            $item['accent']
        );
        return [$png, 'image/png', 'png', false];
    }

    private function uploadToMinio(string $objectKey, string $content, string $contentType): ?string
    {
        $endpoint = rtrim((string) env('AWS_ENDPOINT', ''), '/');
        $bucket = (string) env('AWS_BUCKET', 'warranty-central');
        $accessKey = (string) env('AWS_ACCESS_KEY_ID', '');
        $secretKey = (string) env('AWS_SECRET_ACCESS_KEY', '');
        $region = (string) env('AWS_DEFAULT_REGION', 'us-east-1');
        $publicBase = rtrim((string) env('AWS_URL', "{$endpoint}/{$bucket}"), '/');

        if (! $endpoint || ! $accessKey || ! $secretKey) {
            return null;
        }

        $parsed = parse_url($endpoint);
        $host = $parsed['host'] . (isset($parsed['port']) ? ':' . $parsed['port'] : '');
        $uriPath = '/' . $bucket . '/' . ltrim($objectKey, '/');

        $amzDate = gmdate('Ymd\THis\Z');
        $dateStamp = gmdate('Ymd');
        $payloadHash = hash('sha256', $content);

        $canonicalHeaders = "content-type:{$contentType}\nhost:{$host}\nx-amz-content-sha256:{$payloadHash}\nx-amz-date:{$amzDate}\n";
        $signedHeaders = 'content-type;host;x-amz-content-sha256;x-amz-date';

        $canonicalRequest = "PUT\n{$uriPath}\n\n{$canonicalHeaders}\n{$signedHeaders}\n{$payloadHash}";
        $credentialScope = "{$dateStamp}/{$region}/s3/aws4_request";
        $stringToSign = "AWS4-HMAC-SHA256\n{$amzDate}\n{$credentialScope}\n" . hash('sha256', $canonicalRequest);

        $kDate = hash_hmac('sha256', $dateStamp, 'AWS4' . $secretKey, true);
        $kRegion = hash_hmac('sha256', $region, $kDate, true);
        $kService = hash_hmac('sha256', 's3', $kRegion, true);
        $kSigning = hash_hmac('sha256', 'aws4_request', $kService, true);
        $signature = hash_hmac('sha256', $stringToSign, $kSigning);

        $authorization = "AWS4-HMAC-SHA256 Credential={$accessKey}/{$credentialScope}, SignedHeaders={$signedHeaders}, Signature={$signature}";

        $response = Http::withHeaders([
            'Host' => $host,
            'Content-Type' => $contentType,
            'x-amz-date' => $amzDate,
            'x-amz-content-sha256' => $payloadHash,
            'Authorization' => $authorization,
        ])->withBody($content, $contentType)->put($endpoint . $uriPath);

        if (! $response->successful()) {
            throw new \RuntimeException("MinIO upload failed ({$response->status()}) for {$objectKey}: " . $response->body());
        }

        return $publicBase . '/' . ltrim($objectKey, '/');
    }

    private function renderProductPng(string $type, string $brand, string $category, string $sku, array $accent): string
    {
        $w = 800;
        $h = 800;
        $im = imagecreatetruecolor($w, $h);
        imagealphablending($im, true);
        imagesavealpha($im, true);

        $bg = imagecolorallocate($im, 248, 250, 252);
        $cardBg = imagecolorallocate($im, 255, 255, 255);
        $border = imagecolorallocate($im, 226, 232, 240);
        $dark = imagecolorallocate($im, 15, 23, 42);
        $slate = imagecolorallocate($im, 71, 85, 105);
        $lightSlate = imagecolorallocate($im, 241, 245, 249);
        $accentCol = imagecolorallocate($im, $accent[0], $accent[1], $accent[2]);
        $accentSoft = imagecolorallocatealpha($im, $accent[0], $accent[1], $accent[2], 108);
        $screenBlue = imagecolorallocate($im, 37, 99, 235);
        $screenTeal = imagecolorallocate($im, 16, 185, 129);
        $white = imagecolorallocate($im, 255, 255, 255);

        imagefill($im, 0, 0, $bg);
        imagefilledrectangle($im, 36, 36, $w - 36, $h - 36, $cardBg);
        imagerectangle($im, 36, 36, $w - 36, $h - 36, $border);

        // Soft studio backdrop circle
        imagefilledellipse($im, 400, 365, 420, 420, $accentSoft);

        if ($type === 'phone') {
            // Smartphone body
            imagefilledrectangle($im, 285, 145, 515, 590, $accentCol);
            imagefilledrectangle($im, 297, 158, 503, 577, $dark);
            imagefilledrectangle($im, 305, 170, 495, 565, $screenBlue);
            imagefilledellipse($im, 400, 350, 140, 140, $screenTeal);
            // Dynamic Island / notch
            imagefilledrectangle($im, 365, 178, 435, 192, $dark);
            // Camera module
            imagefilledrectangle($im, 315, 195, 385, 265, $accentCol);
            imagefilledellipse($im, 335, 215, 22, 22, $dark);
            imagefilledellipse($im, 365, 215, 22, 22, $dark);
            imagefilledellipse($im, 350, 245, 22, 22, $dark);
        } elseif ($type === 'laptop') {
            // Screen lid
            imagefilledrectangle($im, 180, 170, 620, 450, $accentCol);
            imagefilledrectangle($im, 196, 186, 604, 432, $dark);
            imagefilledrectangle($im, 206, 196, 594, 422, $screenBlue);
            imagefilledellipse($im, 400, 310, 160, 160, $screenTeal);
            // Keyboard deck
            imagefilledpolygon($im, [180, 452, 620, 452, 675, 540, 125, 540], $slate);
            imagefilledpolygon($im, [205, 464, 595, 464, 625, 510, 175, 510], $dark);
            imagefilledrectangle($im, 345, 516, 455, 534, $lightSlate);
        } elseif ($type === 'pc') {
            // PC Tower case
            imagefilledrectangle($im, 245, 130, 555, 585, $dark);
            imagerectangle($im, 245, 130, 555, 585, $accentCol);
            // Tempered glass window
            imagefilledrectangle($im, 275, 165, 495, 545, $slate);
            // Internal fans & GPU
            imagefilledellipse($im, 345, 240, 88, 88, $accentCol);
            imagefilledellipse($im, 345, 240, 62, 62, $dark);
            imagefilledrectangle($im, 290, 340, 475, 385, $screenBlue);
            imagefilledellipse($im, 345, 470, 88, 88, $screenTeal);
            imagefilledellipse($im, 345, 470, 62, 62, $dark);
            // Front mesh strip
            imagefilledrectangle($im, 510, 165, 535, 545, $accentCol);
        } elseif ($type === 'vga') {
            // Graphics Card
            imagefilledrectangle($im, 145, 250, 655, 465, $dark);
            imagerectangle($im, 145, 250, 655, 465, $accentCol);
            imagefilledellipse($im, 255, 358, 125, 125, $slate);
            imagefilledellipse($im, 255, 358, 40, 40, $accentCol);
            imagefilledellipse($im, 400, 358, 125, 125, $slate);
            imagefilledellipse($im, 400, 358, 40, 40, $accentCol);
            imagefilledellipse($im, 545, 358, 125, 125, $slate);
            imagefilledellipse($im, 545, 358, 40, 40, $accentCol);
            imagefilledrectangle($im, 210, 465, 490, 486, $accentCol);
        } elseif ($type === 'mainboard') {
            // Motherboard PCB
            imagefilledrectangle($im, 205, 150, 595, 560, $dark);
            imagerectangle($im, 205, 150, 595, 560, $accentCol);
            // CPU Socket
            imagefilledrectangle($im, 330, 225, 445, 340, $lightSlate);
            imagefilledrectangle($im, 350, 245, 425, 320, $accentCol);
            // VRM Heatsinks
            imagefilledrectangle($im, 235, 180, 295, 340, $slate);
            imagefilledrectangle($im, 310, 170, 465, 205, $slate);
            // RAM slots
            for ($i = 0; $i < 4; $i++) {
                imagefilledrectangle($im, 480 + ($i * 18), 210, 490 + ($i * 18), 370, $accentCol);
            }
            // PCIe slots
            imagefilledrectangle($im, 245, 415, 535, 435, $lightSlate);
            imagefilledrectangle($im, 245, 465, 535, 482, $slate);
        } elseif ($type === 'ssd') {
            // NVMe M.2 SSD
            imagefilledrectangle($im, 150, 285, 650, 445, $dark);
            imagefilledrectangle($im, 185, 305, 565, 425, $accentCol);
            imagefilledrectangle($im, 585, 310, 645, 420, $lightSlate);
            imagefilledrectangle($im, 215, 330, 340, 400, $dark);
        } else {
            // RAM stick pair
            imagefilledrectangle($im, 150, 250, 650, 345, $dark);
            imagefilledrectangle($im, 175, 268, 625, 325, $accentCol);
            imagefilledrectangle($im, 150, 375, 650, 470, $dark);
            imagefilledrectangle($im, 175, 393, 625, 450, $screenBlue);
            imagefilledrectangle($im, 175, 470, 625, 488, $lightSlate);
        }

        // Bottom label bar (pure ASCII for GD built-in font crispness)
        imagefilledrectangle($im, 76, 620, $w - 76, 725, $lightSlate);
        imagefilledrectangle($im, 76, 620, 86, 725, $accentCol);
        imagestring($im, 5, 108, 638, strtoupper($brand) . '  |  ' . $sku, $dark);
        imagestring($im, 4, 108, 675, 'WARRANTY CENTRAL VERIFIED PRODUCT', $slate);

        ob_start();
        imagepng($im);
        $binary = (string) ob_get_clean();
        imagedestroy($im);

        return $binary;
    }
}
