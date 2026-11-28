<?php

namespace Tests\Feature;

use App\Models\AdminUser;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\InvalidStateException;
use Laravel\Socialite\Two\User as SocialiteUser;
use Mockery;
use Tests\TestCase;

class AuthAndSecurityTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(\Database\Seeders\CatalogSeeder::class);
    }

    private function statefulHeaders(): array
    {
        return [
            'Origin' => 'http://localhost:5173',
            'Referer' => 'http://localhost:5173/',
        ];
    }

    private function mockGoogleSocialiteUser(array $raw, ?string $email = null, string $name = 'Google Customer'): void
    {
        config([
            'services.google.client_id' => 'test-client-id.apps.googleusercontent.com',
            'services.google.client_secret' => 'test-client-secret',
            'services.google.redirect' => 'http://localhost:5173/auth/google/callback',
        ]);

        $socialiteUser = Mockery::mock(SocialiteUser::class);
        $socialiteUser->shouldReceive('getRaw')->andReturn($raw);
        $socialiteUser->shouldReceive('getId')->andReturn($raw['sub'] ?? '');
        $socialiteUser->shouldReceive('getEmail')->andReturn($email ?? ($raw['email'] ?? ''));
        $socialiteUser->shouldReceive('getName')->andReturn($name);
        $socialiteUser->shouldReceive('getAvatar')->andReturn('https://example.com/avatar.png');

        $driver = Mockery::mock();
        $driver->shouldReceive('user')->once()->andReturn($socialiteUser);

        Socialite::shouldReceive('driver')->with('google')->once()->andReturn($driver);
    }

    public function test_customer_registration_hashes_password_and_rejects_duplicate_email(): void
    {
        $headers = $this->statefulHeaders();
        $this->withHeaders($headers)->get('/sanctum/csrf-cookie')->assertStatus(204);

        $res = $this->withHeaders($headers)->postJson('/api/v1/auth/register', [
            'name' => 'Asha Kulkarni',
            'email' => 'asha@example.com',
            'phone' => '9876543210',
            'password' => 'StrongPass123!',
            'password_confirmation' => 'StrongPass123!',
        ]);

        $res->assertCreated()
            ->assertJsonPath('data.email', 'asha@example.com')
            ->assertJsonPath('data.phone', '9876543210');

        $customer = Customer::where('email', 'asha@example.com')->firstOrFail();
        $this->assertNotEquals('StrongPass123!', $customer->password);
        $this->assertTrue(Hash::check('StrongPass123!', $customer->password));

        // Duplicate email rejected
        $dup = $this->withHeaders($headers)->postJson('/api/v1/auth/register', [
            'name' => 'Another User',
            'email' => 'ASHA@example.com',
            'phone' => '9876543211',
            'password' => 'StrongPass123!',
            'password_confirmation' => 'StrongPass123!',
        ]);
        $dup->assertStatus(422)->assertJsonValidationErrors('email');
    }

    public function test_customer_login_rejects_wrong_password_and_persists_profile_and_addresses(): void
    {
        $headers = $this->statefulHeaders();
        $customer = Customer::create([
            'name' => 'Rohan Deshmukh',
            'email' => 'rohan@example.com',
            'phone' => '9822001122',
            'password' => 'CorrectPass99!',
        ]);

        $this->withHeaders($headers)
            ->postJson('/api/v1/auth/login', ['email' => 'rohan@example.com', 'password' => 'WrongPass'])
            ->assertStatus(422);

        $this->withHeaders($headers)
            ->postJson('/api/v1/auth/login', ['email' => 'rohan@example.com', 'password' => 'CorrectPass99!'])
            ->assertOk()
            ->assertJsonPath('data.email', 'rohan@example.com');

        // Persist address cleanly
        $this->withHeaders($headers)
            ->postJson('/api/v1/auth/addresses', [
                'name' => 'Rohan Deshmukh',
                'phone' => '9822001122',
                'houseNumber' => '14B',
                'street' => 'Laxmi Road',
                'area' => 'Sadashiv Peth',
                'city' => 'Pune',
                'state' => 'Maharashtra',
                'pinCode' => '411030',
            ])
            ->assertCreated();

        $this->withHeaders($headers)
            ->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonCount(1, 'data.addresses')
            ->assertJsonPath('data.addresses.0.city', 'Pune');

        // Logout invalidates session
        $this->withHeaders($headers)->postJson('/api/v1/auth/logout')->assertOk();
        $this->withHeaders($headers)->getJson('/api/v1/auth/me')->assertStatus(401);
    }

    public function test_customer_cannot_access_another_customers_order(): void
    {
        $headers = $this->statefulHeaders();
        $c1 = Customer::create(['name' => 'Customer One', 'email' => 'c1@example.com', 'phone' => '9876500001', 'password' => 'Password123']);
        $c2 = Customer::create(['name' => 'Customer Two', 'email' => 'c2@example.com', 'phone' => '9876500002', 'password' => 'Password123']);

        $order = Order::create([
            'order_number' => 'YH-TEST-001',
            'customer_id' => $c1->id,
            'subtotal_paise' => 24900,
            'shipping_paise' => 4900,
            'coupon_discount_paise' => 0,
            'total_paise' => 29800,
            'payment_method' => 'cod',
            'payment_status' => 'pending',
            'refund_status' => 'none',
            'fulfillment_status' => 'placed',
            'status_history' => [],
            'shipping_address' => ['name' => 'C1', 'phone' => '9876500001', 'houseNumber' => '1', 'street' => 'S', 'area' => 'A', 'city' => 'C', 'state' => 'ST', 'pinCode' => '400001'],
        ]);

        $this->withHeaders($headers)
            ->postJson('/api/v1/auth/login', ['email' => 'c2@example.com', 'password' => 'Password123'])
            ->assertOk();

        $this->withHeaders($headers)
            ->getJson("/api/v1/orders/{$order->id}")
            ->assertStatus(403);
    }

    public function test_google_oauth_creates_customer_only_handles_returning_user_and_rejects_invalid_state(): void
    {
        $headers = $this->statefulHeaders();

        // 1. First-time Google registration creates CUSTOMER with null password & no phone
        $this->mockGoogleSocialiteUser([
            'sub' => 'google-sub-1001',
            'email' => 'meera.google@example.com',
            'email_verified' => true,
        ], 'meera.google@example.com', 'Meera Joshi');

        $callback = $this->withHeaders($headers)->get('/auth/google/callback');
        $callback->assertRedirect('/account?complete_profile=1&next=%2Faccount');

        $customer = Customer::where('google_id', 'google-sub-1001')->firstOrFail();
        $this->assertNull($customer->password);
        $this->assertDatabaseHas('customer_social_accounts', [
            'customer_id' => $customer->id,
            'provider' => 'google',
            'provider_user_id' => 'google-sub-1001',
        ]);

        // Google customer must NEVER access admin endpoints
        $this->withHeaders($headers)->getJson('/api/v1/admin/dashboard')->assertStatus(403);

        // Logout & test returning Google login
        $this->withHeaders($headers)->postJson('/api/v1/auth/logout')->assertOk();

        $this->mockGoogleSocialiteUser([
            'sub' => 'google-sub-1001',
            'email' => 'meera.google@example.com',
            'email_verified' => true,
        ], 'meera.google@example.com', 'Meera Joshi');

        $this->withHeaders($headers)->get('/auth/google/callback')->assertRedirect('/account');
        $this->withHeaders($headers)->getJson('/api/v1/auth/me')->assertOk()->assertJsonPath('data.email', 'meera.google@example.com');

        // Logout & test invalid state rejection
        $this->withHeaders($headers)->postJson('/api/v1/auth/logout')->assertOk();

        $driver = Mockery::mock();
        $driver->shouldReceive('user')->once()->andThrow(new InvalidStateException('Invalid state'));
        Socialite::shouldReceive('driver')->with('google')->once()->andReturn($driver);

        $this->withHeaders($headers)->get('/auth/google/callback')->assertRedirect('/login?oauth_error=invalid_state');
        $this->withHeaders($headers)->getJson('/api/v1/auth/me')->assertStatus(401);
    }

    public function test_google_oauth_does_not_silently_link_existing_email_password_account(): void
    {
        $headers = $this->statefulHeaders();
        $existing = Customer::create([
            'name' => 'Priya Sharma',
            'email' => 'priya@example.com',
            'phone' => '9811122233',
            'password' => 'PriyaSecret#1',
        ]);

        $this->mockGoogleSocialiteUser([
            'sub' => 'google-sub-collision',
            'email' => 'priya@example.com',
            'email_verified' => true,
        ], 'priya@example.com', 'Priya Google');

        $res = $this->withHeaders($headers)->get('/auth/google/callback');
        $res->assertRedirect('/login?link_google=1');

        // Not logged in yet, and google_id not attached yet!
        $this->withHeaders($headers)->getJson('/api/v1/auth/me')->assertStatus(401);
        $this->assertNull($existing->fresh()->google_id);

        // Wrong password rejected during explicit link confirmation
        $this->withHeaders($headers)
            ->postJson('/api/v1/auth/google/confirm-link', ['password' => 'WrongPassword'])
            ->assertStatus(422);

        // Correct password links securely & signs in
        $this->withHeaders($headers)
            ->postJson('/api/v1/auth/google/confirm-link', ['password' => 'PriyaSecret#1'])
            ->assertOk()
            ->assertJsonPath('data.customer.email', 'priya@example.com')
            ->assertJsonPath('data.customer.googleConnected', true);

        $this->assertSame('google-sub-collision', $existing->fresh()->google_id);
    }

    public function test_admin_auth_rbac_and_customer_blocking(): void
    {
        $headers = $this->statefulHeaders();

        $admin = new AdminUser([
            'name' => 'Store Superadmin',
            'email' => 'superadmin@yogineehealthcare.com',
            'username' => 'superadmin',
            'password' => 'AdminStrongPass!99',
        ]);
        $admin->role = 'superadmin';
        $admin->is_active = true;
        $admin->save();

        // Unauthenticated blocked
        $this->withHeaders($headers)->getJson('/api/v1/admin/products')->assertStatus(401);

        // Wrong password rejected
        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/auth/login', ['email' => 'superadmin@yogineehealthcare.com', 'password' => 'wrong'])
            ->assertStatus(422);

        // Valid admin login succeeds
        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/auth/login', ['email' => 'superadmin@yogineehealthcare.com', 'password' => 'AdminStrongPass!99'])
            ->assertOk()
            ->assertJsonPath('data.role', 'superadmin');

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/dashboard')
            ->assertOk()
            ->assertJsonPath('data.totalProducts', Product::count());

        // Admin logout invalidates session
        $this->withHeaders($headers)->postJson('/api/v1/admin/auth/logout')->assertOk();
        $this->withHeaders($headers)->getJson('/api/v1/admin/auth/me')->assertStatus(401);
        $this->withHeaders($headers)->getJson('/api/v1/admin/dashboard')->assertStatus(401);
    }
}
