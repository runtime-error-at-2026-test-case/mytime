# Instagram Clone API

A full-featured social media API backend built with Laravel 12, inspired by Instagram. This project provides a robust REST API for creating posts, following users, liking content, and more.

## Features

- **User Authentication**: Registration, login, and profile management with JWT-like tokens via Laravel Sanctum
- **Post Management**: Create, read, update, and delete posts with image support via Cloudinary
- **Social Interactions**: 
  - Follow/unfollow users
  - Like posts and comments
  - Comment on posts with nested replies
- **Feed System**: Instagram-like home feed showing posts from followed users
- **User Discovery**: Search users by name, username, or bio
- **Profile Management**: Update user profile with bio and avatar
- **Image Upload**: Cloudinary integration for image storage

## Tech Stack

- **Backend**: Laravel 12 (PHP 8.2+)
- **Database**: SQLite (configurable for MySQL/PostgreSQL)
- **Authentication**: Laravel Sanctum
- **Image Storage**: Cloudinary
- **API**: RESTful API with JSON responses

## Installation

### Prerequisites

- PHP 8.2 or higher
- Composer
- Cloudinary account (for image uploads)

### Setup Steps

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd Social_backend
   ```

2. **Install dependencies**
   ```bash
   composer install
   ```

3. **Environment configuration**
   ```bash
   cp .env.example .env
   ```
   
   Update your `.env` file with your Cloudinary credentials:
   ```env
   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_API_SECRET=your_api_secret
   CLOUDINARY_URL=cloudinary://your_api_key:your_api_secret@your_cloud_name
   FRONTEND_URL=http://localhost:3000
   ```

4. **Generate application key**
   ```bash
   php artisan key:generate
   ```

5. **Run database migrations**
   ```bash
   php artisan migrate
   ```

6. **Start the development server**
   ```bash
   php artisan serve
   ```

The API will be available at `http://localhost:8000`

## API Endpoints

### Authentication
- `POST /api/register` - Register a new user
- `POST /api/login` - Login user
- `POST /api/logout` - Logout user (requires auth)
- `GET /api/user` - Get current user (requires auth)

### Posts
- `GET /api/posts` - Get all posts (paginated)
- `GET /api/feed` - Get user's feed (posts from followed users) (requires auth)
- `POST /api/posts` - Create a new post (requires auth)
- `GET /api/posts/{id}` - Get a specific post
- `PUT /api/posts/{id}` - Update a post (requires auth, owner only)
- `DELETE /api/posts/{id}` - Delete a post (requires auth, owner only)

### Users
- `GET /api/users` - Get all users (except current) (requires auth)
- `GET /api/users/search?q=query` - Search users by name, username, or bio (requires auth)
- `GET /api/users/{identifier}` - Get a specific user profile (identifier can be ID or username)
- `GET /api/users/{identifier}/profile` - Get user profile with follow status (public)
- `GET /api/users/{identifier}/posts` - Get user's posts
- `POST /api/profile/update` - Update current user profile (requires auth)

### Follow System
- `POST /api/users/{identifier}/follow` - Follow/unfollow a user (requires auth)
- `GET /api/users/{identifier}/followers` - Get user's followers (requires auth)
- `GET /api/users/{identifier}/followings` - Get users that user follows (requires auth)
- `GET /api/users/{identifier}/follow-status` - Check if current user follows a user (requires auth)

### Likes
- `POST /api/posts/{post}/like` - Like/unlike a post (requires auth)
- `GET /api/posts/{post}/likes` - Get post likes
- `POST /api/comments/{comment}/like` - Like/unlike a comment (requires auth)
- `GET /api/comments/{comment}/likes` - Get comment likes

### Comments
- `GET /api/posts/{post}/comments` - Get post comments with nested replies
- `POST /api/posts/{post}/comments` - Create a comment (requires auth)
- `DELETE /api/comments/{comment}` - Delete a comment (requires auth, owner only)
- `GET /api/user/comments` - Get current user's comments (requires auth)
- `GET /api/users/{user}/comments` - Get specific user's comments

### Image Upload
- `POST /api/upload-image` - Upload an image to Cloudinary (requires auth)

## Authentication

All protected endpoints require a Bearer token in the Authorization header:

```
Authorization: Bearer {your_token}
```

Tokens are obtained through the `/api/login` or `/api/register` endpoints.

## Example Usage

### Register a user
```bash
curl -X POST http://localhost:8000/api/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "username": "johndoe",
    "email": "john@example.com",
    "password": "password123",
    "password_confirmation": "password123"
  }'
```

### Create a post with image
```bash
curl -X POST http://localhost:8000/api/posts \
  -H "Authorization: Bearer {your_token}" \
  -F "content=My first post" \
  -F "image=@/path/to/image.jpg"
```

### Search users
```bash
curl -X GET "http://localhost:8000/api/users/search?q=john" \
  -H "Authorization: Bearer {your_token}"
```

## Project Structure

```
app/
├── Http/
│   └── Controllers/
│       ├── AuthController.php
│       ├── PostController.php
│       ├── UserController.php
│       ├── FollowController.php
│       ├── LikeController.php
│       ├── CommentController.php
│       └── CloudinaryController.php
├── Models/
│   ├── User.php
│   ├── Post.php
│   ├── Comment.php
│   ├── Like.php
│   └── Follow.php
routes/
├── api.php
└── web.php
```

## Deployment

For production deployment:

1. Set `APP_ENV=production` and `APP_DEBUG=false` in your `.env`
2. Use a production database (MySQL/PostgreSQL recommended)
3. Configure your `FRONTEND_URL` for CORS
4. Set up proper Cloudinary environment variables
5. Run `php artisan config:cache` and `php artisan route:cache`
6. Use a proper web server (Nginx/Apache) instead of `php artisan serve`

## Security Considerations

- Debug routes have been removed for production safety
- API tokens are managed via Laravel Sanctum
- Database migrations are schema-validated
- Input validation on all endpoints
- CORS configuration for frontend integration

## Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

This project is open-sourced software licensed under the MIT license.