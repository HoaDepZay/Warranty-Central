<?php

namespace App\Providers;

use App\Services\StorefrontApi;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Facades\View;
use Illuminate\Support\ServiceProvider;
use Throwable;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void {}

    public function boot(): void
    {
        if (request()->header('X-Forwarded-Proto') === 'https') {
            URL::forceScheme('https');
        }

        View::composer('layouts.store', function ($view): void {
            $meta = Cache::remember('tp_store_nav_meta_v1', 120, function (): array {
                try {
                    $api = app(StorefrontApi::class);
                    $categories = $api->categories();
                    $brands = $api->brands();

                    return [
                        'categories' => $categories['data'] ?? $categories ?? [],
                        'brands' => $brands['data'] ?? $brands ?? [],
                    ];
                } catch (Throwable) {
                    return ['categories' => [], 'brands' => []];
                }
            });

            $view->with('navCategories', $meta['categories'] ?? []);
            $view->with('navBrands', $meta['brands'] ?? []);
        });
    }
}
