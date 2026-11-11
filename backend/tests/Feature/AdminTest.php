<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_and_customers_cannot_use_admin_routes(): void
    {
        $this->getJson('/api/v1/admin/dashboard')->assertUnauthorized();

        Sanctum::actingAs(User::factory()->create(), ['*']);

        $this->getJson('/api/v1/admin/dashboard')->assertForbidden();
        $this->postJson('/api/v1/admin/products', [])->assertForbidden();
    }

    public function test_admin_dashboard_returns_totals(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create(), ['*']);

        $this->getJson('/api/v1/admin/dashboard')
            ->assertOk()
            ->assertJsonStructure([
                'totals' => ['orders', 'revenue', 'customers', 'products', 'unreadMessages'],
                'ordersByStatus' => ['Processing', 'Shipped', 'Delivered', 'Cancelled'],
                'salesLast30Days',
                'lowStock',
                'recentOrders',
            ]);
    }

    public function test_admin_can_create_update_and_delete_a_product(): void
    {
        $category = Category::factory()->create();
        Sanctum::actingAs(User::factory()->admin()->create(), ['*']);

        $created = $this->postJson('/api/v1/admin/products', [
            'categoryId' => $category->id,
            'title' => 'New Gadget',
            'price' => 99.5,
            'oldPrice' => 120,
            'stock' => 5,
            'images' => ['/images/products/product-phone.jpg', '/images/products/product-bag.jpg'],
        ])->assertCreated()
            ->assertJsonPath('data.title', 'New Gadget')
            ->assertJsonPath('data.stock', 5);

        $id = $created->json('data.id');
        $this->assertCount(2, $created->json('data.images'));
        $this->assertStringEndsWith('/images/products/product-phone.jpg', $created->json('data.image'));

        $this->putJson("/api/v1/admin/products/{$id}", ['stock' => 12, 'isActive' => false])
            ->assertOk()
            ->assertJsonPath('data.stock', 12)
            ->assertJsonPath('data.isActive', false);

        // Inactive products disappear from the public catalogue.
        $this->getJson("/api/v1/products/{$id}")->assertNotFound();

        $this->deleteJson("/api/v1/admin/products/{$id}")->assertOk();
        $this->assertDatabaseMissing('products', ['id' => $id]);
    }

    public function test_old_price_must_exceed_the_price(): void
    {
        $category = Category::factory()->create();
        Sanctum::actingAs(User::factory()->admin()->create(), ['*']);

        $this->postJson('/api/v1/admin/products', [
            'categoryId' => $category->id,
            'title' => 'Bad pricing',
            'price' => 100,
            'oldPrice' => 80,
            'stock' => 1,
        ])->assertStatus(422)->assertJsonValidationErrors('oldPrice');
    }

    public function test_admin_cannot_delete_a_category_that_still_has_products(): void
    {
        $product = Product::factory()->create();
        Sanctum::actingAs(User::factory()->admin()->create(), ['*']);

        $this->deleteJson('/api/v1/admin/categories/'.$product->category_id)->assertStatus(422);
    }

    public function test_admin_order_status_moves_forward_only_and_cancelling_restocks(): void
    {
        $product = Product::factory()->create(['price' => 40, 'stock' => 10]);

        $number = $this->postJson('/api/v1/orders', [
            'items' => [['id' => (string) $product->id, 'quantity' => 2]],
            'paymentMethod' => 'cod',
            'shippingAddress' => [
                'fullName' => 'Rahim Uddin', 'phone' => '01712345678', 'email' => 'rahim@example.com',
                'address' => 'House 12, Road 5', 'city' => 'Dhaka', 'postalCode' => '1207', 'country' => 'Bangladesh',
            ],
        ])->assertCreated()->json('data.id');

        $order = Order::where('order_number', $number)->firstOrFail();
        $this->assertSame(8, $product->fresh()->stock);

        Sanctum::actingAs(User::factory()->admin()->create(), ['*']);

        $this->putJson("/api/v1/admin/orders/{$order->id}", ['status' => 'Shipped', 'paymentStatus' => 'paid'])
            ->assertOk()
            ->assertJsonPath('data.status', 'Shipped')
            ->assertJsonPath('data.paymentStatus', 'paid');

        $this->putJson("/api/v1/admin/orders/{$order->id}", ['status' => 'Processing'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('status');

        $this->putJson("/api/v1/admin/orders/{$order->id}", ['status' => 'Cancelled'])
            ->assertOk()
            ->assertJsonPath('data.status', 'Cancelled')
            ->assertJsonPath('data.paymentStatus', 'refunded');

        $this->assertSame(10, $product->fresh()->stock);

        $this->putJson("/api/v1/admin/orders/{$order->id}", ['status' => 'Shipped'])
            ->assertStatus(422);
    }
}
