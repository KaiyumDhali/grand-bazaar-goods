<?php

/*
 * The storefront runs on a different origin than this API, so browsers need CORS headers.
 * List the allowed storefront origins (comma separated) in CORS_ALLOWED_ORIGINS.
 * Regex patterns (e.g. for preview deployments) go in CORS_ALLOWED_ORIGIN_PATTERNS.
 */
return [

    'paths' => ['api/*'],

    'allowed_methods' => ['*'],

    'allowed_origins' => array_values(array_filter(array_map(
        'trim',
        explode(',', (string) env('CORS_ALLOWED_ORIGINS', 'http://localhost:3000,http://localhost:5173,http://localhost:8080'))
    ))),

    'allowed_origins_patterns' => array_values(array_filter(array_map(
        'trim',
        explode(',', (string) env('CORS_ALLOWED_ORIGIN_PATTERNS', ''))
    ))),

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 3600,

    // The API uses bearer tokens, not cookies.
    'supports_credentials' => false,

];
