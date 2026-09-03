<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

#[Fillable(['name', 'location'])]
class Warehouse extends Model
{
    public function parts(): BelongsToMany
    {
        return $this->belongsToMany(Part::class)->withPivot('stock', 'rack_location', 'min_stock_level')->withTimestamps();
    }
}
