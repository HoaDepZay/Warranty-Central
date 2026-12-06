<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['name', 'email', 'password', 'role', 'status', 'base_salary', 'commission_rate', 'warranty_bonus'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;



    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'base_salary' => 'decimal:2',
            'commission_rate' => 'decimal:2',
            'warranty_bonus' => 'decimal:2',
        ];
    }

    public function commissions(): HasMany
    {
        return $this->hasMany(TicketCommission::class);
    }

    public function tickets(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->belongsToMany(Ticket::class)
                    ->withPivot('role')
                    ->withTimestamps();
    }

    public function onsiteTasks(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(OnsiteTask::class, 'technician_id');
    }
}
