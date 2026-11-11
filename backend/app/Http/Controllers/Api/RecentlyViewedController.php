<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use App\Models\RecentlyViewed;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class RecentlyViewedController extends Controller
{
    /** Same cap as the storefront's RecentlyViewedContext. */
    private const MAX = 8;

    public function index(Request $request): AnonymousResourceCollection
    {
        $products = $request->user()
            ->recentlyViewed()
            ->with(['product.category', 'product.images'])
            ->orderByDesc('viewed_at')
            ->orderByDesc('id')
            ->limit(self::MAX)
            ->get()
            ->pluck('product')
            ->filter(fn (?Product $product) => $product && $product->is_active)
            ->values();

        return ProductResource::collection($products);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['productId' => ['required', 'integer', 'min:1']]);

        $user = $request->user();
        $product = Product::query()->active()->findOrFail($data['productId']);

        RecentlyViewed::query()->updateOrCreate(
            ['user_id' => $user->id, 'product_id' => $product->id],
            ['viewed_at' => now()],
        );

        // Keep only the newest MAX entries.
        $stale = RecentlyViewed::query()
            ->where('user_id', $user->id)
            ->orderByDesc('viewed_at')
            ->orderByDesc('id')
            ->skip(self::MAX)
            ->take(PHP_INT_MAX)
            ->pluck('id');

        if ($stale->isNotEmpty()) {
            RecentlyViewed::query()->whereKey($stale->all())->delete();
        }

        return response()->json(['message' => 'Recorded.'], 201);
    }

    public function clear(Request $request): JsonResponse
    {
        $request->user()->recentlyViewed()->delete();

        return response()->json(['message' => 'Cleared.']);
    }
}
