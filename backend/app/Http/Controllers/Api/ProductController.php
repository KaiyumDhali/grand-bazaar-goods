<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ProductController extends Controller
{
    /**
     * Search + filter + sort + paginate. Query parameters mirror the storefront's search page:
     * q, category (slug, comma separated for several), minPrice, maxPrice, minRating, prime,
     * inStock, sort (relevance | price-asc | price-desc | rating | newest), perPage, page.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $v = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'category' => ['nullable', 'string', 'max:200'],
            'minPrice' => ['nullable', 'numeric', 'min:0'],
            'maxPrice' => ['nullable', 'numeric', 'min:0'],
            'minRating' => ['nullable', 'numeric', 'min:0', 'max:5'],
            'prime' => ['nullable', 'boolean'],
            'inStock' => ['nullable', 'boolean'],
            'sort' => ['nullable', 'in:relevance,featured,price-asc,price-desc,rating,newest'],
            'perPage' => ['nullable', 'integer', 'min:1', 'max:60'],
        ]);

        $query = Product::query()->active()->with(['category', 'images']);

        if (! empty($v['q'])) {
            $term = '%'.addcslashes(trim($v['q']), '%_\\').'%';
            $query->where(function ($w) use ($term) {
                $w->where('title', 'like', $term)
                    ->orWhere('brand', 'like', $term)
                    ->orWhereHas('category', fn ($c) => $c->where('name', 'like', $term)->orWhere('slug', 'like', $term));
            });
        }

        if (! empty($v['category'])) {
            $slugs = array_filter(array_map('trim', explode(',', $v['category'])));
            $query->whereHas('category', fn ($c) => $c->whereIn('slug', $slugs));
        }

        if (isset($v['minPrice'])) {
            $query->where('price', '>=', $v['minPrice']);
        }
        if (isset($v['maxPrice'])) {
            $query->where('price', '<=', $v['maxPrice']);
        }
        if (isset($v['minRating'])) {
            $query->where('rating', '>=', $v['minRating']);
        }
        if ($request->has('prime') && $request->boolean('prime')) {
            $query->where('prime', true);
        }
        if ($request->has('inStock') && $request->boolean('inStock')) {
            $query->where('stock', '>', 0);
        }

        match ($v['sort'] ?? 'relevance') {
            'price-asc' => $query->orderBy('price')->orderBy('id'),
            'price-desc' => $query->orderByDesc('price')->orderBy('id'),
            'rating' => $query->orderByDesc('rating')->orderByDesc('reviews_count')->orderBy('id'),
            'newest' => $query->orderByDesc('id'),
            default => $query->orderByDesc('reviews_count')->orderBy('id'),
        };

        $products = $query->paginate($v['perPage'] ?? 12)->withQueryString();

        return ProductResource::collection($products);
    }

    public function show(int $product): ProductResource
    {
        $model = Product::query()->active()->with(['category', 'images'])->findOrFail($product);

        return new ProductResource($model);
    }

    public function related(int $product): AnonymousResourceCollection
    {
        $model = Product::query()->active()->findOrFail($product);

        $related = Product::query()
            ->active()
            ->with(['category', 'images'])
            ->where('category_id', $model->category_id)
            ->whereKeyNot($model->id)
            ->orderByDesc('reviews_count')
            ->limit(8)
            ->get();

        return ProductResource::collection($related);
    }

    /** Today's Deals page: discounted products (best discount first) plus a few others. */
    public function deals(Request $request): JsonResponse
    {
        $deals = Product::query()
            ->active()
            ->with(['category', 'images'])
            ->whereNotNull('old_price')
            ->whereColumn('old_price', '>', 'price')
            ->orderByRaw('(old_price - price) / old_price desc')
            ->limit(40)
            ->get();

        $others = Product::query()
            ->active()
            ->with(['category', 'images'])
            ->where(fn ($q) => $q->whereNull('old_price')->orWhereColumn('old_price', '<=', 'price'))
            ->orderByDesc('reviews_count')
            ->limit(12)
            ->get();

        return response()->json([
            'deals' => ProductResource::collection($deals)->resolve($request),
            'others' => ProductResource::collection($others)->resolve($request),
            // The storefront's countdown runs until the end of the day.
            'endsAt' => now()->endOfDay()->toIso8601String(),
        ]);
    }

    /** Lightweight type-ahead for the header search box. */
    public function suggest(Request $request): JsonResponse
    {
        $data = $request->validate(['q' => ['required', 'string', 'min:2', 'max:100']]);
        $term = '%'.addcslashes(trim($data['q']), '%_\\').'%';

        $suggestions = Product::query()
            ->active()
            ->where('title', 'like', $term)
            ->orderByDesc('reviews_count')
            ->limit(8)
            ->get(['id', 'title'])
            ->map(fn (Product $p) => ['id' => (string) $p->id, 'title' => $p->title])
            ->values();

        return response()->json(['data' => $suggestions]);
    }
}
