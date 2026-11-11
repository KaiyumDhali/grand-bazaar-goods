<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\PlaceOrderRequest;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    public function __construct(private readonly OrderService $orders) {}

    /** The signed-in customer's orders, newest first. */
    public function index(Request $request): AnonymousResourceCollection
    {
        $orders = $request->user()
            ->orders()
            ->with('items')
            ->latest()
            ->latest('id')
            ->paginate(20);

        return OrderResource::collection($orders);
    }

    public function show(Request $request, string $orderNumber): OrderResource
    {
        $order = $request->user()
            ->orders()
            ->with('items')
            ->where('order_number', $orderNumber)
            ->firstOrFail();

        return new OrderResource($order);
    }

    /**
     * Place an order. Works for guests (send `items`) and signed-in customers (send `items`,
     * or omit it to check out the saved server-side cart). Prices come from the database.
     */
    public function store(PlaceOrderRequest $request): JsonResponse
    {
        $user = $request->user('sanctum');
        $items = $request->cartItems();

        if ($items === [] && $user) {
            $items = $user->cartItems()
                ->orderBy('id')
                ->get()
                ->map(fn ($item) => ['productId' => $item->product_id, 'quantity' => $item->quantity])
                ->all();
        }

        if ($items === []) {
            throw ValidationException::withMessages(['items' => ['Your cart is empty.']]);
        }

        $order = $this->orders->place([
            'items' => $items,
            'couponCode' => $request->validated('couponCode'),
            'paymentMethod' => $request->validated('paymentMethod'),
            'shippingAddress' => $request->validated('shippingAddress'),
        ], $user);

        return (new OrderResource($order))->response()->setStatusCode(201);
    }

    /** Customers can cancel while the order is still being processed. */
    public function cancel(Request $request, string $orderNumber): OrderResource
    {
        $order = $request->user()
            ->orders()
            ->where('order_number', $orderNumber)
            ->firstOrFail();

        if ($order->status !== Order::STATUS_PROCESSING) {
            throw ValidationException::withMessages([
                'status' => ['Only orders that are still processing can be cancelled.'],
            ]);
        }

        return new OrderResource($this->orders->cancel($order));
    }

    /** Guest order tracking: order number + the e-mail used at checkout. */
    public function track(Request $request): OrderResource
    {
        $data = $request->validate([
            'orderNumber' => ['required', 'string', 'max:20'],
            'email' => ['required', 'email', 'max:255'],
        ]);

        $order = Order::query()
            ->with('items')
            ->where('order_number', strtoupper(trim($data['orderNumber'])))
            ->where('ship_email', strtolower(trim($data['email'])))
            ->first();

        if (! $order) {
            abort(404, "We couldn't find an order matching those details.");
        }

        return new OrderResource($order);
    }
}
