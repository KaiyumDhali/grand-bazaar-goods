<?php

namespace App\Services;

use App\Models\Product;
use Illuminate\Support\Facades\DB;

/**
 * Keeps products.rating / products.reviews_count in step with reviews being added or removed.
 *
 * Seeded products start with a historical average and count that have no review rows behind
 * them, so the average is updated incrementally instead of being recomputed from the reviews table.
 */
class ProductRatingService
{
    public function add(Product $product, int $rating): void
    {
        DB::transaction(function () use ($product, $rating) {
            $locked = Product::query()->whereKey($product->getKey())->lockForUpdate()->firstOrFail();

            $count = $locked->reviews_count;
            $sum = $locked->rating * $count + $rating;

            $locked->reviews_count = $count + 1;
            $locked->rating = round($sum / ($count + 1), 2);
            $locked->save();
        });
    }

    public function remove(Product $product, int $rating): void
    {
        DB::transaction(function () use ($product, $rating) {
            $locked = Product::query()->whereKey($product->getKey())->lockForUpdate()->firstOrFail();

            $count = $locked->reviews_count;

            if ($count <= 1) {
                $locked->reviews_count = 0;
                $locked->rating = 0;
            } else {
                $sum = $locked->rating * $count - $rating;
                $locked->reviews_count = $count - 1;
                $locked->rating = round(min(5, max(0, $sum / ($count - 1))), 2);
            }

            $locked->save();
        });
    }
}
