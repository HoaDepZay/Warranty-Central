<?php

namespace App\Console\Commands;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Part;
use App\Models\PartImage;
use App\Models\PartSerial;
use App\Models\StorefrontSetting;
use App\Models\Supplier;
use App\Models\Unit;
use App\Models\Warehouse;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class CloneThinkProCatalog extends Command
{
    protected $signature = 'storefront:clone-thinkpro {--limit=18 : Số sản phẩm tối đa mỗi danh mục}';

    protected $description = 'Clone dữ liệu sản phẩm và ảnh từ thinkpro.vn về DB & MinIO (hỗ trợ phân trang)';

    public function handle(): int
    {
        $limit = max(1, (int) $this->option('limit'));

        $warehouse = Warehouse::query()->firstOrCreate(
            ['id' => 1],
            ['name' => 'Kho Tổng TP.HCM', 'location' => 'TP. Hồ Chí Minh']
        );
        $settings = StorefrontSetting::query()->first();
        $warehouseId = $settings?->online_warehouse_id ?: $warehouse->id;

        $unitId = Unit::query()->firstOrCreate(['name' => 'Chiếc'], ['short_name' => 'chiếc'])->id;
        $supplierId = Supplier::query()->firstOrCreate(
            ['name' => 'ThinkPro Distribution'],
            ['contact_name' => 'Nguồn đồng bộ ThinkPro', 'phone' => '1900633579', 'email' => 'cskh@thinkpro.vn']
        )->id;

        $categoriesMap = [
            'laptop' => ['name' => 'Laptop', 'item_type' => 'device', 'serialized' => true, 'warranty' => 12],
            'man-hinh' => ['name' => 'Màn hình', 'item_type' => 'device', 'serialized' => true, 'warranty' => 24],
            'ban-phim' => ['name' => 'Bàn phím', 'item_type' => 'accessory', 'serialized' => false, 'warranty' => 12],
            'chuot' => ['name' => 'Chuột', 'item_type' => 'accessory', 'serialized' => false, 'warranty' => 12],
            'ram' => ['name' => 'RAM PC', 'item_type' => 'component', 'serialized' => false, 'warranty' => 36],
            'o-cung' => ['name' => 'Ổ cứng SSD', 'item_type' => 'component', 'serialized' => true, 'warranty' => 36],
            'cong-chuyen' => ['name' => 'Cổng chuyển', 'item_type' => 'accessory', 'serialized' => false, 'warranty' => 12],
            'sac' => ['name' => 'Sạc & Cáp', 'item_type' => 'accessory', 'serialized' => false, 'warranty' => 12],
        ];

        $totalImported = 0;

        foreach ($categoriesMap as $slug => $meta) {
            $this->info("Đang lấy danh mục /{$slug} ({$meta['name']})...");
            $productPaths = [];
            $listingImages = [];

            for ($page = 1; $page <= 5 && count($productPaths) < $limit; $page++) {
                $catUrl = $page === 1 ? "https://thinkpro.vn/{$slug}" : "https://thinkpro.vn/{$slug}?page={$page}";
                $catRaw = $this->fetchNuxtData($catUrl);
                if (! $catRaw) {
                    break;
                }

                $foundOnPage = 0;
                foreach ($catRaw as $item) {
                    if (is_array($item) && isset($item['product_id'], $item['shared_url'])) {
                        $resolved = $this->resolveNuxt($catRaw, $item);
                        $path = $resolved['shared_url'] ?? null;
                        if (is_string($path) && str_starts_with($path, '/') && ! in_array($path, $productPaths, true)) {
                            $productPaths[] = $path;
                            if (! empty($resolved['image']) && is_string($resolved['image'])) {
                                $listingImages[$path] = $resolved['image'];
                            }
                            $foundOnPage++;
                        }
                    }
                }

                if ($foundOnPage === 0) {
                    break;
                }
            }

            if ($productPaths === []) {
                $this->warn("Không lấy được dữ liệu danh mục /{$slug}");
                continue;
            }

            $productPaths = array_slice($productPaths, 0, $limit);
            $categoryModel = Category::query()->firstOrCreate(
                ['name' => $meta['name']],
                ['description' => "Danh mục {$meta['name']} đồng bộ từ ThinkPro"]
            );

            foreach ($productPaths as $path) {
                $detailRaw = $this->fetchNuxtData("https://thinkpro.vn{$path}");
                if (! $detailRaw) {
                    continue;
                }

                $detail = null;
                foreach ($detailRaw as $item) {
                    if (is_array($item) && isset($item['product_id'], $item['specifications'], $item['name'])) {
                        $detail = $this->resolveNuxt($detailRaw, $item);
                        break;
                    }
                }

                if (! $detail || empty($detail['name']) || empty($detail['price'])) {
                    continue;
                }

                $sku = trim((string) ($detail['sku'] ?? ''));
                if ($sku === '' || strlen($sku) > 64) {
                    $sku = 'TP-' . strtoupper(Str::slug(Str::limit($detail['name'], 20, ''), '')) . '-' . rand(100, 999);
                }

                $brandName = trim((string) ($detail['brand_name'] ?? 'OEM'));
                if ($brandName === '') {
                    $brandName = 'OEM';
                }
                $brandModel = Brand::query()->firstOrCreate(['name' => $brandName]);

                $price = (float) $detail['price'];
                $origPrice = ! empty($detail['price_before_discount']) && (float) $detail['price_before_discount'] > $price
                    ? (float) $detail['price_before_discount']
                    : null;

                $conditionRaw = strtoupper((string) ($detail['condition'] ?? 'NEW'));
                $conditionLabel = match ($conditionRaw) {
                    'USED' => 'Like New (Đã qua sử dụng)',
                    'REFURBISHED' => 'Refurbished',
                    default => 'Mới 100% Chính hãng',
                };

                // Flatten specifications
                $flatSpecs = [];
                $specsList = is_array($detail['specifications'] ?? null) ? $detail['specifications'] : [];
                foreach ($specsList as $group) {
                    if (! is_array($group) || empty($group['specs']) || ! is_array($group['specs'])) {
                        continue;
                    }
                    foreach ($group['specs'] as $spec) {
                        if (! is_array($spec)) {
                            continue;
                        }
                        $k = trim((string) ($spec['label'] ?? ''));
                        $v = trim(preg_replace('/\s+/', ' ', (string) ($spec['value'] ?? '')));
                        if ($k !== '' && $v !== '') {
                            $flatSpecs[$k] = $v;
                        }
                    }
                }

                // Extract highlight_features
                $highlights = [];
                $hfList = is_array($detail['highlight_features'] ?? null) ? $detail['highlight_features'] : [];
                foreach ($hfList as $hf) {
                    if (is_array($hf) && ! empty($hf['label']) && ! empty($hf['value']) && is_scalar($hf['label']) && is_scalar($hf['value'])) {
                        $highlights[] = [
                            'label' => trim((string) $hf['label']),
                            'value' => trim((string) $hf['value']),
                        ];
                    }
                }

                $description = strip_tags((string) ($detail['description'] ?? ''));
                $description = trim(preg_replace('/\s+/', ' ', $description));
                if ($description === '') {
                    $description = "{$detail['name']} — Bảo hành {$meta['warranty']} tháng chính hãng tại Warranty Central.";
                } else {
                    $description = Str::limit($description, 1200);
                }

                $part = Part::withTrashed()->updateOrCreate(
                    ['sku' => $sku],
                    [
                        'name' => Str::limit((string) $detail['name'], 250, ''),
                        'brand_id' => $brandModel->id,
                        'category_id' => $categoryModel->id,
                        'unit_id' => $unitId,
                        'supplier_id' => $supplierId,
                        'is_active' => true,
                        'is_published' => true,
                        'item_type' => $meta['item_type'],
                        'is_sellable' => true,
                        'is_repairable' => true,
                        'is_serialized' => $meta['serialized'],
                        'warranty_months' => $meta['warranty'],
                        'condition_label' => $conditionLabel,
                        'description' => $description,
                        'specifications' => $flatSpecs ?: null,
                        'highlights' => $highlights ?: null,
                        'price' => $price,
                        'original_price' => $origPrice,
                        'cost_price' => round($price * 0.85, -3),
                        'min_stock_level' => 2,
                        'deleted_at' => null,
                    ]
                );

                // Upload gallery (max 2 images per product, fallback to listing image) to MinIO
                $galleryUrls = [];
                foreach (($detail['gallery'] ?? []) as $g) {
                    if (is_array($g) && ($g['type'] ?? 'image') === 'image' && ! empty($g['src']) && is_string($g['src'])) {
                        $galleryUrls[] = $g['src'];
                    }
                }
                if ($galleryUrls === [] && ! empty($listingImages[$path])) {
                    $galleryUrls[] = $listingImages[$path];
                }
                $galleryUrls = array_slice(array_values(array_unique($galleryUrls)), 0, 2);

                if ($galleryUrls !== []) {
                    PartImage::query()->where('part_id', $part->id)->delete();
                    foreach ($galleryUrls as $idx => $imgSrc) {
                        $uploadedUrl = $this->downloadAndUploadToMinio($imgSrc, strtolower($sku) . '-' . $idx);
                        if ($uploadedUrl) {
                            PartImage::query()->create([
                                'part_id' => $part->id,
                                'image_url' => $uploadedUrl,
                                'is_primary' => $idx === 0,
                            ]);
                        }
                    }
                }

                // Stock & Serials
                $stockQty = rand(4, 10);
                DB::table('part_warehouse')->updateOrInsert(
                    ['part_id' => $part->id, 'warehouse_id' => $warehouseId],
                    [
                        'stock' => $stockQty,
                        'rack_location' => 'TP-' . strtoupper(substr($slug, 0, 3)),
                        'min_stock_level' => 2,
                        'updated_at' => now(),
                        'created_at' => now(),
                    ]
                );

                if ($meta['serialized']) {
                    $existing = PartSerial::query()
                        ->where('part_id', $part->id)
                        ->where('warehouse_id', $warehouseId)
                        ->where('status', 'available')
                        ->count();
                    for ($i = $existing + 1; $i <= $stockQty; $i++) {
                        $sn = 'SN-' . strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $sku)) . '-' . str_pad((string) $i, 3, '0', STR_PAD_LEFT);
                        PartSerial::query()->firstOrCreate(
                            ['serial_number' => $sn],
                            [
                                'part_id' => $part->id,
                                'warehouse_id' => $warehouseId,
                                'status' => 'available',
                                'supplier_id' => $supplierId,
                            ]
                        );
                    }
                }

                $totalImported++;
                $this->line("  ✓ [{$sku}] {$part->name} (" . number_format($price) . " đ)");
            }
        }

        $this->info("Hoàn tất! Đã đồng bộ {$totalImported} sản phẩm từ thinkpro.vn lên DB & MinIO.");
        return self::SUCCESS;
    }

    private function fetchNuxtData(string $url): ?array
    {
        try {
            $resp = Http::withHeaders([
                'User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
            ])->timeout(20)->get($url);

            if (! $resp->successful()) {
                return null;
            }
            if (preg_match('#<script type="application/json"[^>]*id="__NUXT_DATA__"[^>]*>(.*?)</script>#s', $resp->body(), $m)) {
                $decoded = json_decode($m[1], true);
                return is_array($decoded) ? $decoded : null;
            }
        } catch (\Throwable $e) {
            $this->warn("Fetch error ({$url}): " . $e->getMessage());
        }

        return null;
    }

    private function resolveNuxt(array $raw, mixed $val, array &$memo = [], int $depth = 0): mixed
    {
        if ($depth > 10) {
            return $val;
        }
        if (is_int($val)) {
            if (! array_key_exists($val, $raw)) {
                return $val;
            }
            if (array_key_exists($val, $memo)) {
                return $memo[$val];
            }
            $memo[$val] = '__CYCLE__';
            $resolved = $this->resolveNuxt($raw, $raw[$val], $memo, $depth + 1);
            $memo[$val] = $resolved;
            return $resolved;
        }
        if (is_array($val)) {
            if (isset($val[0]) && is_string($val[0]) && in_array($val[0], ['Reactive', 'ShallowReactive', 'Ref', 'Set'], true)) {
                return $this->resolveNuxt($raw, $val[1] ?? null, $memo, $depth + 1);
            }
            $out = [];
            foreach ($val as $k => $v) {
                $out[$k] = $this->resolveNuxt($raw, $v, $memo, $depth + 1);
            }
            return $out;
        }

        return $val;
    }

    private function downloadAndUploadToMinio(string $imageUrl, string $baseKey): ?string
    {
        try {
            $resp = Http::withHeaders([
                'User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            ])->timeout(20)->get($imageUrl);

            if (! $resp->successful() || strlen($resp->body()) < 1024) {
                return null;
            }

            $content = $resp->body();
            $info = @getimagesizefromstring($content);
            $mime = $info['mime'] ?? 'image/jpeg';
            $ext = match ($mime) {
                'image/png' => 'png',
                'image/webp' => 'webp',
                default => 'jpg',
            };

            $objectKey = 'products/thinkpro/' . preg_replace('/[^a-z0-9\-_]/', '', $baseKey) . '.' . $ext;
            $endpoint = rtrim((string) env('AWS_ENDPOINT', ''), '/');
            $bucket = (string) env('AWS_BUCKET', 'warranty-central');
            $accessKey = (string) env('AWS_ACCESS_KEY_ID', '');
            $secretKey = (string) env('AWS_SECRET_ACCESS_KEY', '');
            $region = (string) env('AWS_DEFAULT_REGION', 'us-east-1');
            $publicBase = rtrim((string) env('AWS_URL', "{$endpoint}/{$bucket}"), '/');

            $parsed = parse_url($endpoint);
            $host = $parsed['host'] . (isset($parsed['port']) ? ':' . $parsed['port'] : '');
            $uriPath = '/' . $bucket . '/' . ltrim($objectKey, '/');

            $amzDate = gmdate('Ymd\THis\Z');
            $dateStamp = gmdate('Ymd');
            $payloadHash = hash('sha256', $content);

            $canonicalHeaders = "content-type:{$mime}\nhost:{$host}\nx-amz-content-sha256:{$payloadHash}\nx-amz-date:{$amzDate}\n";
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

            $putResp = Http::withHeaders([
                'Host' => $host,
                'Content-Type' => $mime,
                'x-amz-date' => $amzDate,
                'x-amz-content-sha256' => $payloadHash,
                'Authorization' => $authorization,
            ])->withBody($content, $mime)->put($endpoint . $uriPath);

            return $putResp->successful() ? ($publicBase . '/' . ltrim($objectKey, '/')) : null;
        } catch (\Throwable $e) {
            return null;
        }
    }
}
