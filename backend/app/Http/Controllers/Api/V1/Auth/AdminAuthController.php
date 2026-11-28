<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Models\AdminActivity;
use App\Models\AdminUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AdminAuthController extends Controller
{
    public function session(Request $request): JsonResponse
    {
        $admin = Auth::guard('admin')->user();

        if (! $admin instanceof AdminUser || ! $admin->is_active) {
            return response()->json(['data' => null]);
        }

        return response()->json(['data' => $admin->toApiArray()]);
    }

    public function login(Request $request): JsonResponse
    {
        if (! $request->has('email') && $request->has('identifier')) {
            $request->merge(['email' => $request->input('identifier')]);
        }

        $validated = $request->validate([
            'email' => ['required', 'string', 'min:3'],
            'password' => ['required', 'string'],
        ]);

        $identifier = strtolower(trim($validated['email']));
        $admin = AdminUser::whereRaw('LOWER(email) = ?', [$identifier])
            ->orWhereRaw('LOWER(username) = ?', [$identifier])
            ->first();

        if (! $admin || ! Hash::check($validated['password'], $admin->password)) {
            throw ValidationException::withMessages([
                'email' => ['Invalid administrator credentials.'],
            ]);
        }

        if (! $admin->is_active || ! in_array($admin->role, ['admin', 'superadmin'], true)) {
            return response()->json(['message' => 'Administrator account is inactive.'], 403);
        }

        Auth::guard('admin')->login($admin);
        $request->session()->regenerate();

        $admin->last_login_at = now();
        $admin->save();

        AdminActivity::create([
            'action' => 'Admin Login',
            'details' => "Administrator signed in ({$admin->email})",
            'admin_id' => $admin->id,
            'admin_name' => $admin->name,
        ]);

        return response()->json([
            'data' => $admin->toApiArray(),
            'message' => 'Administrator signed in.',
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::guard('admin')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['message' => 'Logged out']);
    }

    public function me(Request $request): JsonResponse
    {
        /** @var AdminUser $admin */
        $admin = $request->user();

        return response()->json(['data' => $admin->toApiArray()]);
    }
}
