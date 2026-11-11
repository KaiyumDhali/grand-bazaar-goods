<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    /** Read-only customer list. Roles are changed in the database on purpose, not through the API. */
    public function index(Request $request): AnonymousResourceCollection
    {
        $v = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'role' => ['nullable', Rule::in([User::ROLE_CUSTOMER, User::ROLE_ADMIN])],
            'perPage' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = User::query()->latest()->latest('id');

        if (! empty($v['role'])) {
            $query->where('role', $v['role']);
        }
        if (! empty($v['q'])) {
            $term = '%'.addcslashes(trim($v['q']), '%_\\').'%';
            $query->where(fn ($w) => $w->where('name', 'like', $term)->orWhere('email', 'like', $term));
        }

        return UserResource::collection($query->paginate($v['perPage'] ?? 20)->withQueryString());
    }
}
