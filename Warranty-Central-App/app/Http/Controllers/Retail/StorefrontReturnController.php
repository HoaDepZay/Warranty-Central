<?php

namespace App\Http\Controllers\Retail;

use App\Http\Controllers\Controller;
use App\Models\StorefrontReturn;
use App\Services\StorefrontReturnService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class StorefrontReturnController extends Controller
{
    public function __construct(private readonly StorefrontReturnService $returns) {}

    public function index(Request $request)
    {
        $returns = StorefrontReturn::query()->with(['order:id,order_code,customer_id,total_amount', 'customerAccount.customer:id,name,email'])
            ->when($request->filled('status'), fn ($query) => $query->where('status', $request->string('status')))
            ->latest()->paginate(20)->withQueryString();
        return Inertia::render('Returns/Index', ['returns' => $returns, 'filters' => $request->only('status')]);
    }

    public function show(StorefrontReturn $storefrontReturn)
    {
        return Inertia::render('Returns/Show', [
            'returnRequest' => $storefrontReturn->load(['order', 'customerAccount.customer', 'items.orderDetail.part', 'items.serials']),
        ]);
    }

    public function decide(Request $request, StorefrontReturn $storefrontReturn)
    {
        $data = $request->validate(['decision' => ['required', 'in:approved,rejected'], 'staff_note' => ['nullable', 'string', 'max:2000']]);
        $this->returns->decide($storefrontReturn, $request->user(), $data['decision'], $data['staff_note'] ?? null);
        return back()->with('success', $data['decision'] === 'approved' ? 'Đã duyệt yêu cầu trả hàng.' : 'Đã từ chối yêu cầu trả hàng.');
    }

    public function receive(Request $request, StorefrontReturn $storefrontReturn)
    {
        $data = $request->validate([
            'staff_note' => ['nullable', 'string', 'max:2000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.return_item_id' => ['required', 'integer'],
            'items.*.quantity_restocked' => ['sometimes', 'integer', 'min:0'],
            'items.*.quantity_defective' => ['sometimes', 'integer', 'min:0'],
            'items.*.inspection_note' => ['nullable', 'string', 'max:2000'],
            'items.*.serials' => ['sometimes', 'array'],
            'items.*.serials.*.serial_id' => ['required_with:items.*.serials', 'integer'],
            'items.*.serials.*.condition' => ['required_with:items.*.serials', 'in:resellable,defective'],
        ]);
        $this->returns->receive($storefrontReturn, $request->user(), $data);
        return back()->with('success', 'Đã ghi nhận kiểm tra hàng trả và cập nhật kho.');
    }

    public function refund(Request $request, StorefrontReturn $storefrontReturn)
    {
        $data = $request->validate([
            'refund_amount' => ['required', 'numeric', 'min:0'],
            'refund_method' => ['required', 'in:cash,bank_transfer,original_method,other'],
            'refund_reference' => ['nullable', 'string', 'max:120'],
            'staff_note' => ['nullable', 'string', 'max:2000'],
        ]);
        $this->returns->refund($storefrontReturn, $request->user(), $data);
        return back()->with('success', 'Đã ghi nhận hoàn tiền thủ công.');
    }
}
