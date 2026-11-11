<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CatalogTest extends TestCase
{
    use RefreshDatabase;

    public function test_lists_only_active_products_with_pagination(): void
    {
        $category = Category::factory()->create(['slug' => 'audio']);
        Product::factory()->for($category)->create(['title' => 'Wireless Headphones']);
        Product::factory()->for($category)->create(['title' => 'Hidden Item', 'is_active' => false]);

        $this->getJson('/api/v1/products')
            ->assertOk()
            ->assertJsonStructure(['data', 'links', 'meta'])
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Wireless Headphones')
            ->assertJsonPath('data.0.category', 'audio');
    }

    public function test_filters_by_category_slug_and_search_term(): void
    {
        $audio = Category::factory()->create(['slug' => 'audio']);
        $bags = Category::factory()->create(['slug' => 'bags']);
        Product::factory()->for($audio)->create(['title' => 'Studio Headphones', 'brand' => 'SoundMax']);
        Product::factory()->for($bags)->create(['title' => 'Travel Backpack', 'brand' => 'Voyager']);

        $this->getJson('/api/v1/products?category=bags')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Travel Backpack');

        $this->getJson('/api/v1/products?q=soundmax')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Studio Headphones');
    }

    public function test_sorts_by_price_and_filters_by_price_range(): void
    {
        $category = Category::factory()->create();
        foreach ([30, 10, 20] as $price) {
            Product::factory()->for($category)->create(['price' => $price]);
        }

        $asc = $this->getJson('/api/v1/products?sort=price-asc')->assertOk()->json('data.*.price');
        $this->assertEquals([10, 20, 30], $asc);

        $desc = $this->getJson('/api/v1/products?sort=price-desc')->assertOk()->json('data.*.price');
        $this->assertEquals([30, 20, 10], $desc);

        $this->getJson('/api/v1/products?minPrice=15&maxPrice=25')
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }

    public function test_product_detail_uses_the_storefront_field_names(): void
    {
        $product = Product::factory()->onSale()->create(['price' => 100, 'stock' => 3]);

        $this->getJson('/api/v1/products/'.$product->id)
            ->assertOk()
            ->assertJsonPath('data.id', (string) $product->id)
            ->assertJsonPath('data.inStock', true)
            ->assertJsonStructure(['data' => [
                'id', 'title', 'image', 'images', 'price', 'oldPrice', 'rating', 'reviews',
                'prime', 'badge', 'brand', 'description', 'features', 'inStock', 'category',
            ]]);
    }

    public function test_public_responses_do_not_expose_stock_counts(): void
    {
        $product = Product::factory()->create(['stock' => 7]);

        $this->getJson('/api/v1/products/'.$product->id)
            ->assertOk()
            ->assertJsonMissingPath('data.stock')
            ->assertJsonMissingPath('data.sku');
    }

    public function test_inactive_product_is_not_found(): void
    {
        $product = Product::factory()->create(['is_active' => false]);

        $this->getJson('/api/v1/products/'.$product->id)->assertNotFound();
    }

    public function test_out_of_stock_product_reports_in_stock_false(): void
    {
        $product = Product::factory()->outOfStock()->create();

        $this->getJson('/api/v1/products/'.$product->id)
            ->assertOk()
            ->assertJsonPath('data.inStock', false);
    }

    public function test_deals_endpoint_lists_discounted_products(): void
    {
        $category = Category::factory()->create();
        Product::factory()->for($category)->onSale()->create(['title' => 'Discounted']);
        Product::factory()->for($category)->create(['title' => 'Full Price']);

        $response = $this->getJson('/api/v1/deals')->assertOk();

        $this->assertSame(['Discounted'], $response->json('deals.*.title'));
        $this->assertSame(['Full Price'], $response->json('others.*.title'));
        $this->assertNotEmpty($response->json('endsAt'));
    }

    public function test_categories_endpoint_returns_href_like_the_frontend(): void
    {
        Category::factory()->create(['name' => 'Audio', 'slug' => 'audio']);
        Category::factory()->create(['slug' => 'hidden', 'is_active' => false]);

        $this->getJson('/api/v1/categories')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.href', '/category/audio');
    }
}
