cd /d "%~dp0"
start /B php artisan serve
start /B npm run dev
start /B php artisan reverb:start
start /B php artisan pulse:work
start /B php artisan queue:work
