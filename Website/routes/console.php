<?php

use Illuminate\Support\Facades\Artisan;

Artisan::command('storefront:about', function () {
    $this->line('Warranty Store presentation app; commerce APIs are served by Warranty-Central-App.');
})->purpose('Describe the storefront/backend boundary');
