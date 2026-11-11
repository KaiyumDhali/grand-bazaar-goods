<?php

use App\Http\Controllers\Api\Admin;
use App\Http\Controllers\Api\AddressController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CartController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\CheckoutController;
use App\Http\Controllers\Api\ContactController;
use App\Http\Controllers\Api\CouponController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\RecentlyViewedController;
use App\Http\Controllers\Api\ReviewController;
use App\Http\Controllers\Api\WishlistController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Shopio.bd REST API  —  base URL: /api/v1
|--------------------------------------------------------------------------
| Auth: `Authorization: Bearer <token>` (Laravel Sanctum personal access token).
| Send `Accept: application/json` on every request.
*/

Route::prefix('v1')->middleware('throttle:api')->group(function () {

    Route::get('health', fn () => response()->json(['status' => 'ok', 'time' => now()->toIso8601String()]));

    // ---------------------------------------------------------------- Auth
    Route::prefix('auth')->group(function () {
        Route::middleware('throttle:auth')->group(function () {
            Route::post('register', [AuthController::class, 'register']);
            Route::post('login', [AuthController::class, 'login']);
            Route::post('forgot-password', [AuthController::class, 'forgotPassword']);
            Route::post('reset-password', [AuthController::class, 'resetPassword']);
        });

        Route::middleware('auth:sanctum')->group(function () {
            Route::post('logout', [AuthController::class, 'logout']);
            Route::get('me', [AuthController::class, 'me']);
            Route::put('profile', [AuthController::class, 'updateProfile']);
            Route::put('password', [AuthController::class, 'changePassword']);
        });
    });

    // ------------------------------------------------------------- Catalog (public)
    Route::get('categories', [CategoryController::class, 'index']);
    Route::get('categories/{slug}', [CategoryController::class, 'show']);

    Route::get('products', [ProductController::class, 'index']);
    Route::get('products/suggest', [ProductController::class, 'suggest']);
    Route::get('products/{product}', [ProductController::class, 'show'])->whereNumber('product');
    Route::get('products/{product}/related', [ProductController::class, 'related'])->whereNumber('product');
    Route::get('deals', [ProductController::class, 'deals']);

    Route::get('products/{product}/reviews', [ReviewController::class, 'index'])->whereNumber('product');
    Route::post('products/{product}/reviews', [ReviewController::class, 'store'])
        ->whereNumber('product')
        ->middleware('throttle:reviews');

    // ------------------------------------------------- Promo codes, quotes, contact (public)
    Route::get('coupons', [CouponController::class, 'index']);
    Route::post('coupons/validate', [CouponController::class, 'validateCode']);
    Route::post('checkout/quote', [CheckoutController::class, 'quote']);
    Route::post('contact', [ContactController::class, 'store'])->middleware('throttle:contact');

    // Guests can check out and track an order with its number + e-mail.
    Route::post('orders', [OrderController::class, 'store']);
    Route::get('orders/track', [OrderController::class, 'track'])->middleware('throttle:tracking');

    // ------------------------------------------------------- Signed-in customers
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('orders', [OrderController::class, 'index']);
        Route::get('orders/{orderNumber}', [OrderController::class, 'show'])->where('orderNumber', 'SHP-[0-9]{8}');
        Route::post('orders/{orderNumber}/cancel', [OrderController::class, 'cancel'])->where('orderNumber', 'SHP-[0-9]{8}');

        Route::get('cart', [CartController::class, 'index']);
        Route::post('cart/items', [CartController::class, 'store']);
        Route::post('cart/merge', [CartController::class, 'merge']);
        Route::patch('cart/items/{productId}', [CartController::class, 'update'])->whereNumber('productId');
        Route::delete('cart/items/{productId}', [CartController::class, 'destroy'])->whereNumber('productId');
        Route::delete('cart', [CartController::class, 'clear']);

        Route::get('wishlist', [WishlistController::class, 'index']);
        Route::post('wishlist/{product}', [WishlistController::class, 'toggle'])->whereNumber('product');
        Route::delete('wishlist/{product}', [WishlistController::class, 'destroy'])->whereNumber('product');
        Route::delete('wishlist', [WishlistController::class, 'clear']);

        Route::get('recently-viewed', [RecentlyViewedController::class, 'index']);
        Route::post('recently-viewed', [RecentlyViewedController::class, 'store']);
        Route::delete('recently-viewed', [RecentlyViewedController::class, 'clear']);

        Route::apiResource('addresses', AddressController::class);

        // Owners may delete their own review; admins may delete any.
        Route::delete('reviews/{review}', [ReviewController::class, 'destroy'])->whereNumber('review');
    });

    // ------------------------------------------------------------------ Admin
    Route::prefix('admin')->middleware(['auth:sanctum', 'admin'])->group(function () {
        Route::get('dashboard', Admin\DashboardController::class);

        Route::apiResource('categories', Admin\CategoryController::class);
        Route::apiResource('products', Admin\ProductController::class);
        Route::apiResource('coupons', Admin\CouponController::class);
        Route::apiResource('orders', Admin\OrderController::class)->only(['index', 'show', 'update']);

        Route::get('reviews', [Admin\ReviewController::class, 'index']);

        Route::get('messages', [Admin\ContactMessageController::class, 'index']);
        Route::patch('messages/{message}', [Admin\ContactMessageController::class, 'update']);
        Route::delete('messages/{message}', [Admin\ContactMessageController::class, 'destroy']);

        Route::get('users', [Admin\UserController::class, 'index']);

        Route::post('uploads', [Admin\UploadController::class, 'store']);
    });
});
