<?php

/*
 * Store-wide business rules. These mirror the numbers the storefront already shows
 * (5% tax, $5.99 shipping, free shipping above $50) so quotes match what customers see.
 */
return [

    'currency' => env('SHOP_CURRENCY', 'USD'),

    'currency_symbol' => env('SHOP_CURRENCY_SYMBOL', '$'),

    // Fraction applied to (subtotal - discount).
    'tax_rate' => (float) env('SHOP_TAX_RATE', 0.05),

    // Flat shipping fee charged when the subtotal does not exceed the threshold.
    'shipping_flat' => (float) env('SHOP_SHIPPING_FLAT', 5.99),

    // Orders with a subtotal strictly above this amount ship free.
    'free_shipping_threshold' => (float) env('SHOP_FREE_SHIPPING_THRESHOLD', 50),

    // Highest quantity of one product allowed in a single cart line.
    'max_line_quantity' => 99,

    // Products at or below this stock level appear in the admin "low stock" list.
    'low_stock_threshold' => (int) env('SHOP_LOW_STOCK_THRESHOLD', 5),

    // Used to build the link inside password-reset e-mails.
    'frontend_url' => rtrim((string) env('FRONTEND_URL', 'http://localhost:3000'), '/'),

    // Account created by `php artisan db:seed`. Read through config() so `config:cache` works.
    'admin' => [
        'name' => env('ADMIN_NAME', 'Store Admin'),
        'email' => env('ADMIN_EMAIL', 'admin@shopio.bd'),
        'password' => env('ADMIN_PASSWORD'),
    ],

];
