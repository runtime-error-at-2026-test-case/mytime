#!/bin/sh
set -e

# Render tells the container which port to listen on
PORT="${PORT:-80}"
sed -i "s/^Listen .*/Listen ${PORT}/" /etc/apache2/ports.conf
sed -i "s/<VirtualHost \*:[0-9]*>/<VirtualHost *:${PORT}>/" /etc/apache2/sites-available/000-default.conf

# Cache config from the environment variables, then bring the database schema up to date
php artisan config:cache
php artisan migrate --force

exec apache2-foreground
