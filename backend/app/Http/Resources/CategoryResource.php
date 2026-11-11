<?php

namespace App\Http\Resources;

use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Mirrors the storefront's `Category` type: name, image, href.
 *
 * @mixin Category
 */
class CategoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $isAdmin = (bool) $request->user('sanctum')?->isAdmin();

        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'image' => $this->imageUrl(),
            'href' => '/category/'.$this->slug,
            'productsCount' => $this->whenCounted('products'),
            $this->mergeWhen($isAdmin, [
                'sortOrder' => $this->sort_order,
                'isActive' => $this->is_active,
            ]),
        ];
    }
}
