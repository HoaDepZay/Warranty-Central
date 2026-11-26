<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Ticket extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'received_images' => 'array',
        'completed_images' => 'array',
        'estimated_cost' => 'decimal:2',
        'service_fee' => 'decimal:2',
        'actual_cost' => 'decimal:2',
        'completed_at' => 'datetime',
        'returned_at' => 'datetime',
        'paid_at' => 'datetime',
        'customer_desired_date' => 'date:Y-m-d',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class)
                    ->withPivot('role', 'is_muted')
                    ->withTimestamps();
    }

    public function parts(): BelongsToMany
    {
        return $this->belongsToMany(Part::class)
                    ->withPivot('quantity', 'price')
                    ->withTimestamps();
    }

    public function messages(): HasMany
    {
        return $this->hasMany(TicketMessage::class);
    }

    public function logs(): HasMany
    {
        return $this->hasMany(TicketLog::class);
    }

    public function onsiteTasks(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(OnsiteTask::class);
    }
}
