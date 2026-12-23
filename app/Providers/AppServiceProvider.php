<?php

namespace App\Providers;

use App\Services\VisitorAddress;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        ResetPassword::createUrlUsing(function (object $notifiable, string $token) {
            return config('app.frontend_url')."/password-reset/$token?email={$notifiable->getEmailForPasswordReset()}";
        });

        $this->configureRateLimits();
    }

    // How often one visitor (before login) or one account (after login) may call
    // the API. Used in routes/api.php as 'throttle:<name>'; 'api' covers every route.
    private function configureRateLimits(): void
    {
        $visitor = fn (Request $r) => hash('sha256', VisitorAddress::network(VisitorAddress::of($r)));
        $account = fn (Request $r) => $r->user() ? 'user:' . $r->user()->id : 'net:' . $visitor($r);

        // retry_after is what the login page uses for its countdown
        $tooMany = fn (Request $r, array $headers) => response()->json([
            'message' => 'Too many requests. Please wait a while and try again.',
            'retry_after' => (int) ($headers['Retry-After'] ?? 60),
        ], 429, $headers);

        RateLimiter::for('api', fn (Request $r) => Limit::perMinute(120)->by($account($r))->response($tooMany));

        // Every attempt counts, so a burst can't slip in before LoginThrottle has counted it
        RateLimiter::for('login', fn (Request $r) => Limit::perMinute(30)->by($visitor($r))->response($tooMany));

        // All attempts (stops bulk checking of emails), and separately new accounts
        RateLimiter::for('register', fn (Request $r) => [
            Limit::perMinutes(10, 30)->by('try:' . $visitor($r))->response($tooMany),
            Limit::perHour(10)->by('new:' . $visitor($r))->response($tooMany)
                ->after(fn ($response) => $response->getStatusCode() === 201),
        ]);

        // Only requests that carry a file, so text posts and name changes are free
        RateLimiter::for('uploads', fn (Request $r) => $r->allFiles() || $r->is('api/upload-image')
            ? [
                Limit::perHour(20)->by('hour:' . $account($r))->response($tooMany),
                Limit::perDay(60)->by('day:' . $account($r))->response($tooMany),
            ]
            : Limit::none());

        // Counts every try, so a burst can't slip in before the 5-try block has counted it
        RateLimiter::for('password', fn (Request $r) => Limit::perMinute(10)->by($account($r))->response($tooMany));

        RateLimiter::for('comments', fn (Request $r) => Limit::perMinute(20)->by($account($r))->response($tooMany));
    }
}
