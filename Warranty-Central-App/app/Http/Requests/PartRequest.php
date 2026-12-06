<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;
use App\Models\StorefrontSetting;
use Illuminate\Support\Facades\DB;

class PartRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth()->check() && auth()->user()->role === 'admin';
    }

    public function rules(): array
    {
        $partId = $this->route('inventory') ? $this->route('inventory')->id : null;

        return [
            'sku' => ['nullable', 'string', 'max:255', Rule::unique('parts', 'sku')->ignore($partId)],
            'name' => ['required', 'string', 'max:255'],
            'brand_id' => ['nullable', 'exists:brands,id'],
            'category_id' => ['nullable', 'exists:categories,id'],
            'description' => ['nullable', 'string'],
            'item_type' => ['required', 'in:component,device,accessory,other'],
            'is_sellable' => ['boolean'],
            'is_repairable' => ['boolean'],
            'warranty_months' => ['nullable', 'integer', 'min:0', 'max:1200'],
            'specifications' => ['nullable', 'json', 'max:10000'],
            'images' => ['nullable', 'array', 'max:10'],
            'images.*' => ['image', 'max:5120'],
            'deleted_images' => ['nullable', 'array'],
            'deleted_images.*' => ['exists:part_images,id'],
            'price' => ['required', 'numeric', 'min:0'],
            'cost_price' => ['required', 'numeric', 'min:0'],
            'min_stock_level' => ['required', 'integer', 'min:0'],
            'unit_id' => ['nullable', 'exists:units,id'],
            'supplier_id' => ['nullable', 'exists:suppliers,id'],
            'is_active' => ['boolean'],
            'is_published' => ['boolean'],
            'is_serialized' => ['boolean'],
            'has_variants' => ['boolean'],
            'variants' => ['nullable', 'array'],
            'variants.*.id' => ['nullable', 'integer'],
            'variants.*.sku' => ['nullable', 'string', 'max:255'],
            'variants.*.variant_name' => ['required_with:variants', 'string', 'max:255'],
            'variants.*.attributes' => ['nullable', 'array'],
            'variants.*.price' => ['required_with:variants', 'numeric', 'min:0'],
            'variants.*.original_price' => ['nullable', 'numeric', 'min:0'],
            'variants.*.cost_price' => ['nullable', 'numeric', 'min:0'],
            'variants.*.is_active' => ['boolean'],
            'variants.*.is_default' => ['boolean'],
            'variants.*.is_serialized' => ['boolean'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if (! $this->boolean('is_published') || ! $this->boolean('is_serialized')) return;
            $warehouseId = StorefrontSetting::query()->value('online_warehouse_id');
            if (! $warehouseId) return;
            $partId = $this->route('inventory')?->id;
            if (! $partId) return;
            $stock = (int) (DB::table('part_warehouse')->where('part_id', $partId)->where('warehouse_id', $warehouseId)->value('stock') ?? 0);
            $serialCount = DB::table('part_serials')->where('part_id', $partId)->where('warehouse_id', $warehouseId)->where('status', 'available')->count();
            if ($serialCount < $stock) $validator->errors()->add('is_published', "Chưa thể công khai: kho online có {$stock} chiếc nhưng chỉ có {$serialCount} serial khả dụng. Hãy rà soát dữ liệu serial trước.");
        });
    }
}
