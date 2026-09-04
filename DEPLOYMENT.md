# Deployment Guide

## Prerequisites for Deployment

Before deploying your Instagram clone, ensure you have:

1. **Cloudinary Account**: For image storage
2. **Production Database**: MySQL or PostgreSQL (recommended for production)
3. **Web Server**: Nginx or Apache
4. **SSL Certificate**: For HTTPS (required for production)
5. **Domain Name**: Your production domain

## Environment Configuration

### 1. Update `.env` for Production

```env
APP_NAME="Instagram Clone"
APP_ENV=production
APP_DEBUG=false
APP_URL=https://your-domain.com

# Database Configuration
DB_CONNECTION=mysql
DB_HOST=your-db-host
DB_PORT=3306
DB_DATABASE=your_database_name
DB_USERNAME=your_db_username
DB_PASSWORD=your_db_password

# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
CLOUDINARY_URL=cloudinary://your_api_key:your_api_secret@your_cloud_name

# Frontend URL for CORS
FRONTEND_URL=https://your-frontend-domain.com
```

### 2. Generate Application Key

```bash
php artisan key:generate
```

### 3. Run Database Migrations

```bash
php artisan migrate --force
```

### 4. Optimize Application

```bash
php artisan config:cache
php artisan route:cache
php artisan view:cache
```

## Web Server Configuration

### Nginx Configuration Example

```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /var/www/html/Social_backend/public;
    index index.php;

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location ~ \.php$ {
        fastcgi_pass unix:/var/run/php/php8.2-fpm.sock;
        fastcgi_index index.php;
        fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
        include fastcgi_params;
    }

    location ~ /\.(?!well-known).* {
        deny all;
    }
}
```

### Apache Configuration Example

```apache
<VirtualHost *:80>
    ServerName your-domain.com
    DocumentRoot /var/www/html/Social_backend/public

    <Directory /var/www/html/Social_backend/public>
        AllowOverride All
        Require all granted
    </Directory>

    ErrorLog ${APACHE_LOG_DIR}/error.log
    CustomLog ${APACHE_LOG_DIR}/access.log combined
</VirtualHost>
```

## Security Considerations

1. **File Permissions**
   ```bash
   chmod -R 755 /var/www/html/Social_backend
   chown -R www-data:www-data /var/www/html/Social_backend
   chmod -R 777 storage bootstrap/cache
   ```

2. **SSL/HTTPS**
   - Use Let's Encrypt for free SSL certificates
   - Force HTTPS redirects

3. **Firewall**
   - Only allow necessary ports (80, 443, 22)
   - Restrict database access

4. **Regular Updates**
   - Keep PHP and Laravel updated
   - Monitor security advisories

## Testing the Deployment

### 1. Test API Endpoints

```bash
# Test root endpoint
curl https://your-domain.com/

# Test registration
curl -X POST https://your-domain.com/api/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","username":"testuser","email":"test@example.com","password":"password123","password_confirmation":"password123"}'

# Test login
curl -X POST https://your-domain.com/api/login \
  -H "Content-Type: application/json" \
  -d '{"login":"test@example.com","password":"password123"}'
```

### 2. Test Image Upload

```bash
curl -X POST https://your-domain.com/api/posts \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "content=Test post" \
  -F "image=@test-image.jpg"
```

### 3. Test Search Functionality

```bash
curl -X GET "https://your-domain.com/api/users/search?q=test" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Monitoring and Maintenance

1. **Log Monitoring**
   - Check Laravel logs: `storage/logs/laravel.log`
   - Monitor server logs

2. **Database Backups**
   - Set up automated backups
   - Test restoration process

3. **Performance Monitoring**
   - Monitor response times
   - Check database query performance
   - Monitor Cloudinary usage

## Troubleshooting

### Common Issues

1. **500 Internal Server Error**
   - Check Laravel logs
   - Verify file permissions
   - Ensure all dependencies are installed

2. **CORS Errors**
   - Verify FRONTEND_URL in .env
   - Check CORS configuration

3. **Image Upload Failures**
   - Verify Cloudinary credentials
   - Check Cloudinary API limits
   - Ensure proper file permissions

4. **Database Connection Issues**
   - Verify database credentials
   - Check database server status
   - Ensure database exists

## Scaling Considerations

For high-traffic deployments:

1. **Load Balancing**
   - Use multiple application servers
   - Implement load balancer

2. **Caching**
   - Implement Redis for caching
   - Use CDN for static assets

3. **Database Optimization**
   - Use read replicas
   - Implement database indexing
   - Consider database sharding

4. **Queue System**
   - Implement Laravel queues for background jobs
   - Use Redis or Amazon SQS

## Support

For issues or questions:
- Check Laravel documentation: https://laravel.com/docs
- Review Cloudinary documentation: https://cloudinary.com/documentation
- Check application logs for detailed error information