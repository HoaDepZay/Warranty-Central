<?php
namespace App\Repositories\Eloquent;

use App\Models\User;
use App\Repositories\Contracts\UserRepositoryInterface;

class UserRepository implements UserRepositoryInterface
{
    public function getStaffUsersOrderedByName($columns = ['*'])
    {
        return User::where('role', '!=', 'customer')->orderBy('name')->get($columns);
    }
}