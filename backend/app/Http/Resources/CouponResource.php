<?php

namespace App\Http\Resources;

use App\Models\Coupon;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Mirrors the storefront's `Coupon` type: code, label, type, value, minSubtotal.
 *
 * @mixin Coupon
 */
class CouponResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'code' => $this->code,
            'label' => $this->label,
            'type' => $this->type,
            'value' => $this->value,
            'minSubtotal' => $this->min_subtotal,
            $this->mergeWhen((bool) $request->user('sanctum')?->isAdmin(), [
                'id' => $this->id,
                'maxUses' => $this->max_uses,
                'usedCount' => $this->used_count,
                'startsAt' => $this->starts_at?->toIso8601String(),
                'expiresAt' => $this->expires_at?->toIso8601String(),
                'isActive' => $this->is_active,
                'isPublic' => $this->is_public,
            ]),
        ];
    }
}
