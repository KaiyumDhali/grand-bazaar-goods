<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\QuoteRequest;
use App\Models\CartItem;
use App\Models\Product;
use App\Models\User;
use App\Services\CouponService;
use App\Services\PricingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

/**
 * Server-side cart for signed-in customers. Item shape matches the storefront's `CartItem`
 * (id, title, price, image, quantity) plus totalCount / totalPrice.
 */
class CartController extends Controller
{
    public function __construct(
        private readonly PricingService $pricing,
        private readonly CouponService $coupons,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $request->validate(['couponCode' => ['nullable', 'string', 'max:50']]);

        return $this->payload($request->user(), $request->query('couponCode'));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'productId' => ['required', 'integer', 'min:1'],
            'quantity' => ['nullable', 'integer', 'min:1', 'max:'.config('shop.max_line_quantity')],
        ]);

        $user = $request->user();
        $product = $this->activeProduct((int) $data['productId']);

        $item = CartItem::query()->firstOrNew(['user_id' => $user->id, 'product_id' => $product->id]);
        $quantity = min(
            config('shop.max_line_quantity'),
            (int) ($item->quantity ?? 0) + (int) ($data['quantity'] ?? 1),
        );

        $this->assertInStock($product, $quantity);

        $item->quantity = $quantity;
        $item->save();

        return $this->payload($user);
    }

    /** Set an absolute quantity. A quantity of 0 removes the line (like the storefront's cart). */
    public function update(Request $request, int $productId): JsonResponse
    {
        $data = $request->validate([
            'quantity' => ['required', 'integer', 'min:0', 'max:'.config('shop.max_line_quantity')],
        ]);

        $user = $request->user();
        $item = CartItem::query()->where('user_id', $user->id)->where('product_id', $productId)->firstOrFail();

        if ((int) $data['quantity'] === 0) {
            $item->delete();
        } else {
            $this->assertInStock($this->activeProduct($productId), (int) $data['quantity']);
            $item->update(['quantity' => (int) $data['quantity']]);
        }

        return $this->payload($user);
    }

    public function destroy(Request $request, int $productId): JsonResponse
    {
        $user = $request->user();

        CartItem::query()->where('user_id', $user->id)->where('product_id', $productId)->delete();

        return $this->payload($user);
    }

    public function clear(Request $request): JsonResponse
    {
        $user = $request->user();

        CartItem::query()->where('user_id', $user->id)->delete();

        return $this->payload($user);
    }

    /**
     * Fold a guest's local (browser) cart into the account right after sign-in.
     * Quantities are added together and capped at the available stock.
     */
    public function merge(QuoteRequest $request): JsonResponse
    {
        $user = $request->user();

        foreach ($request->cartItems() as $line) {
            $product = Product::query()->active()->find($line['productId']);

            if (! $product || $product->stock < 1) {
                continue;
            }

            $item = CartItem::query()->firstOrNew(['user_id' => $user->id, 'product_id' => $product->id]);
            $item->quantity = min(
                config('shop.max_line_quantity'),
                $product->stock,
                (int) ($item->quantity ?? 0) + $line['quantity'],
            );
            $item->save();
        }

        return $this->payload($user);
    }

    private function activeProduct(int $id): Product
    {
        $product = Product::query()->active()->find($id);

        if (! $product) {
            throw ValidationException::withMessages(['productId' => ['This product is not available.']]);
        }

        return $product;
    }

    private function assertInStock(Product $product, int $quantity): void
    {
        if ($product->stock < $quantity) {
            throw ValidationException::withMessages([
                'quantity' => [$product->stock > 0
                    ? "Only {$product->stock} unit(s) of \"{$product->title}\" left in stock."
                    : "\"{$product->title}\" is out of stock."],
            ]);
        }
    }

    private function payload(User $user, ?string $couponCode = null): JsonResponse
    {
        $cartItems = $user->cartItems()
            ->with('product.images')
            ->orderBy('id')
            ->get()
            ->filter(fn (CartItem $item) => $item->product && $item->product->is_active)
            ->values();

        $lines = $cartItems->map(fn (CartItem $item) => [
            'product' => $item->product,
            'quantity' => $item->quantity,
        ])->all();

        $subtotalCents = $this->pricing->subtotalCents($lines);
        $coupon = filled($couponCode) ? $this->coupons->validate($couponCode, $subtotalCents) : null;
        $totals = $this->pricing->quote($subtotalCents, $coupon);

        return response()->json([
            'items' => $cartItems->map(fn (CartItem $item) => [
                'id' => (string) $item->product_id,
                'title' => $item->product->title,
                'price' => $item->product->price,
                'image' => $item->product->images->first()?->fullUrl(),
                'quantity' => $item->quantity,
                'inStock' => $item->product->stock >= $item->quantity,
            ])->all(),
            'totalCount' => $cartItems->sum('quantity'),
            'totalPrice' => $totals['subtotal'],
            'coupon' => $coupon ? ['code' => $coupon->code, 'label' => $coupon->label] : null,
            'totals' => $totals,
        ]);
    }
}
