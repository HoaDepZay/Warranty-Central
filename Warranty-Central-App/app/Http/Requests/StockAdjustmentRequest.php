<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StockAdjustmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        // Require user to be logged in
        return auth()->check(); 
    }

    public function rules(): array
    {
        $type = $this->input('type');
        
        $rules = [
            'type' => ['required', Rule::in(['in', 'out', 'adjustment', 'transfer'])],
            'quantity' => ['required', 'integer', 'min:1'],
            'warehouse_id' => ['required', 'exists:warehouses,id'],
            'description' => ['nullable', 'string', 'max:255'],
            'supplier_id' => ['nullable', 'exists:suppliers,id'],
        ];

        if ($type === 'transfer') {
            $rules['to_warehouse_id'] = [
                'required', 
                'exists:warehouses,id',
                'different:warehouse_id' // Cannot transfer to the same warehouse
            ];
        }

        return $rules;
    }
}
