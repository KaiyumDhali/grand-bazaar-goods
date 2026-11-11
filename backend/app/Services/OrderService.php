<?php

namespace App\Services;

use App\Models\CartItem;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrderService
{
    public function __construct(
        private readonly PricingService $pricing,
        private readonly CouponService $coupons,
    ) {}

    /**
     * Price a list of `['productId' => int, 'quantity' => int]` lines from current database data.
     *
     * @param  array<int, array{productId: int, quantity: int}>  $items
     * @return array{lines: array<int, array{product: Product, quantity: int}>, coupon: ?Coupon, totals: array<string, mixed>}
     */
    public function buildQuote(array $items, ?string $couponCode = null, bool $lock = false): array
    {
        $ids = collect($items)->pluck('productId')->unique()->sort()->values()->all();

        $query = Product::query()->active()->with('images')->whereIn('id', $ids)->orderBy('id');
        if ($lock) {
            $query->lockForUpdate();
        }
        $products = $query->get()->keyBy('id');

        $lines = [];
        foreach ($items as $item) {
            $product = $products->get($item['productId']);

            if (! $product) {
                throw ValidationException::withMessages([
                    'items' => ['One of the products in your cart is no longer available.'],
                ]);
            }

            if ($product->stock < $item['quantity']) {
                throw ValidationException::withMessages([
                    'items' => [$product->stock > 0
                        ? "Only {$product->stock} unit(s) of \"{$product->title}\" left in stock."
                        : "\"{$product->title}\" is out of stock."],
                ]);
            }

            $lines[] = ['product' => $product, 'quantity' => $item['quantity']];
        }

        $subtotalCents = $this->pricing->subtotalCents($lines);
        $coupon = filled($couponCode) ? $this->coupons->validate($couponCode, $subtotalCents, $lock) : null;

        return [
            'lines' => $lines,
            'coupon' => $coupon,
            'totals' => $this->pricing->quote($subtotalCents, $coupon),
        ];
    }

    /**
     * Create an order atomically: re-price, reserve stock, redeem the coupon, empty the cart.
     *
     * @param  array{items: array<int, array{productId: int, quantity: int}>, couponCode?: ?string, paymentMethod: string, shippingAddress: array<string, string>}  $data
     */
    public function place(array $data, ?User $user = null): Order
    {
        return DB::transaction(function () use ($data, $user) {
            ['lines' => $lines, 'coupon' => $coupon, 'totals' => $totals] =
                $this->buildQuote($data['items'], $data['couponCode'] ?? null, lock: true);

            $address = $data['shippingAddress'];

            $order = Order::create([
                'order_number' => $this->generateOrderNumber(),
                'user_id' => $user?->id,
                'status' => Order::STATUS_PROCESSING,
                'payment_method' => $data['paymentMethod'],
                'payment_status' => 'pending',
                'subtotal' => $totals['subtotal'],
                'discount' => $totals['discount'],
                'shipping' => $totals['shipping'],
                'tax' => $totals['tax'],
                'total' => $totals['total'],
                'coupon_code' => $coupon?->code,
                'ship_full_name' => $address['fullName'],
                'ship_phone' => $address['phone'],
                'ship_email' => strtolower($address['email']),
                'ship_address' => $address['address'],
                'ship_city' => $address['city'],
                'ship_postal_code' => $address['postalCode'],
                'ship_country' => $address['country'],
            ]);

            foreach ($lines as $line) {
                /** @var Product $product */
                $product = $line['product'];
                $quantity = $line['quantity'];

                // Guarded decrement: never lets stock go negative, even without row locks (SQLite).
                $reserved = Product::query()
                    ->whereKey($product->id)
                    ->where('stock', '>=', $quantity)
                    ->decrement('stock', $quantity);

                if ($reserved === 0) {
                    throw ValidationException::withMessages([
                        'items' => ["\"{$product->title}\" just sold out. Please update your cart."],
                    ]);
                }

                $order->items()->create([
                    'product_id' => $product->id,
                    'title' => $product->title,
                    'image' => $product->images->first()?->url,
                    'price' => $product->price,
                    'quantity' => $quantity,
                ]);
            }

            if ($coupon) {
                $coupon->increment('used_count');
            }

            if ($user) {
                CartItem::query()->where('user_id', $user->id)->delete();
            }

            return $order->load('items');
        });
    }

    /**
     * Cancel an order and give its stock (and coupon use) back. Callers decide who may cancel what.
     */
    public function cancel(Order $order): Order
    {
        return DB::transaction(function () use ($order) {
            $locked = Order::query()
                ->whereKey($order->getKey())
                ->lockForUpdate()
                ->with('items')
                ->firstOrFail();

            if ($locked->status === Order::STATUS_CANCELLED) {
                return $locked;
            }

            foreach ($locked->items as $item) {
                if ($item->product_id) {
                    Product::query()->whereKey($item->product_id)->increment('stock', $item->quantity);
                }
            }

            if ($locked->coupon_code) {
                Coupon::query()
                    ->where('code', $locked->coupon_code)
                    ->where('used_count', '>', 0)
                    ->decrement('used_count');
            }

            $locked->status = Order::STATUS_CANCELLED;
            if ($locked->payment_status === 'paid') {
                $locked->payment_status = 'refunded';
            }
            $locked->save();

            return $locked;
        });
    }

    /** Same format the storefront used: SHP- plus eight digits. */
    private function generateOrderNumber(): string
    {
        do {
            $number = 'SHP-'.str_pad((string) random_int(0, 99_999_999), 8, '0', STR_PAD_LEFT);
        } while (Order::query()->where('order_number', $number)->exists());

        return $number;
    }
}
