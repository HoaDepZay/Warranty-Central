FROM php:8.3-apache

# Cài đặt các system dependencies và thư viện PHP cần thiết
RUN apt-get update && apt-get install -y \
    git \
    curl \
    libpng-dev \
    libonig-dev \
    libxml2-dev \
    zip \
    unzip \
    libzip-dev \
    nodejs \
    npm

# Xóa cache apt để giảm dung lượng image
RUN apt-get clean && rm -rf /var/lib/apt/lists/*

# Cài đặt PHP extensions cho Laravel
RUN docker-php-ext-install pdo_mysql mbstring exif pcntl bcmath gd zip

# Kích hoạt Apache mod_rewrite (cần thiết cho Laravel routing)
RUN a2enmod rewrite

# Cấu hình Apache DocumentRoot trỏ vào thư mục public của Laravel
ENV APACHE_DOCUMENT_ROOT /var/www/html/public
RUN sed -ri -e 's!/var/www/html!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/sites-available/*.conf
RUN sed -ri -e 's!/var/www/!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/apache2.conf /etc/apache2/conf-available/*.conf

# Cài đặt Composer
COPY --from=composer:latest /usr/bin/composer /usr/bin/composer

# Thiết lập thư mục làm việc
WORKDIR /var/www/html

# Copy các file cấu hình composer và npm trước (để tận dụng Docker cache)
COPY composer.json composer.lock package.json package-lock.json ./

# Cài đặt dependencies của PHP và Node.js
RUN composer install --no-scripts --no-autoloader --no-dev
RUN npm install --legacy-peer-deps

# Copy toàn bộ mã nguồn dự án vào container
COPY . .

# Environment variables for frontend build
ARG VITE_REVERB_APP_KEY=secret
ARG VITE_REVERB_PORT=443
ARG VITE_REVERB_SCHEME=https
ENV VITE_REVERB_APP_KEY=${VITE_REVERB_APP_KEY}
ENV VITE_REVERB_PORT=${VITE_REVERB_PORT}
ENV VITE_REVERB_SCHEME=${VITE_REVERB_SCHEME}

# Build frontend assets (Vite / React)
RUN npm run build

# Chạy composer dump-autoload để tối ưu load class
RUN composer dump-autoload --optimize

# Tạo symlink public/storage
RUN rm -rf /var/www/html/public/storage && php artisan storage:link

# Phân quyền cho thư mục storage và bootstrap/cache để Laravel có thể ghi file
RUN chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache

# Expose port 80
EXPOSE 80

# Chạy Apache
CMD ["apache2-foreground"]
