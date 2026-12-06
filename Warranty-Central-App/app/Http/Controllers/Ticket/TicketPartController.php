<?php

namespace App\Http\Controllers\Ticket;

use App\Http\Controllers\Controller;
use App\Models\Ticket;
use App\Models\Part;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TicketPartController extends Controller
{
    protected function authorizeMember(Request $request, Ticket $ticket): void
    {
        $user = $request->user();
        if ($user->role === 'admin') {
            return;
        }

        $isMember = $ticket->users()->where('users.id', $user->id)->exists();
        if (! $isMember) {
            abort(403, 'Bạn không thuộc đơn xử lý này nên không có quyền thao tác linh kiện.');
        }
    }

    public function store(Request $request, Ticket $ticket)
    {
        $this->authorizeMember($request, $ticket);

        $validated = $request->validate([
            'part_id' => ['required', \Illuminate\Validation\Rule::exists('parts', 'id')->where('is_repairable', true)->where('is_active', true)],
            'quantity' => 'required|integer|min:1',
            'price' => 'required|numeric|min:0',
        ]);

        // Check if the part already exists in the ticket
        if ($ticket->parts()->where('part_id', $validated['part_id'])->exists()) {
            // Update quantity instead of attaching again
            $existing = $ticket->parts()->where('part_id', $validated['part_id'])->first();
            $ticket->parts()->updateExistingPivot($validated['part_id'], [
                'quantity' => $existing->pivot->quantity + $validated['quantity'],
                'price' => $validated['price']
            ]);
        } else {
            $ticket->parts()->attach($validated['part_id'], [
                'quantity' => $validated['quantity'],
                'price' => $validated['price']
            ]);
        }

        // Recalculate cost
        $partsCost = $ticket->parts()->sum(DB::raw('part_ticket.price * part_ticket.quantity'));
        $ticket->actual_cost = $partsCost + $ticket->service_fee;
        $ticket->save();

        return redirect()->back()->with('success', 'Đã thêm linh kiện vào đơn thành công.');
    }

    public function destroy(Request $request, Ticket $ticket, Part $part)
    {
        $this->authorizeMember($request, $ticket);

        $ticket->parts()->detach($part->id);

        // Recalculate cost
        $partsCost = $ticket->parts()->sum(DB::raw('part_ticket.price * part_ticket.quantity'));
        $ticket->actual_cost = $partsCost + $ticket->service_fee;
        $ticket->save();

        return redirect()->back()->with('success', 'Đã xóa linh kiện khỏi đơn.');
    }
}
