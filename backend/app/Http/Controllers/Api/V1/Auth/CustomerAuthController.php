<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\CustomerAddress;
use App\Services\CartCalculator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class CustomerAuthController extends Controller
{
    public function session(Request $request): JsonResponse
    {
        $customer = Auth::guard('web')->user();

        if (! $customer instanceof Customer || $customer->status !== 'active') {
            return response()->json(['data' => null]);
        }

        return response()->json(['data' => $customer->toApiArray()]);
    }

    public function register(Request $request): JsonResponse
    {
        $request->merge([
            'email' => strtolower(trim((string) $request->input('email', ''))),
            'phone' => trim((string) $request->input('phone', '')),
            'name' => trim((string) $request->input('name', '')),
        ]);

        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'email' => ['required', 'string', 'email:rfc', 'max:191', 'unique:customers,email'],
            'phone' => ['required', 'string', 'regex:/^[6-9]\d{9}$/'],
            'password' => ['required', 'string', 'confirmed', Password::min(8)],
        ], [
            'phone.regex' => 'Please enter a valid 10-digit Indian mobile number.',
            'email.unique' => 'An account with this email already exists.',
        ]);

        $oldSessionId = $request->session()->getId();

        $customer = DB::transaction(function () use ($validated): Customer {
            $customer = Customer::create([
                'name' => trim($validated['name']),
                'email' => strtolower(trim($validated['email'])),
                'phone' => trim($validated['phone']),
                'password' => $validated['password'],
            ]);
            $customer->status = 'active';
            $customer->save();

            return $customer;
        });

        Auth::guard('web')->login($customer);
        $request->session()->regenerate();
        CartCalculator::mergeGuestCartIntoCustomer($oldSessionId, $customer);

        return response()->json([
            'data' => $customer->fresh()->toApiArray(),
            'message' => 'Account created successfully.',
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ]);

        $email = strtolower(trim($validated['email']));
        $customer = Customer::where('email', $email)->first();

        if (! $customer) {
            throw ValidationException::withMessages([
                'email' => ['Invalid email or password.'],
            ]);
        }

        if ($customer->status !== 'active') {
            return response()->json(['message' => 'This account has been suspended. Please contact support.'], 403);
        }

        if ($customer->password === null) {
            throw ValidationException::withMessages([
                'email' => ['This account was created with Google Sign-In. Please click "Continue with Google" to sign in.'],
            ]);
        }

        if (! Hash::check($validated['password'], $customer->password)) {
            throw ValidationException::withMessages([
                'password' => ['Invalid email or password.'],
            ]);
        }

        $oldSessionId = $request->session()->getId();
        Auth::guard('web')->login($customer);
        $request->session()->regenerate();
        CartCalculator::mergeGuestCartIntoCustomer($oldSessionId, $customer);

        return response()->json([
            'data' => $customer->fresh()->toApiArray(),
            'message' => 'Signed in successfully.',
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['message' => 'Logged out']);
    }

    public function me(Request $request): JsonResponse
    {
        /** @var Customer $customer */
        $customer = $request->user();

        return response()->json(['data' => $customer->toApiArray()]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        /** @var Customer $customer */
        $customer = $request->user();

        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'min:2', 'max:120'],
            'phone' => ['sometimes', 'nullable', 'regex:/^[6-9]\d{9}$/'],
            'addresses' => ['sometimes', 'array'],
            'addresses.*.name' => ['required_with:addresses', 'string', 'min:2', 'max:120'],
            'addresses.*.phone' => ['required_with:addresses', 'string', 'regex:/^[6-9]\d{9}$/'],
            'addresses.*.email' => ['nullable', 'email', 'max:191'],
            'addresses.*.houseNumber' => ['required_with:addresses', 'string', 'max:120'],
            'addresses.*.street' => ['required_with:addresses', 'string', 'max:191'],
            'addresses.*.area' => ['required_with:addresses', 'string', 'max:191'],
            'addresses.*.city' => ['required_with:addresses', 'string', 'max:120'],
            'addresses.*.state' => ['required_with:addresses', 'string', 'max:120'],
            'addresses.*.pinCode' => ['required_with:addresses', 'string', 'regex:/^\d{6}$/'],
            'addresses.*.isDefault' => ['sometimes', 'boolean'],
        ], [
            'phone.regex' => 'Please enter a valid 10-digit Indian mobile number.',
        ]);

        DB::transaction(function () use ($customer, $validated): void {
            if (array_key_exists('name', $validated)) {
                $customer->name = trim($validated['name']);
            }
            if (array_key_exists('phone', $validated)) {
                $customer->phone = $validated['phone'] ? trim($validated['phone']) : null;
            }
            $customer->save();

            if (array_key_exists('addresses', $validated)) {
                $customer->addresses()->delete();
                foreach ($validated['addresses'] as $idx => $addr) {
                    $customer->addresses()->create([
                        'name' => trim($addr['name']),
                        'phone' => trim($addr['phone']),
                        'email' => $addr['email'] ?? null,
                        'house_number' => trim($addr['houseNumber']),
                        'street' => trim($addr['street']),
                        'area' => trim($addr['area']),
                        'city' => trim($addr['city']),
                        'state' => trim($addr['state']),
                        'pin_code' => trim($addr['pinCode']),
                        'is_default' => (bool) ($addr['isDefault'] ?? ($idx === 0)),
                    ]);
                }
            }
        });

        return response()->json(['data' => $customer->fresh()->toApiArray()]);
    }

    public function storeAddress(Request $request): JsonResponse
    {
        /** @var Customer $customer */
        $customer = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'phone' => ['required', 'string', 'regex:/^[6-9]\d{9}$/'],
            'email' => ['nullable', 'email', 'max:191'],
            'houseNumber' => ['required', 'string', 'max:120'],
            'street' => ['required', 'string', 'max:191'],
            'area' => ['required', 'string', 'max:191'],
            'city' => ['required', 'string', 'max:120'],
            'state' => ['required', 'string', 'max:120'],
            'pinCode' => ['required', 'string', 'regex:/^\d{6}$/'],
            'isDefault' => ['sometimes', 'boolean'],
        ]);

        $address = DB::transaction(function () use ($customer, $validated): CustomerAddress {
            $isDefault = (bool) ($validated['isDefault'] ?? ($customer->addresses()->count() === 0));
            if ($isDefault) {
                $customer->addresses()->update(['is_default' => false]);
            }

            return $customer->addresses()->create([
                'name' => trim($validated['name']),
                'phone' => trim($validated['phone']),
                'email' => $validated['email'] ?? null,
                'house_number' => trim($validated['houseNumber']),
                'street' => trim($validated['street']),
                'area' => trim($validated['area']),
                'city' => trim($validated['city']),
                'state' => trim($validated['state']),
                'pin_code' => trim($validated['pinCode']),
                'is_default' => $isDefault,
            ]);
        });

        return response()->json([
            'data' => $address->toApiArray(),
            'customer' => $customer->fresh()->toApiArray(),
        ], 201);
    }

    public function destroyAddress(Request $request, int $id): JsonResponse
    {
        /** @var Customer $customer */
        $customer = $request->user();

        $address = CustomerAddress::where('id', $id)->where('customer_id', $customer->id)->first();
        if (! $address) {
            return response()->json(['message' => 'Address not found.'], 404);
        }

        $address->delete();

        return response()->json(['data' => $customer->fresh()->toApiArray()]);
    }

    public function changePassword(Request $request): JsonResponse
    {
        /** @var Customer $customer */
        $customer = $request->user();

        $validated = $request->validate([
            'oldPassword' => ['nullable', 'string'],
            'newPassword' => ['required', 'string', Password::min(8)],
        ]);

        if ($customer->password !== null) {
            if (empty($validated['oldPassword']) || ! Hash::check($validated['oldPassword'], $customer->password)) {
                throw ValidationException::withMessages([
                    'oldPassword' => ['Current password is incorrect.'],
                ]);
            }
        }

        $customer->password = $validated['newPassword'];
        $customer->save();

        return response()->json(['message' => 'Password updated successfully.']);
    }
}
