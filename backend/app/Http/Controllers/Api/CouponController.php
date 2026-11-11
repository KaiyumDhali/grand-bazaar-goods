<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CouponResource;
use App\Models\Coupon;
use App\Services\CouponService;
use App\Services\PricingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class CouponController extends Controller
{
    public function __construct(
        private readonly CouponService $coupons,
        private readonly PricingService $pricing,
    ) {}

    /** Promo codes the storefront may advertise ("Try: SAVE10, NEW20, ..."). */
    public function index(): AnonymousResourceCollection
    {
        $coupons = Coupon::query()
            ->where('is_active', true)
            ->where('is_public', true)
            ->where(fn ($q) => $q->whereNull('starts_at')->orWhere('starts_at', '<=', now()))
            ->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', now()))
            ->where(fn ($q) => $q->whereNull('max_uses')->orWhereColumn('used_count', '<', 'max_uses'))
            ->orderBy('code')
            ->get();

        return CouponResource::collection($coupons);
    }

    /**
     * Check a code against a cart subtotal. The final discount is always recalculated from the
     * database when the order is placed; this endpoint only powers the promo box.
     */
    public function validateCode(Request $request): JsonResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:50'],
            'subtotal' => ['required', 'numeric', 'min:0'],
        ]);

        $subtotalCents = (int) round($data['subtotal'] * 100);
        $coupon = $this->coupons->validate($data['code'], $subtotalCents);
        $quote = $this->pricing->quote($subtotalCents, $coupon);

        return response()->json([
            'valid' => true,
            'message' => "{$coupon->code} applied — {$coupon->label}",
            'coupon' => (new CouponResource($coupon))->resolve($request),
            'discount' => $quote['discount'],
            'freeShipping' => $coupon->grantsFreeShipping(),
        ]);
    }
}
