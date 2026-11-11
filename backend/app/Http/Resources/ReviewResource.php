<?php

namespace App\Http\Resources;

use App\Models\Review;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Mirrors the storefront's `Review` type: id, productId, author, rating, title, body, createdAt (ms).
 *
 * @mixin Review
 */
class ReviewResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id,
            'productId' => (string) $this->product_id,
            'author' => $this->author,
            'rating' => $this->rating,
            'title' => $this->title,
            'body' => $this->body,
            'verifiedPurchase' => $this->verified_purchase,
            'isMine' => $this->user_id !== null && $request->user('sanctum')?->id === $this->user_id,
            'createdAt' => (int) ($this->created_at->getTimestamp() * 1000),
        ];
    }
}
