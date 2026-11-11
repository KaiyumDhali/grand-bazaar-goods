<?php

namespace App\Http\Resources;

use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Mirrors the storefront's `Order` type (src/context/OrdersContext.tsx), plus a few extras
 * (discount, couponCode, paymentStatus). `status` can additionally be "Cancelled".
 *
 * @mixin Order
 */
class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->order_number,
            // Milliseconds since epoch, like the frontend's Date.now().
            'createdAt' => (int) ($this->created_at->getTimestamp() * 1000),
            'createdAtIso' => $this->created_at->toIso8601String(),
            'items' => $this->whenLoaded('items', fn () => $this->items->map(fn ($item) => [
                'id' => (string) ($item->product_id ?? 'item-'.$item->id),
                'title' => $item->title,
                'price' => $item->price,
                'image' => $item->imageUrl(),
                'quantity' => $item->quantity,
            ])->values()->all()),
            'subtotal' => $this->subtotal,
            'discount' => $this->discount,
            'shipping' => $this->shipping,
            'tax' => $this->tax,
            'total' => $this->total,
            'couponCode' => $this->coupon_code,
            'paymentMethod' => $this->paymentMethodLabel(),
            'paymentMethodCode' => $this->payment_method,
            'paymentStatus' => $this->payment_status,
            'status' => $this->status,
            'shippingAddress' => [
                'fullName' => $this->ship_full_name,
                'phone' => $this->ship_phone,
                'email' => $this->ship_email,
                'address' => $this->ship_address,
                'city' => $this->ship_city,
                'postalCode' => $this->ship_postal_code,
                'country' => $this->ship_country,
            ],
            $this->mergeWhen((bool) $request->user('sanctum')?->isAdmin(), [
                'dbId' => $this->id,
                'userId' => $this->user_id,
            ]),
        ];
    }
}
