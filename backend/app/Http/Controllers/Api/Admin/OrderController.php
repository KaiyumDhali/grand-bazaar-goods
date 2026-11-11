<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Services\OrderService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    /** Forward-only progress; Cancelled is handled separately. */
    private const RANK = [
        Order::STATUS_PROCESSING => 0,
        Order::STATUS_SHIPPED => 1,
        Order::STATUS_DELIVERED => 2,
    ];

    public function __construct(private readonly OrderService $orders) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $v = $request->validate([
            'status' => ['nullable', Rule::in(Order::STATUSES)],
            'paymentStatus' => ['nullable', Rule::in(Order::PAYMENT_STATUSES)],
            'q' => ['nullable', 'string', 'max:100'],
            'perPage' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = Order::query()->with('items')->latest()->latest('id');

        if (! empty($v['status'])) {
            $query->where('status', $v['status']);
        }
        if (! empty($v['paymentStatus'])) {
            $query->where('payment_status', $v['paymentStatus']);
        }
        if (! empty($v['q'])) {
            $term = '%'.addcslashes(trim($v['q']), '%_\\').'%';
            $query->where(fn ($w) => $w->where('order_number', 'like', $term)
                ->orWhere('ship_email', 'like', $term)
                ->orWhere('ship_full_name', 'like', $term)
                ->orWhere('ship_phone', 'like', $term));
        }

        return OrderResource::collection($query->paginate($v['perPage'] ?? 20)->withQueryString());
    }

    public function show(Order $order): OrderResource
    {
        return new OrderResource($order->load('items'));
    }

    public function update(Request $request, Order $order): OrderResource
    {
        $data = $request->validate([
            'status' => ['sometimes', Rule::in(Order::STATUSES)],
            'paymentStatus' => ['sometimes', Rule::in(Order::PAYMENT_STATUSES)],
        ]);

        if (isset($data['status']) && $data['status'] !== $order->status) {
            $this->changeStatus($order, $data['status']);
            $order->refresh();
        }

        if (isset($data['paymentStatus'])) {
            $order->update(['payment_status' => $data['paymentStatus']]);
        }

        return new OrderResource($order->load('items'));
    }

    private function changeStatus(Order $order, string $new): void
    {
        $current = $order->status;

        if ($current === Order::STATUS_CANCELLED) {
            $this->reject('Cancelled orders cannot be reopened.');
        }

        if ($new === Order::STATUS_CANCELLED) {
            if ($current === Order::STATUS_DELIVERED) {
                $this->reject('Delivered orders cannot be cancelled.');
            }

            $this->orders->cancel($order);

            return;
        }

        if (self::RANK[$new] < self::RANK[$current]) {
            $this->reject("An order cannot move back from {$current} to {$new}.");
        }

        $order->update(['status' => $new]);
    }

    private function reject(string $message): never
    {
        throw ValidationException::withMessages(['status' => [$message]]);
    }
}
