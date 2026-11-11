<?php

namespace App\Providers;

use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        // General API limit, per signed-in user (or IP for guests).
        RateLimiter::for('api', fn (Request $request) => Limit::perMinute(120)
            ->by($request->user('sanctum')?->id ?: $request->ip()));

        // Brute-force protection for login / register / password reset.
        RateLimiter::for('auth', fn (Request $request) => Limit::perMinute(10)
            ->by(Str::lower((string) $request->input('email')).'|'.$request->ip()));

        RateLimiter::for('contact', fn (Request $request) => Limit::perMinute(5)->by($request->ip()));

        RateLimiter::for('reviews', fn (Request $request) => Limit::perMinute(10)
            ->by($request->user('sanctum')?->id ?: $request->ip()));

        // Order look-ups by number + e-mail are guessable-ish, so keep them slow.
        RateLimiter::for('tracking', fn (Request $request) => Limit::perMinute(20)->by($request->ip()));

        // Password-reset e-mails link to the storefront, not to this API.
        ResetPassword::createUrlUsing(function (object $notifiable, string $token) {
            return config('shop.frontend_url').'/reset-password?token='.$token
                .'&email='.urlencode($notifiable->getEmailForPasswordReset());
        });
    }
}
