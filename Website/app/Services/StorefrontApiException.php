<?php

namespace App\Services;

use RuntimeException;

class StorefrontApiException extends RuntimeException
{
    public function __construct(
        string $message,
        public readonly int $status = 502,
        public readonly array $errors = [],
    ) {
        parent::__construct($message);
    }
}
