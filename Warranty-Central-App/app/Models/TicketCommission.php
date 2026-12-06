<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TicketCommission extends Model
{
    protected $fillable = [
        'ticket_id',
        'user_id',
        'role',
        'ticket_type',
        'revenue_base',
        'commission_rate',
        'amount',
        'period_month',
        'status',
        'note',
        'approved_by',
        'paid_at',
    ];

    protected $casts = [
        'revenue_base' => 'decimal:2',
        'commission_rate' => 'decimal:2',
        'amount' => 'decimal:2',
        'paid_at' => 'datetime',
    ];

    public function ticket(): BelongsTo
    {
        return $this->belongsTo(Ticket::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }
}
