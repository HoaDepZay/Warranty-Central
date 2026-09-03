<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Supplier extends Model
{
    protected $fillable = ['name', 'contact_name', 'phone', 'email', 'address'];

    public function parts(): HasMany
    {
        return $this->hasMany(Part::class);
    }

    public function partTransactions(): HasMany
    {
        return $this->hasMany(PartTransaction::class);
    }

    public function partSerials(): HasMany
    {
        return $this->hasMany(PartSerial::class);
    }
}
