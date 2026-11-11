<?php

namespace Database\Seeders;

use App\Models\Coupon;
use Illuminate\Database\Seeder;

class CouponSeeder extends Seeder
{
    /** The four promo codes the storefront already advertises. */
    public function run(): void
    {
        $coupons = [
            ['code' => 'SAVE10', 'label' => '10% off your order', 'type' => Coupon::TYPE_PERCENT, 'value' => 10, 'min_subtotal' => 0],
            ['code' => 'NEW20', 'label' => '20% off for new shoppers', 'type' => Coupon::TYPE_PERCENT, 'value' => 20, 'min_subtotal' => 100],
            ['code' => 'FLAT25', 'label' => '$25 off orders over $200', 'type' => Coupon::TYPE_FIXED, 'value' => 25, 'min_subtotal' => 200],
            ['code' => 'FREESHIP', 'label' => 'Free shipping on any order', 'type' => Coupon::TYPE_FREESHIP, 'value' => 0, 'min_subtotal' => 0],
        ];

        foreach ($coupons as $coupon) {
            Coupon::updateOrCreate(['code' => $coupon['code']], $coupon + ['is_active' => true, 'is_public' => true]);
        }
    }
}
