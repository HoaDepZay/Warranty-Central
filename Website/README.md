# Warranty Store

Laravel Blade storefront for Warranty Central. This project owns only the public presentation layer, browser session, and server-side API proxy. Product, customer-account, order, payment-state, and inventory rules remain in `../Warranty-Central-App`.

## Local development

1. Start MySQL and Warranty-Central-App on `http://127.0.0.1:8000`.
2. Ensure its latest migrations are applied and configure the online warehouse and shipping fee in **Cấu hình cửa hàng**.
3. From this directory run `php artisan serve --host=127.0.0.1 --port=8010`.
4. Open `http://127.0.0.1:8010`.

`WARRANTY_CENTRAL_API_URL` in `.env` points the storefront to the central API. It defaults to `http://127.0.0.1:8000/api/storefront`.

The original static prototype remains in `Template/` as a visual reference. Its localStorage data is not used by the Laravel storefront.

## Shared inventory and returns

The storefront sells rows from the backend `parts` table. Each part can be marked sellable, repairable, serialized, and publicly listed independently. Serialized inventory is assigned to an order and warranty dates start when a website order is marked delivered. Customers can request a return within the configurable return window; staff approve, inspect, restock resellable units, and record manual refunds in Warranty-Central-App.
