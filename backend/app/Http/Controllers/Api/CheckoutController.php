<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\QuoteRequest;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;

class CheckoutController extends Controller
{
    public function __construct(private readonly OrderService $orders) {}

    /**
     * Price a cart exactly as POST /orders would, without creating anything.
     * Use it to show the order summary (subtotal, discount, shipping, tax, total).
     */
    public function quote(QuoteRequest $request): JsonResponse
    {
        $quote = $this->orders->buildQuote($request->cartItems(), $request->validated('couponCode'));

        return response()->json([
            'items' => collect($quote['lines'])->map(fn (array $line) => [
                'id' => (string) $line['product']->id,
                'title' => $line['product']->title,
                'price' => $line['product']->price,
                'image' => $line['product']->images->first()?->fullUrl(),
                'quantity' => $line['quantity'],
                'lineTotal' => round($line['product']->price * $line['quantity'], 2),
            ])->values(),
            'coupon' => $quote['coupon'] ? [
                'code' => $quote['coupon']->code,
                'label' => $quote['coupon']->label,
            ] : null,
            ...$quote['totals'],
        ]);
    }
}
