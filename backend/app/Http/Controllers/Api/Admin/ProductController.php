<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ProductController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $v = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'category' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', 'in:active,inactive'],
            'lowStock' => ['nullable', 'boolean'],
            'perPage' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = Product::query()->with(['category', 'images'])->orderByDesc('id');

        if (! empty($v['q'])) {
            $term = '%'.addcslashes(trim($v['q']), '%_\\').'%';
            $query->where(fn ($w) => $w->where('title', 'like', $term)
                ->orWhere('sku', 'like', $term)
                ->orWhere('brand', 'like', $term));
        }

        if (! empty($v['category'])) {
            $query->whereHas('category', fn ($c) => $c->where('slug', $v['category']));
        }

        if (($v['status'] ?? null) === 'active') {
            $query->where('is_active', true);
        } elseif (($v['status'] ?? null) === 'inactive') {
            $query->where('is_active', false);
        }

        if ($request->boolean('lowStock')) {
            $query->where('stock', '<=', config('shop.low_stock_threshold'));
        }

        return ProductResource::collection($query->paginate($v['perPage'] ?? 20)->withQueryString());
    }

    public function show(Product $product): ProductResource
    {
        return new ProductResource($product->load(['category', 'images']));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);

        $product = DB::transaction(function () use ($data) {
            $product = Product::create($data['attributes']);
            $this->syncImages($product, $data['images']);

            return $product;
        });

        return (new ProductResource($product->load(['category', 'images'])))->response()->setStatusCode(201);
    }

    public function update(Request $request, Product $product): ProductResource
    {
        $data = $this->validated($request, $product);

        DB::transaction(function () use ($product, $data) {
            $product->update($data['attributes']);

            if ($data['images'] !== null) {
                $this->syncImages($product, $data['images']);
            }
        });

        return new ProductResource($product->refresh()->load(['category', 'images']));
    }

    public function destroy(Product $product): JsonResponse
    {
        // Past orders keep their own title/price/image snapshot, so deleting is safe.
        $product->delete();

        return response()->json(['message' => 'Product deleted.']);
    }

    /**
     * @return array{attributes: array<string, mixed>, images: ?array<int, string>}
     */
    private function validated(Request $request, ?Product $product = null): array
    {
        $r = $product ? 'sometimes' : 'required';

        $data = $request->validate([
            'categoryId' => [$r, 'integer', 'exists:categories,id'],
            'sku' => ['nullable', 'string', 'max:64', Rule::unique('products', 'sku')->ignore($product?->id)],
            'title' => [$r, 'string', 'max:255'],
            'brand' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'features' => ['nullable', 'array', 'max:20'],
            'features.*' => ['string', 'max:200'],
            'price' => [$r, 'numeric', 'min:0', 'max:99999999'],
            'oldPrice' => ['nullable', 'numeric', 'min:0', 'max:99999999', function (string $attribute, mixed $value, \Closure $fail) use ($request, $product) {
                $price = $request->input('price', $product?->price);

                if ($value !== null && is_numeric($price) && (float) $value <= (float) $price) {
                    $fail('The old price must be higher than the current price.');
                }
            }],
            'stock' => [$r, 'integer', 'min:0', 'max:1000000'],
            'prime' => ['sometimes', 'boolean'],
            'badge' => ['nullable', 'string', 'max:50'],
            'isActive' => ['sometimes', 'boolean'],
            'images' => ['nullable', 'array', 'max:10'],
            'images.*' => ['string', 'max:500', 'regex:#^(https?://|/)#i'],
        ]);

        $map = ['categoryId' => 'category_id', 'oldPrice' => 'old_price', 'isActive' => 'is_active'];

        $attributes = [];
        foreach ($data as $key => $value) {
            if ($key === 'images') {
                continue;
            }
            $attributes[$map[$key] ?? $key] = $value;
        }

        return [
            'attributes' => $attributes,
            'images' => array_key_exists('images', $data) ? array_values($data['images'] ?? []) : null,
        ];
    }

    /**
     * Replace the gallery. The first URL becomes the main picture.
     *
     * @param  array<int, string>  $urls
     */
    private function syncImages(Product $product, array $urls): void
    {
        $product->images()->delete();

        foreach ($urls as $i => $url) {
            $product->images()->create(['url' => $url, 'sort_order' => $i]);
        }
    }
}
