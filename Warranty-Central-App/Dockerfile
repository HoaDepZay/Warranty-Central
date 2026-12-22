# Stage 1: Build frontend assets (React + Inertia + Vite)
FROM node:20-alpine AS frontend-builder
WORKDIR /app

COPY Warranty-Central-App/package.json Warranty-Central-App/package-lock.json ./
RUN npm ci --legacy-peer-deps

COPY Warranty-Central-App/ ./

ARG VITE_REVERB_APP_KEY=secret
ARG VITE_REVERB_HOST=localhost
ARG VITE_REVERB_PORT=443
ARG VITE_REVERB_SCHEME=https
ENV VITE_REVERB_APP_KEY=${VITE_REVERB_APP_KEY}
ENV VITE_REVERB_HOST=${VITE_REVERB_HOST}
ENV VITE_REVERB_PORT=${VITE_REVERB_PORT}
ENV VITE_REVERB_SCHEME=${VITE_REVERB_SCHEME}

RUN npm run build

# Stage 2: Production PHP-FPM runtime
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

# Production PHP & FPM tuning
COPY docker/php/php-prod.ini /usr/local/etc/php/conf.d/99-production.ini
COPY docker/php/www-prod.conf /usr/local/etc/php-fpm.d/zz-production.conf

WORKDIR /var/www/html

COPY Warranty-Central-App/composer.json Warranty-Central-App/composer.lock ./
RUN composer install --no-scripts --no-autoloader --no-dev --prefer-dist

COPY Warranty-Central-App/ ./
COPY --from=frontend-builder /app/public/build ./public/build

RUN mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && composer dump-autoload --optimize --no-dev \
    && cp -a /var/www/html/public /var/www/html/public-dist \
    && chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache

COPY docker/entrypoint-laravel.sh /usr/local/bin/entrypoint-laravel.sh
RUN chmod +x /usr/local/bin/entrypoint-laravel.sh

EXPOSE 9000
ENTRYPOINT ["entrypoint-laravel.sh"]
CMD ["php-fpm"]
