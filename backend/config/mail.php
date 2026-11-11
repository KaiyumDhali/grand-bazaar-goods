<?php

/*
 * Used for password-reset e-mails. The default `log` mailer writes the e-mail to
 * storage/logs/laravel.log so local development works without an SMTP server.
 * Switch MAIL_MAILER=smtp (and fill MAIL_HOST etc.) in production.
 */
return [

    'default' => env('MAIL_MAILER', 'log'),

    'mailers' => [

        'smtp' => [
            'transport' => 'smtp',
            'scheme' => env('MAIL_SCHEME'),
            'url' => env('MAIL_URL'),
            'host' => env('MAIL_HOST', '127.0.0.1'),
            'port' => env('MAIL_PORT', 2525),
            'username' => env('MAIL_USERNAME'),
            'password' => env('MAIL_PASSWORD'),
            'timeout' => null,
            'local_domain' => env('MAIL_EHLO_DOMAIN', parse_url((string) env('APP_URL', 'http://localhost'), PHP_URL_HOST)),
        ],

        'log' => [
            'transport' => 'log',
            'channel' => env('MAIL_LOG_CHANNEL'),
        ],

        'array' => [
            'transport' => 'array',
        ],

    ],

    'from' => [
        'address' => env('MAIL_FROM_ADDRESS', 'no-reply@shopio.bd'),
        'name' => env('MAIL_FROM_NAME', env('APP_NAME', 'Shopio.bd')),
    ],

];
