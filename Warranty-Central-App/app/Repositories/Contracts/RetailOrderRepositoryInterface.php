<?php
namespace App\Repositories\Contracts;

interface RetailOrderRepositoryInterface
{
    public function getOrdersWithFilters(array $filters, $perPage = 10);
}