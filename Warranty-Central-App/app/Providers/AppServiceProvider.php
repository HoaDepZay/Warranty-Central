<?php

namespace App\Providers;

use Illuminate\Support\Facades\URL;
use Illuminate\Support\Facades\Vite;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(
            \App\Repositories\Contracts\PartRepositoryInterface::class,
            \App\Repositories\Eloquent\PartRepository::class
        );
        $this->app->bind(
            \App\Repositories\Contracts\TicketRepositoryInterface::class,
            \App\Repositories\Eloquent\TicketRepository::class
        );
        $this->app->bind(
            \App\Repositories\Contracts\CustomerRepositoryInterface::class,
            \App\Repositories\Eloquent\CustomerRepository::class
        );
        $this->app->bind(
            \App\Repositories\Contracts\UserRepositoryInterface::class,
            \App\Repositories\Eloquent\UserRepository::class
        );
        $this->app->bind(
            \App\Repositories\Contracts\RetailOrderRepositoryInterface::class,
            \App\Repositories\Eloquent\RetailOrderRepository::class
        );
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        if (request()->header('X-Forwarded-Proto') === 'https' || filter_var(env('FORCE_HTTPS', false), FILTER_VALIDATE_BOOLEAN)) {
            URL::forceScheme('https');
        }

        Vite::prefetch(concurrency: 3);

        \Illuminate\Validation\Rules\Password::defaults(function () {
            return \Illuminate\Validation\Rules\Password::min(6)
                ->mixedCase()
                ->symbols();
        });

        $invalidationMap = [
            \App\Models\Brand::class => 'admin_lookup_brands_v1',
            \App\Models\Category::class => 'admin_lookup_categories_v1',
            \App\Models\Warehouse::class => 'admin_lookup_warehouses_v1',
            \App\Models\Unit::class => 'admin_lookup_units_v1',
            \App\Models\Supplier::class => 'admin_lookup_suppliers_v1',
            \App\Models\User::class => 'admin_lookup_staff_users_v1',
            \App\Models\Part::class => 'admin_pos_parts_static_v1',
            \App\Models\PartVariant::class => 'admin_pos_parts_static_v1',
        ];

        foreach ($invalidationMap as $modelClass => $cacheKey) {
            $modelClass::saved(fn () => \App\Support\AdminLookupCache::forget($cacheKey));
            $modelClass::deleted(fn () => \App\Support\AdminLookupCache::forget($cacheKey));
        }
    }
}
