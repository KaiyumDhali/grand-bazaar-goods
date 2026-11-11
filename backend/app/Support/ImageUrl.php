<?php

namespace App\Support;

class ImageUrl
{
    /**
     * Turn a stored image reference into an absolute URL.
     *
     * Absolute http(s) URLs are returned untouched; paths such as "/images/products/x.jpg"
     * or "/storage/uploads/x.jpg" are served from this API's own host.
     */
    public static function resolve(?string $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        if (preg_match('#^https?://#i', $value) === 1) {
            return $value;
        }

        return url('/'.ltrim($value, '/'));
    }
}
