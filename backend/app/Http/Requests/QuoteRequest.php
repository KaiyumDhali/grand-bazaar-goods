<?php

namespace App\Http\Requests;

use App\Http\Requests\Concerns\NormalizesCartItems;
use Illuminate\Foundation\Http\FormRequest;

class QuoteRequest extends FormRequest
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
            'items' => ['required', 'array', 'min:1', 'max:50'],
            'items.*.productId' => ['required', 'integer', 'min:1', 'distinct'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:'.config('shop.max_line_quantity')],
            'couponCode' => ['nullable', 'string', 'max:50'],
        ];
    }
}
