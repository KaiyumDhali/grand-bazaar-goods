<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\CouponResource;
use App\Models\Coupon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class CouponController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        return CouponResource::collection(Coupon::query()->orderByDesc('id')->get());
    }

    public function store(Request $request): JsonResponse
    {
        $coupon = Coupon::create($this->validated($request));

        return (new CouponResource($coupon))->response()->setStatusCode(201);
    }

    public function show(Coupon $coupon): CouponResource
    {
        return new CouponResource($coupon);
    }

    public function update(Request $request, Coupon $coupon): CouponResource
    {
        $coupon->update($this->validated($request, $coupon));

        return new CouponResource($coupon->refresh());
    }

    public function destroy(Coupon $coupon): JsonResponse
    {
        // Orders keep the code as plain text, so removing the coupon does not affect order history.
        $coupon->delete();

        return response()->json(['message' => 'Coupon deleted.']);
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, ?Coupon $coupon = null): array
    {
        $r = $coupon ? 'sometimes' : 'required';

        if (is_string($request->input('code'))) {
            $request->merge(['code' => Str::upper(trim($request->input('code')))]);
        }

        $type = $request->input('type', $coupon?->type);

        $data = $request->validate([
            'code' => [$r, 'string', 'max:50', 'regex:/^[A-Z0-9_-]+$/', Rule::unique('coupons', 'code')->ignore($coupon?->id)],
            'label' => [$r, 'string', 'max:255'],
            'type' => [$r, Rule::in(Coupon::TYPES)],
            'value' => [$r, 'numeric', 'min:0', $type === Coupon::TYPE_PERCENT ? 'max:100' : 'max:99999999'],
            'minSubtotal' => ['sometimes', 'numeric', 'min:0'],
            'maxUses' => ['nullable', 'integer', 'min:1'],
            'startsAt' => ['nullable', 'date'],
            // Compare with startsAt only when one is sent; otherwise the expiry just has to be in the future.
            'expiresAt' => ['nullable', 'date', $request->filled('startsAt') ? 'after:startsAt' : 'after:now'],
            'isActive' => ['sometimes', 'boolean'],
            'isPublic' => ['sometimes', 'boolean'],
        ]);

        $map = [
            'minSubtotal' => 'min_subtotal',
            'maxUses' => 'max_uses',
            'startsAt' => 'starts_at',
            'expiresAt' => 'expires_at',
            'isActive' => 'is_active',
            'isPublic' => 'is_public',
        ];

        $out = [];
        foreach ($data as $key => $value) {
            $out[$map[$key] ?? $key] = $value;
        }

        return $out;
    }
}
