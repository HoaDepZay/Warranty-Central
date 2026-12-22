FROM php:8.3-fpm-alpine

RUN apk add --no-cache \
    libpng-dev \
    libjpeg-turbo-dev \
    freetype-dev \
    libwebp-dev \
    oniguruma-dev \
    libxml2-dev \
    libzip-dev \
    icu-dev \
    git \
    unzip \
    && docker-php-ext-configure gd --with-freetype --with-jpeg --with-webp \
    && docker-php-ext-install -j$(nproc) \
        pdo_mysql \
        mbstring \
        exif \
        pcntl \
        bcmath \
        gd \
        zip \
        intl \
        opcache

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

COPY docker/php/php-prod.ini /usr/local/etc/php/conf.d/99-production.ini
COPY docker/php/www-prod.conf /usr/local/etc/php-fpm.d/zz-production.conf

WORKDIR /var/www/html

COPY Website/composer.json Website/composer.lock ./
RUN composer install --no-scripts --no-autoloader --no-dev --prefer-dist

COPY Website/ ./

RUN mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && composer dump-autoload --optimize --no-dev \
    && cp -a /var/www/html/public /var/www/html/public-dist \
    && chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache

COPY docker/entrypoint-laravel.sh /usr/local/bin/entrypoint-laravel.sh
RUN chmod +x /usr/local/bin/entrypoint-laravel.sh

EXPOSE 9000
ENTRYPOINT ["entrypoint-laravel.sh"]
CMD ["php-fpm"]
