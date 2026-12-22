<?php

namespace App\Http\Controllers\Api\Storefront;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\StorefrontReturn;
use App\Services\StorefrontReturnService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReturnController extends Controller
{
    public function __construct(private readonly StorefrontReturnService $returns) {}

    public function returns(Request $request): JsonResponse
    {
        $rows = StorefrontReturn::query()->where('customer_account_id', $request->user()->id)
            ->with('items.orderDetail')->latest()->paginate(20);

        return response()->json(['data' => $rows]);
    }

    public function createReturn(Request $request, string $orderCode): JsonResponse
    {
        $order = Order::query()->where('channel', 'website')
            ->where('customer_id', $request->user()->customer_id)->where('order_code', $orderCode)->firstOrFail();

        $data = $request->validate([
            'reason' => ['required', 'string', 'max:2000'],
            'items' => ['required', 'array', 'min:1', 'max:50'],
            'items.*.order_detail_id' => ['required', 'integer', 'distinct', 'exists:order_details,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:99'],
            'items.*.serial_ids' => ['sometimes', 'array', 'max:99'],
            'items.*.serial_ids.*' => ['integer', 'distinct', 'exists:part_serials,id'],
        ]);

        $return = $this->returns->createRequest($request->user(), $order, $data);

        return response()->json(['data' => ['return' => $this->presentReturn($return)]], 201);
    }

    public function cancelReturn(Request $request, string $returnCode): JsonResponse
    {
        $return = StorefrontReturn::query()->where('customer_account_id', $request->user()->id)
            ->where('return_code', $returnCode)->firstOrFail();
        $return = $this->returns->cancelRequest($return);

        return response()->json(['data' => ['return' => $this->presentReturn($return)]]);
    }

    private function presentReturn(StorefrontReturn $return): array
    {
        return [
            'return_code' => $return->return_code,
            'status' => $return->status,
            'reason' => $return->reason,
            'staff_note' => $return->staff_note,
            'refund_amount' => $return->refund_amount === null ? null : (float) $return->refund_amount,
            'created_at' => $return->created_at?->format('d/m/Y H:i'),
        ];
    }
}
