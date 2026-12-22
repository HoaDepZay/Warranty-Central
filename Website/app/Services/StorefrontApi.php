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

    public function supportTickets(array $params = []): array
    {
        return $this->get('support-tickets', $params);
    }

    public function createSupportTicket(array $data): array
    {
        return $this->post('support-tickets', $data);
    }

    public function checkEmail(string $email): array
    {
        return $this->post('auth/check-email', ['email' => $email]);
    }

    public function activateGuest(array $data): array
    {
        return $this->post('auth/activate-guest', $data);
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

    public function forgotPassword(string $email, string $resetUrl): array
    {
        return $this->post('auth/forgot-password', [
            'email' => $email,
            'reset_url' => $resetUrl,
        ]);
    }

    public function resetPassword(array $data): array
    {
        return $this->post('auth/reset-password', $data);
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

    public function createGuestOrder(array $data): array
    {
        return $this->post('guest/orders', $data);
    }

    public function guestOrder(string $orderCode, string $guestToken): array
    {
        return $this->get('guest/orders/'.rawurlencode($orderCode), ['guest_token' => $guestToken]);
    }

    public function claimGuestAccount(string $orderCode, string $guestToken, string $password, string $passwordConfirmation): array
    {
        return $this->post('guest/orders/'.rawurlencode($orderCode).'/claim-account', [
            'guest_token' => $guestToken,
            'password' => $password,
            'password_confirmation' => $passwordConfirmation,
        ]);
    }

    public function cancelOrder(string $orderCode): array
    {
        return $this->post('orders/'.rawurlencode($orderCode).'/cancel');
    }

    public function cancelGuestOrder(string $orderCode, string $guestToken): array
    {
        return $this->post('guest/orders/'.rawurlencode($orderCode).'/cancel', ['guest_token' => $guestToken]);
    }

    public function switchOrderToQr(string $orderCode): array
    {
        return $this->post('orders/'.rawurlencode($orderCode).'/switch-to-qr');
    }

    public function switchGuestOrderToQr(string $orderCode, string $guestToken): array
    {
        return $this->post('guest/orders/'.rawurlencode($orderCode).'/switch-to-qr', ['guest_token' => $guestToken]);
    }

    public function createReturn(string $orderCode, array $data): array
    {
        return $this->post('orders/'.rawurlencode($orderCode).'/returns', $data);
    }

    public function cancelReturn(string $returnCode): array
    {
        return $this->post('returns/'.rawurlencode($returnCode).'/cancel');
    }

    public function cancelSupportTicket(string $ticketCode): array
    {
        return $this->post('support-tickets/'.rawurlencode($ticketCode).'/cancel');
    }

    public function customerTickets(): array
    {
        return $this->get('customer-tickets');
    }

    public function scheduleTicketReturn(string $ticketCode, array $data): array
    {
        return $this->post('customer-tickets/'.rawurlencode($ticketCode).'/return-schedule', $data);
    }

    private function get(string $path, array $query = []): array
    {
        try {
            return $this->send($this->request()->get($this->url($path), $query));
        } catch (\Illuminate\Http\Client\ConnectionException) {
            throw new StorefrontApiException('Không thể kết nối dịch vụ Warranty Central (hết thời gian chờ). Vui lòng thử lại.', 503);
        }
    }

    private function post(string $path, array $data = []): array
    {
        try {
            return $this->send($this->request()->post($this->url($path), $data));
        } catch (\Illuminate\Http\Client\ConnectionException) {
            throw new StorefrontApiException('Không thể kết nối dịch vụ Warranty Central (hết thời gian chờ). Vui lòng thử lại.', 503);
        }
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
