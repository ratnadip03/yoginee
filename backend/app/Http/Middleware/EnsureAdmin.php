<?php

namespace App\Http\Middleware;

use App\Models\AdminUser;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnsureAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        $admin = Auth::guard('admin')->user();

        if (! $admin instanceof AdminUser) {
            // Explicitly distinguish a customer trying to access admin APIs (403) vs unauthenticated (401)
            if (Auth::guard('web')->check()) {
                return response()->json([
                    'message' => 'Forbidden. Administrator privileges are required.',
                ], 403);
            }

            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        if (! $admin->is_active || ! in_array($admin->role, ['admin', 'superadmin'], true)) {
            Auth::guard('admin')->logout();
            return response()->json([
                'message' => 'Forbidden. Administrator account is not active.',
            ], 403);
        }

        $request->setUserResolver(fn () => $admin);

        return $next($request);
    }
}
