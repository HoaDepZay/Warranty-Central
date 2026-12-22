#!/bin/sh
set -e

# Sync newly built public assets into the shared Nginx volume
rm -rf /var/www/html/public/storage
if [ -d /var/www/html/public-dist ]; then
    cp -a /var/www/html/public-dist/. /var/www/html/public/
fi

# Ensure storage directories & symlink exist
mkdir -p /var/www/html/storage/app/public \
         /var/www/html/storage/framework/cache/data \
         /var/www/html/storage/framework/sessions \
         /var/www/html/storage/framework/views \
         /var/www/html/storage/logs \
         /var/www/html/bootstrap/cache

rm -rf /var/www/html/public/storage
ln -s /var/www/html/storage/app/public /var/www/html/public/storage

chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache

# Cache Laravel config/routes/views on startup when running php-fpm
if [ "$1" = "php-fpm" ] && [ -n "$APP_KEY" ]; then
    php artisan optimize:clear || true
    php artisan optimize || true
fi

exec "$@"
