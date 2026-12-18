<?php

return [
    'api_url' => env('WARRANTY_CENTRAL_API_URL', 'http://127.0.0.1:8000/api/storefront'),
    'api_timeout' => (int) env('WARRANTY_CENTRAL_API_TIMEOUT', 30),
];
