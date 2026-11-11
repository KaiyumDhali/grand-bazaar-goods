<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ContactMessage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ContactMessageController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $v = $request->validate([
            'status' => ['nullable', Rule::in(ContactMessage::STATUSES)],
            'perPage' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = ContactMessage::query()->latest()->latest('id');

        if (! empty($v['status'])) {
            $query->where('status', $v['status']);
        }

        return response()->json($query->paginate($v['perPage'] ?? 20)->withQueryString());
    }

    public function update(Request $request, ContactMessage $message): JsonResponse
    {
        $data = $request->validate(['status' => ['required', Rule::in(ContactMessage::STATUSES)]]);

        $message->update($data);

        return response()->json($message->refresh());
    }

    public function destroy(ContactMessage $message): JsonResponse
    {
        $message->delete();

        return response()->json(['message' => 'Message deleted.']);
    }
}
