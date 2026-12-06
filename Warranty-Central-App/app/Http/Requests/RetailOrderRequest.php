<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class RetailOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'customer_id' => ['required', 'exists:customers,id'],
            'warehouse_id' => ['required', 'exists:warehouses,id'],
            'user_id' => ['required', 'exists:users,id'],
            'address' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'payment_method' => ['nullable', 'in:cod,bank_qr'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.part_id' => ['required', 'exists:parts,id'],
            'items.*.part_variant_id' => ['nullable', 'exists:part_variants,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1'],
            'items.*.warranty_months' => ['nullable', 'integer', 'min:1', 'max:120'],
            'items.*.manual_serials' => ['nullable', 'array'],
            'items.*.manual_serials.*' => ['string', 'max:255', 'distinct'],
            'items.*.serial_ids' => ['sometimes', 'array'],
            'items.*.serial_ids.*' => ['integer', 'distinct', 'exists:part_serials,id'],
        ];
    }
}
