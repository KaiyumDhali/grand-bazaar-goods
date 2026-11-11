<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\AddressResource;
use App\Models\Address;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

/**
 * Saved shipping addresses. Field names match the checkout form's `shippingAddress`.
 */
class AddressController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        return AddressResource::collection(
            $request->user()->addresses()->orderByDesc('is_default')->orderByDesc('id')->get()
        );
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request, required: true);
        $user = $request->user();

        $address = DB::transaction(function () use ($user, $data) {
            // The first address becomes the default automatically.
            $makeDefault = ($data['is_default'] ?? false) || ! $user->addresses()->exists();

            if ($makeDefault) {
                $user->addresses()->update(['is_default' => false]);
            }

            return $user->addresses()->create(array_merge($data, ['is_default' => $makeDefault]));
        });

        return (new AddressResource($address))->response()->setStatusCode(201);
    }

    public function show(Request $request, int $address): AddressResource
    {
        return new AddressResource($request->user()->addresses()->findOrFail($address));
    }

    public function update(Request $request, int $address): AddressResource
    {
        $model = $request->user()->addresses()->findOrFail($address);
        $data = $this->validated($request, required: false);

        DB::transaction(function () use ($request, $model, $data) {
            if ($data['is_default'] ?? false) {
                $request->user()->addresses()->whereKeyNot($model->id)->update(['is_default' => false]);
            }

            $model->update($data);
        });

        return new AddressResource($model->refresh());
    }

    public function destroy(Request $request, int $address): JsonResponse
    {
        $user = $request->user();
        $model = $user->addresses()->findOrFail($address);
        $wasDefault = $model->is_default;

        $model->delete();

        // Promote the newest remaining address so there is always a default.
        if ($wasDefault) {
            $next = $user->addresses()->orderByDesc('id')->first();
            $next?->update(['is_default' => true]);
        }

        return response()->json(['message' => 'Address deleted.']);
    }

    /**
     * @return array<string, mixed> snake_case attributes ready for the model
     */
    private function validated(Request $request, bool $required): array
    {
        $r = $required ? 'required' : 'sometimes';

        $data = $request->validate([
            'label' => ['nullable', 'string', 'max:50'],
            'fullName' => [$r, 'string', 'min:2', 'max:100'],
            'phone' => [$r, 'string', 'min:6', 'max:20'],
            'address' => [$r, 'string', 'min:5', 'max:200'],
            'city' => [$r, 'string', 'min:2', 'max:80'],
            'postalCode' => [$r, 'string', 'min:3', 'max:20'],
            'country' => ['sometimes', 'string', 'min:2', 'max:80'],
            'isDefault' => ['sometimes', 'boolean'],
        ]);

        $map = ['fullName' => 'full_name', 'postalCode' => 'postal_code', 'isDefault' => 'is_default'];

        $out = [];
        foreach ($data as $key => $value) {
            $out[$map[$key] ?? $key] = $value;
        }

        return $out;
    }
}
