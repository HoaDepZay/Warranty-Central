<?php

return [
    'api_url' => env('WARRANTY_CENTRAL_API_URL', 'http://127.0.0.1:8000/api/storefront'),
    'api_timeout' => (int) env('WARRANTY_CENTRAL_API_TIMEOUT', 30),
    'reverb' => [
        'key' => env('REVERB_APP_KEY', 'secret'),
        'host' => env('REVERB_HOST', '127.0.0.1'),
        'port' => (int) env('REVERB_PORT', 8080),
        'scheme' => env('REVERB_SCHEME', 'http'),
    ],
];
