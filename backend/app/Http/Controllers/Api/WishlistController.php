<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use App\Models\WishlistItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class WishlistController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $products = $request->user()
            ->wishlistItems()
            ->with(['product.category', 'product.images'])
            ->latest()
            ->latest('id')
            ->get()
            ->pluck('product')
            ->filter(fn (?Product $product) => $product && $product->is_active)
            ->values();

        return ProductResource::collection($products);
    }

    /** Add the product, or remove it if it is already saved. Returns the new state. */
    public function toggle(Request $request, int $product): JsonResponse
    {
        $user = $request->user();
        $model = Product::query()->active()->findOrFail($product);

        $existing = WishlistItem::query()
            ->where('user_id', $user->id)
            ->where('product_id', $model->id)
            ->first();

        if ($existing) {
            $existing->delete();
            $added = false;
        } else {
            WishlistItem::create(['user_id' => $user->id, 'product_id' => $model->id]);
            $added = true;
        }

        return response()->json([
            'added' => $added,
            'count' => $user->wishlistItems()->count(),
        ]);
    }

    public function destroy(Request $request, int $product): JsonResponse
    {
        $user = $request->user();

        WishlistItem::query()->where('user_id', $user->id)->where('product_id', $product)->delete();

        return response()->json(['count' => $user->wishlistItems()->count()]);
    }

    public function clear(Request $request): JsonResponse
    {
        $request->user()->wishlistItems()->delete();

        return response()->json(['count' => 0]);
    }
}
