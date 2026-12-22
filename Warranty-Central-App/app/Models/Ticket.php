<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Ticket extends Model
{
    public const TYPE_WARRANTY = 'warranty';
    public const TYPE_WARRANTY_ONSITE = 'warranty_onsite';
    public const TYPE_REPAIR = 'repair';
    public const TYPE_REPAIR_ONSITE = 'repair_onsite';

    public const ALL_TYPES = [
        self::TYPE_WARRANTY,
        self::TYPE_WARRANTY_ONSITE,
        self::TYPE_REPAIR,
        self::TYPE_REPAIR_ONSITE,
    ];

    protected $guarded = ['id'];

    protected $casts = [
        'received_images' => 'array',
        'completed_images' => 'array',
        'estimated_cost' => 'decimal:2',
        'service_fee' => 'decimal:2',
        'actual_cost' => 'decimal:2',
        'completed_at' => 'datetime',
        'returned_at' => 'datetime',
        'return_scheduled_at' => 'datetime',
        'paid_at' => 'datetime',
        'customer_desired_date' => 'date:Y-m-d',
        'warranty_verified' => 'boolean',
    ];

    public function isOnsite(): bool
    {
        return in_array($this->type, [self::TYPE_WARRANTY_ONSITE, self::TYPE_REPAIR_ONSITE], true);
    }

    public function isWarranty(): bool
    {
        return in_array($this->type, [self::TYPE_WARRANTY, self::TYPE_WARRANTY_ONSITE], true);
    }

    public function partSerial(): BelongsTo
    {
        return $this->belongsTo(PartSerial::class);
    }

    public function commissions(): HasMany
    {
        return $this->hasMany(TicketCommission::class);
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class)
                    ->withPivot('role')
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
