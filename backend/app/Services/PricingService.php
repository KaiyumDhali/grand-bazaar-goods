<?php

namespace App\Services;

use App\Models\Coupon;

/**
 * Single source of truth for order totals. Prices always come from the database, never from
 * the client. All arithmetic is done in integer cents; floats only appear in the output.
 *
 * Rules (identical to the storefront's checkout page):
 *   discount = coupon discount on the subtotal
 *   shipping = 0 when a free-shipping coupon applies, the cart is empty, or subtotal > threshold; else flat fee
 *   tax      = tax_rate * (subtotal - discount)
 *   total    = subtotal - discount + shipping + tax
 */
class PricingService
{
    /**
     * @param  iterable<array{product: \App\Models\Product, quantity: int}>  $lines
     */
    public function subtotalCents(iterable $lines): int
    {
        $total = 0;

        foreach ($lines as $line) {
            $total += $line['product']->priceCents() * $line['quantity'];
        }

        return $total;
    }

    /**
     * @return array{subtotal: float, discount: float, shipping: float, tax: float, total: float, freeShipping: bool}
     */
    public function quote(int $subtotalCents, ?Coupon $coupon = null): array
    {
        $discount = $coupon ? min($coupon->discountCents($subtotalCents), $subtotalCents) : 0;

        $thresholdCents = (int) round(config('shop.free_shipping_threshold') * 100);
        $freeShipping = ($coupon?->grantsFreeShipping() ?? false)
            || $subtotalCents === 0
            || $subtotalCents > $thresholdCents;

        $shipping = $freeShipping ? 0 : (int) round(config('shop.shipping_flat') * 100);
        $tax = (int) round(($subtotalCents - $discount) * config('shop.tax_rate'));
        $total = $subtotalCents - $discount + $shipping + $tax;

        return [
            'subtotal' => $this->toMoney($subtotalCents),
            'discount' => $this->toMoney($discount),
            'shipping' => $this->toMoney($shipping),
            'tax' => $this->toMoney($tax),
            'total' => $this->toMoney($total),
            'freeShipping' => $freeShipping,
        ];
    }

    private function toMoney(int $cents): float
    {
        return round($cents / 100, 2);
    }
}
