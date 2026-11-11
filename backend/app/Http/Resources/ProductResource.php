<?php

namespace App\Http\Resources;

use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Mirrors the storefront's `Product` type (src/data/mock.ts):
 * id, title, image, images, price, oldPrice, rating, reviews, prime, badge, brand,
 * description, features, inStock, category (slug).
 *
 * @mixin Product
 */
class ProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $images = $this->relationLoaded('images')
            ? $this->images->map(fn ($image) => $image->fullUrl())->filter()->values()->all()
            : [];

        $isAdmin = (bool) $request->user('sanctum')?->isAdmin();

        return [
            'id' => (string) $this->id,
            'title' => $this->title,
            'image' => $images[0] ?? null,
            'images' => $images,
            'price' => $this->price,
            'oldPrice' => $this->old_price,
            'rating' => round($this->rating, 1),
            'reviews' => $this->reviews_count,
            'prime' => $this->prime,
            'badge' => $this->badge,
            'brand' => $this->brand,
            'description' => $this->description,
            'features' => $this->features ?? [],
            'inStock' => $this->stock > 0,
            'category' => $this->whenLoaded('category', fn () => $this->category->slug),
            'categoryName' => $this->whenLoaded('category', fn () => $this->category->name),
            // Back-office fields are only exposed to administrators.
            $this->mergeWhen($isAdmin, [
                'sku' => $this->sku,
                'stock' => $this->stock,
                'isActive' => $this->is_active,
                'categoryId' => $this->category_id,
                'createdAt' => $this->created_at?->toIso8601String(),
                'updatedAt' => $this->updated_at?->toIso8601String(),
            ]),
        ];
    }
}
