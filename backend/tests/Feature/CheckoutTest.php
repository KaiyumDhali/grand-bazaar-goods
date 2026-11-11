<?php

namespace Tests\Feature;

use App\Models\Coupon;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CheckoutTest extends TestCase
{
    use RefreshDatabase;

    private function product(float $price = 40, int $stock = 10): Product
    {
        return Product::factory()->create(['price' => $price, 'stock' => $stock, 'old_price' => null]);
    }

    /** @return array<string, string> */
    private function address(): array
    {
        return [
            'fullName' => 'Rahim Uddin',
            'phone' => '01712345678',
            'email' => 'Rahim@Example.com',
            'address' => 'House 12, Road 5',
            'city' => 'Dhaka',
            'postalCode' => '1207',
            'country' => 'Bangladesh',
        ];
    }

    private function quote(Product $product, int $quantity = 1, ?string $coupon = null)
    {
        return $this->postJson('/api/v1/checkout/quote', array_filter([
            'items' => [['id' => (string) $product->id, 'quantity' => $quantity]],
            'couponCode' => $coupon,
        ]));
    }

    public function test_quote_adds_flat_shipping_and_tax_for_small_carts(): void
    {
        $product = $this->product(40);

        $json = $this->quote($product)->assertOk()->json();

        $this->assertEqualsWithDelta(40.00, $json['subtotal'], 0.001);
        $this->assertEqualsWithDelta(0.00, $json['discount'], 0.001);
        $this->assertEqualsWithDelta(5.99, $json['shipping'], 0.001);
        $this->assertEqualsWithDelta(2.00, $json['tax'], 0.001);
        $this->assertEqualsWithDelta(47.99, $json['total'], 0.001);
    }

    public function test_quote_gives_free_shipping_above_the_threshold(): void
    {
        $product = $this->product(60);

        $json = $this->quote($product)->assertOk()->json();

        $this->assertEqualsWithDelta(0.00, $json['shipping'], 0.001);
        $this->assertEqualsWithDelta(3.00, $json['tax'], 0.001);
        $this->assertEqualsWithDelta(63.00, $json['total'], 0.001);
    }

    public function test_percent_coupon_reduces_subtotal_before_tax(): void
    {
        Coupon::factory()->create(['code' => 'SAVE10', 'type' => 'percent', 'value' => 10]);
        $product = $this->product(40);

        $json = $this->quote($product, 1, 'save10')->assertOk()->json();

        // 40 - 4 = 36 ; tax 1.80 ; shipping 5.99 (40 is not above 50)
        $this->assertEqualsWithDelta(4.00, $json['discount'], 0.001);
        $this->assertEqualsWithDelta(1.80, $json['tax'], 0.001);
        $this->assertEqualsWithDelta(43.79, $json['total'], 0.001);
        $this->assertSame('SAVE10', $json['coupon']['code']);
    }

    public function test_free_shipping_coupon_removes_shipping(): void
    {
        Coupon::factory()->create(['code' => 'FREESHIP', 'type' => 'freeship', 'value' => 0]);
        $product = $this->product(40);

        $json = $this->quote($product, 1, 'FREESHIP')->assertOk()->json();

        $this->assertEqualsWithDelta(0.00, $json['shipping'], 0.001);
        $this->assertEqualsWithDelta(42.00, $json['total'], 0.001);
    }

    public function test_coupon_below_minimum_subtotal_is_rejected(): void
    {
        Coupon::factory()->create(['code' => 'NEW20', 'type' => 'percent', 'value' => 20, 'min_subtotal' => 100]);
        $product = $this->product(40);

        $this->quote($product, 1, 'NEW20')
            ->assertStatus(422)
            ->assertJsonValidationErrors('couponCode');
    }

    public function test_unknown_expired_and_exhausted_coupons_are_rejected(): void
    {
        Coupon::factory()->create(['code' => 'OLD', 'expires_at' => now()->subDay()]);
        Coupon::factory()->create(['code' => 'USEDUP', 'max_uses' => 1, 'used_count' => 1]);
        $product = $this->product(40);

        foreach (['NOPE', 'OLD', 'USEDUP'] as $code) {
            $this->quote($product, 1, $code)->assertStatus(422)->assertJsonValidationErrors('couponCode');
        }
    }

    public function test_coupon_validate_endpoint_returns_the_frontend_message(): void
    {
        Coupon::factory()->create(['code' => 'SAVE10', 'label' => '10% off your order', 'type' => 'percent', 'value' => 10]);

        $this->postJson('/api/v1/coupons/validate', ['code' => 'save10', 'subtotal' => 100])
            ->assertOk()
            ->assertJsonPath('message', 'SAVE10 applied — 10% off your order')
            ->assertJsonPath('valid', true);
    }

    public function test_guest_can_place_an_order_and_prices_come_from_the_database(): void
    {
        $product = $this->product(40, 10);

        $response = $this->postJson('/api/v1/orders', [
            // A tampered client price must be ignored.
            'items' => [['id' => (string) $product->id, 'quantity' => 2, 'price' => 0.01, 'title' => 'hacked']],
            'paymentMethod' => 'cod',
            'shippingAddress' => $this->address(),
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.status', 'Processing')
            ->assertJsonPath('data.paymentMethod', 'Cash on delivery')
            ->assertJsonPath('data.items.0.title', $product->title);

        $order = Order::with('items')->firstOrFail();
        $this->assertNull($order->user_id);
        $this->assertMatchesRegularExpression('/^SHP-\d{8}$/', $order->order_number);
        $this->assertEqualsWithDelta(80.00, $order->subtotal, 0.001);
        $this->assertEqualsWithDelta(0.00, $order->shipping, 0.001);   // 80 > 50
        $this->assertEqualsWithDelta(4.00, $order->tax, 0.001);
        $this->assertEqualsWithDelta(84.00, $order->total, 0.001);
        $this->assertEqualsWithDelta(40.00, $order->items->first()->price, 0.001);
        $this->assertSame('rahim@example.com', $order->ship_email);
        $this->assertSame(8, $product->fresh()->stock);
    }

    public function test_order_redeems_the_coupon(): void
    {
        $coupon = Coupon::factory()->create(['code' => 'SAVE10', 'type' => 'percent', 'value' => 10]);
        $product = $this->product(100, 5);

        $this->postJson('/api/v1/orders', [
            'items' => [['id' => (string) $product->id, 'quantity' => 1]],
            'couponCode' => 'SAVE10',
            'paymentMethod' => 'wallet',
            'shippingAddress' => $this->address(),
        ])->assertCreated();

        $this->assertSame(1, $coupon->fresh()->used_count);
        $this->assertSame('SAVE10', Order::firstOrFail()->coupon_code);
    }

    public function test_cannot_order_more_than_is_in_stock(): void
    {
        $product = $this->product(40, 2);

        $this->postJson('/api/v1/orders', [
            'items' => [['id' => (string) $product->id, 'quantity' => 3]],
            'paymentMethod' => 'cod',
            'shippingAddress' => $this->address(),
        ])->assertStatus(422)->assertJsonValidationErrors('items');

        $this->assertSame(0, Order::count());
        $this->assertSame(2, $product->fresh()->stock);
    }

    public function test_checkout_validates_shipping_details_and_payment_method(): void
    {
        $product = $this->product();

        $this->postJson('/api/v1/orders', [
            'items' => [['id' => (string) $product->id, 'quantity' => 1]],
            'paymentMethod' => 'bitcoin',
            'shippingAddress' => ['fullName' => 'R'],
        ])->assertStatus(422)->assertJsonValidationErrors([
            'paymentMethod',
            'shippingAddress.fullName',
            'shippingAddress.phone',
            'shippingAddress.email',
        ]);
    }

    public function test_guest_must_send_items(): void
    {
        $this->postJson('/api/v1/orders', [
            'paymentMethod' => 'cod',
            'shippingAddress' => $this->address(),
        ])->assertStatus(422)->assertJsonValidationErrors('items');
    }

    public function test_guest_can_track_an_order_with_number_and_email(): void
    {
        $product = $this->product();

        $number = $this->postJson('/api/v1/orders', [
            'items' => [['id' => (string) $product->id, 'quantity' => 1]],
            'paymentMethod' => 'cod',
            'shippingAddress' => $this->address(),
        ])->assertCreated()->json('data.id');

        $this->getJson('/api/v1/orders/track?orderNumber='.$number.'&email=RAHIM@example.com')
            ->assertOk()
            ->assertJsonPath('data.id', $number);

        $this->getJson('/api/v1/orders/track?orderNumber='.$number.'&email=someone.else@example.com')
            ->assertNotFound();
    }

    public function test_signed_in_customer_can_check_out_the_saved_cart_and_cancel_the_order(): void
    {
        $user = User::factory()->create();
        $product = $this->product(40, 10);
        Sanctum::actingAs($user, ['*']);

        $this->postJson('/api/v1/cart/items', ['productId' => $product->id, 'quantity' => 2])
            ->assertOk()
            ->assertJsonPath('totalCount', 2);

        $number = $this->postJson('/api/v1/orders', [
            'paymentMethod' => 'cod',
            'shippingAddress' => $this->address(),
        ])->assertCreated()->json('data.id');

        $this->assertSame(8, $product->fresh()->stock);
        $this->assertSame(0, $user->cartItems()->count());
        $this->assertSame($user->id, Order::where('order_number', $number)->value('user_id'));

        $this->getJson('/api/v1/orders')->assertOk()->assertJsonCount(1, 'data');

        $this->postJson("/api/v1/orders/{$number}/cancel")
            ->assertOk()
            ->assertJsonPath('data.status', 'Cancelled');

        // Stock goes back on the shelf.
        $this->assertSame(10, $product->fresh()->stock);
    }

    public function test_customers_cannot_see_other_customers_orders(): void
    {
        $product = $this->product();
        $owner = User::factory()->create();

        Sanctum::actingAs($owner, ['*']);
        $number = $this->postJson('/api/v1/orders', [
            'items' => [['id' => (string) $product->id, 'quantity' => 1]],
            'paymentMethod' => 'cod',
            'shippingAddress' => $this->address(),
        ])->assertCreated()->json('data.id');

        Sanctum::actingAs(User::factory()->create(), ['*']);
        $this->getJson("/api/v1/orders/{$number}")->assertNotFound();
        $this->postJson("/api/v1/orders/{$number}/cancel")->assertNotFound();
    }

    public function test_cart_rejects_quantities_above_stock(): void
    {
        $product = $this->product(40, 2);
        Sanctum::actingAs(User::factory()->create(), ['*']);

        $this->postJson('/api/v1/cart/items', ['productId' => $product->id, 'quantity' => 5])
            ->assertStatus(422)
            ->assertJsonValidationErrors('quantity');
    }

    public function test_cart_merge_adds_guest_items_to_the_account_cart(): void
    {
        $a = $this->product(10, 10);
        $b = $this->product(20, 10);
        Sanctum::actingAs(User::factory()->create(), ['*']);

        $this->postJson('/api/v1/cart/items', ['productId' => $a->id, 'quantity' => 1])->assertOk();

        $this->postJson('/api/v1/cart/merge', [
            'items' => [
                ['id' => (string) $a->id, 'quantity' => 2],
                ['id' => (string) $b->id, 'quantity' => 1],
            ],
        ])->assertOk()->assertJsonPath('totalCount', 4);
    }
}
