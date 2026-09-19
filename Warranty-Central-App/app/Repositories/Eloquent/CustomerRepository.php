<?php
namespace App\Repositories\Eloquent;

use App\Models\Customer;
use App\Repositories\Contracts\CustomerRepositoryInterface;

class CustomerRepository implements CustomerRepositoryInterface
{
    public function getAllOrderedByName($columns = ['*'])
    {
        return Customer::orderBy('name')->get($columns);
    }
}