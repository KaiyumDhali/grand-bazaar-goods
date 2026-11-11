<?php

namespace App\Services;

use App\Models\Coupon;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class CouponService
{
    /**
     * Find a coupon by code and make sure it can be used on a cart of this size.
     *
     * @throws ValidationException with a customer-friendly message under `couponCode`
     */
    public function validate(string $code, int $subtotalCents, bool $lock = false): Coupon
    {
        $query = Coupon::query()->where('code', Str::upper(trim($code)));

        if ($lock) {
            $query->lockForUpdate();
        }

        $coupon = $query->first();

        if (! $coupon || ! $coupon->is_active) {
            $this->fail('Invalid promo code');
        }

        if ($coupon->starts_at && $coupon->starts_at->isFuture()) {
            $this->fail('This promo code is not active yet');
        }

        if ($coupon->expires_at && $coupon->expires_at->isPast()) {
            $this->fail('This promo code has expired');
        }

        if ($coupon->max_uses !== null && $coupon->used_count >= $coupon->max_uses) {
            $this->fail('This promo code has reached its usage limit');
        }

        if ($subtotalCents < $coupon->minSubtotalCents()) {
            $this->fail('Requires a minimum subtotal of '.$this->formatMoney($coupon->min_subtotal));
        }

        return $coupon;
    }

    private function formatMoney(float $amount): string
    {
        $formatted = rtrim(rtrim(number_format($amount, 2, '.', ''), '0'), '.');

        return config('shop.currency_symbol').$formatted;
    }

    private function fail(string $message): never
    {
        throw ValidationException::withMessages(['couponCode' => [$message]]);
    }
}
