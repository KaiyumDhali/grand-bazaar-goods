<?php

namespace App\Http\Requests\Concerns;

/**
 * The storefront's cart items look like `{ id: "3", quantity: 2, ... }`. Accept both that shape
 * and the explicit `{ productId, quantity }`, and ignore everything else the client sends
 * (especially price and title: those are always read from the database).
 */
trait NormalizesCartItems
{
    protected function normalizeCartItems(): void
    {
        $items = $this->input('items');

        if (! is_array($items)) {
            return;
        }

        $normalized = [];
        foreach ($items as $item) {
            $normalized[] = is_array($item)
                ? ['productId' => $item['productId'] ?? $item['id'] ?? null, 'quantity' => $item['quantity'] ?? null]
                : ['productId' => null, 'quantity' => null];
        }

        $this->merge(['items' => $normalized]);
    }

    /**
     * @return array<int, array{productId: int, quantity: int}>
     */
    public function cartItems(): array
    {
        return collect($this->validated('items', []))
            ->map(fn (array $item) => [
                'productId' => (int) $item['productId'],
                'quantity' => (int) $item['quantity'],
            ])
            ->values()
            ->all();
    }
}
