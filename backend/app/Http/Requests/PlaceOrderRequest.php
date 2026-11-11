<?php

namespace App\Http\Requests;

use App\Http\Requests\Concerns\NormalizesCartItems;
use App\Models\Order;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Body of POST /orders. Field names and limits match the storefront's checkout form.
 *
 * Card numbers are deliberately NOT accepted: raw card data must never reach this server.
 * Online card payments go through a payment gateway; here `paymentMethod` only records the choice.
 */
class PlaceOrderRequest extends FormRequest
{
    use NormalizesCartItems;

    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->normalizeCartItems();
    }

    public function rules(): array
    {
        return [
            // Guests must send their items; signed-in customers may omit them to use their saved cart.
            'items' => [
                Rule::requiredIf(fn () => $this->user('sanctum') === null),
                'nullable', 'array', 'min:1', 'max:50',
            ],
            'items.*.productId' => ['required', 'integer', 'min:1', 'distinct'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:'.config('shop.max_line_quantity')],
            'couponCode' => ['nullable', 'string', 'max:50'],
            'paymentMethod' => ['required', Rule::in(array_keys(Order::PAYMENT_METHODS))],
            'shippingAddress' => ['required', 'array'],
            'shippingAddress.fullName' => ['required', 'string', 'min:2', 'max:100'],
            'shippingAddress.phone' => ['required', 'string', 'min:6', 'max:20'],
            'shippingAddress.email' => ['required', 'email', 'max:255'],
            'shippingAddress.address' => ['required', 'string', 'min:5', 'max:200'],
            'shippingAddress.city' => ['required', 'string', 'min:2', 'max:80'],
            'shippingAddress.postalCode' => ['required', 'string', 'min:3', 'max:20'],
            'shippingAddress.country' => ['required', 'string', 'min:2', 'max:80'],
        ];
    }
}
