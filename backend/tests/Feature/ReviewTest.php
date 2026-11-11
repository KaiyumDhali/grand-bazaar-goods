<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ReviewTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_can_review_with_a_display_name_and_the_average_updates(): void
    {
        $product = Product::factory()->create(['rating' => 4.0, 'reviews_count' => 10]);

        $this->postJson("/api/v1/products/{$product->id}/reviews", [
            'author' => 'Karim',
            'rating' => 5,
            'title' => 'Great sound',
            'body' => 'Really happy with these headphones.',
        ])->assertCreated()
            ->assertJsonPath('data.author', 'Karim')
            ->assertJsonPath('data.productId', (string) $product->id);

        $fresh = $product->fresh();
        $this->assertSame(11, $fresh->reviews_count);
        $this->assertEqualsWithDelta(4.09, $fresh->rating, 0.01);
    }

    public function test_review_is_validated_like_the_storefront_form(): void
    {
        $product = Product::factory()->create();

        $this->postJson("/api/v1/products/{$product->id}/reviews", [
            'rating' => 9,
            'title' => '',
            'body' => 'too short',
        ])->assertStatus(422)->assertJsonValidationErrors(['author', 'rating', 'title', 'body']);
    }

    public function test_signed_in_customer_can_only_review_a_product_once(): void
    {
        $product = Product::factory()->create();
        Sanctum::actingAs(User::factory()->create(['name' => 'Nusrat']), ['*']);

        $payload = ['rating' => 4, 'title' => 'Good', 'body' => 'Works as described, fast delivery.'];

        $this->postJson("/api/v1/products/{$product->id}/reviews", $payload)
            ->assertCreated()
            ->assertJsonPath('data.author', 'Nusrat')
            ->assertJsonPath('data.verifiedPurchase', false);

        $this->postJson("/api/v1/products/{$product->id}/reviews", $payload)
            ->assertStatus(422);
    }

    public function test_listing_returns_a_rating_summary(): void
    {
        $product = Product::factory()->create();

        foreach ([5, 5, 3] as $rating) {
            $this->postJson("/api/v1/products/{$product->id}/reviews", [
                'author' => 'Guest',
                'rating' => $rating,
                'title' => 'Review',
                'body' => 'A perfectly reasonable review body.',
            ])->assertCreated();
        }

        $response = $this->getJson("/api/v1/products/{$product->id}/reviews")->assertOk();

        $this->assertSame(3, $response->json('summary.count'));
        $this->assertEqualsWithDelta(4.3, $response->json('summary.average'), 0.01);
        $this->assertSame(2, $response->json('summary.distribution.5'));
        $this->assertSame(1, $response->json('summary.distribution.3'));
    }

    public function test_only_the_owner_or_an_admin_can_delete_a_review(): void
    {
        $product = Product::factory()->create(['rating' => 4.0, 'reviews_count' => 10]);
        $owner = User::factory()->create();

        Sanctum::actingAs($owner, ['*']);
        $id = $this->postJson("/api/v1/products/{$product->id}/reviews", [
            'rating' => 5,
            'title' => 'Nice',
            'body' => 'Solid product, would buy again.',
        ])->assertCreated()->json('data.id');

        Sanctum::actingAs(User::factory()->create(), ['*']);
        $this->deleteJson("/api/v1/reviews/{$id}")->assertForbidden();

        Sanctum::actingAs($owner, ['*']);
        $this->deleteJson("/api/v1/reviews/{$id}")->assertOk();

        $fresh = $product->fresh();
        $this->assertSame(10, $fresh->reviews_count);
        $this->assertEqualsWithDelta(4.0, $fresh->rating, 0.01);
    }
}
