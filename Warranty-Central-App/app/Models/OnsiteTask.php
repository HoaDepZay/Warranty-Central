<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OnsiteTask extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'scheduled_date' => 'date:Y-m-d',
        'confirmed_at' => 'datetime',
        'started_at' => 'datetime',
        'ended_at' => 'datetime',
        'images_before' => 'array',
        'images_after' => 'array',
    ];

    public function ticket(): BelongsTo { return $this->belongsTo(Ticket::class); }
    public function technician(): BelongsTo { return $this->belongsTo(User::class, 'technician_id'); }
    public function creator(): BelongsTo { return $this->belongsTo(User::class, 'created_by'); }
}
