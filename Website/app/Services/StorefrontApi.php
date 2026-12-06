<?php

namespace App\Services;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;

class StorefrontApi
{
    public function products(array $filters = []): array
    {
        return $this->get('products', $filters);
    }

    public function product(string $sku): array
    {
        return $this->get('products/'.rawurlencode($sku));
    }

    public function categories(): array
    {
        return $this->get('categories');
    }

    public function brands(): array
    {
        return $this->get('brands');
    }

    public function settings(): array
    {
        return $this->get('settings');
    }

    public function warrantyLookup(string $serial): array
    {
        return $this->get('warranty-lookup', ['serial' => $serial]);
    }

    public function register(array $data): array
    {
        return $this->post('auth/register', $data);
    }

    public function login(array $data): array
    {
        return $this->post('auth/login', $data);
    }

    public function logout(): void
    {
        $this->post('auth/logout');
    }

    public function orders(): array
    {
        return $this->get('orders');
    }

    public function order(string $orderCode): array
    {
        return $this->get('orders/'.rawurlencode($orderCode));
    }

    public function createOrder(array $data): array
    {
        return $this->post('orders', $data);
    }

    public function cancelOrder(string $orderCode): array
    {
        return $this->post('orders/'.rawurlencode($orderCode).'/cancel');
    }

    public function createReturn(string $orderCode, array $data): array
    {
        return $this->post('orders/'.rawurlencode($orderCode).'/returns', $data);
    }

    public function cancelReturn(string $returnCode): array
    {
        return $this->post('returns/'.rawurlencode($returnCode).'/cancel');
    }

    private function get(string $path, array $query = []): array
    {
        return $this->send($this->request()->get($this->url($path), $query));
    }

    private function post(string $path, array $data = []): array
    {
        return $this->send($this->request()->post($this->url($path), $data));
    }

    private function request(): PendingRequest
    {
        $request = Http::acceptJson()->asJson()->timeout(config('storefront.api_timeout'));
        $token = session('store_token');

        return $token ? $request->withToken($token) : $request;
    }

    private function url(string $path): string
    {
        return rtrim(config('storefront.api_url'), '/').'/'.ltrim($path, '/');
    }

    private function send(\Illuminate\Http\Client\Response $response): array
    {
        if (! $response->successful()) {
            throw new StorefrontApiException(
                $response->json('message') ?? 'Không thể kết nối dịch vụ Warranty Central.',
                $response->status(),
                $response->json('errors') ?? [],
            );
        }

        $payload = $response->json('data', $response->json());

        return is_array($payload) ? $payload : [];
    }
}
