<?php

namespace Tests\Feature;

use App\Models\AdminUser;
use App\Models\Banner;
use App\Models\Customer;
use App\Models\Product;
use App\Models\Review;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class HomepageAndReviewsTest extends TestCase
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

    public function test_public_banners_endpoint_supports_placement_filter(): void
    {
        // 1. Fetch Banner 1 (Hero Carousel)
        $resHero = $this->withHeaders($this->statefulHeaders())
            ->getJson('/api/v1/banners?placement=banner_1');

        $resHero->assertStatus(200);
        $heroBanners = $resHero->json('data');
        $this->assertNotEmpty($heroBanners);
        foreach ($heroBanners as $b) {
            $this->assertEquals('banner_1', $b['placement']);
        }

        // 2. Fetch Banner 2 (Mid-Page Promo)
        $resPromo = $this->withHeaders($this->statefulHeaders())
            ->getJson('/api/v1/banners?placement=banner_2');

        $resPromo->assertStatus(200);
        $promoBanners = $resPromo->json('data');
        $this->assertNotEmpty($promoBanners);
        foreach ($promoBanners as $b) {
            $this->assertEquals('banner_2', $b['placement']);
        }
    }

    public function test_customer_storefront_never_exposes_demo_placeholder_products(): void
    {
        // Insert a dummy demo placeholder product to test filter resilience
        Product::create([
            'category_id' => 1,
            'name' => '[Demo Placeholder] Temporary Scalp Tonic',
            'slug' => 'demo-placeholder-tonic',
            'sku' => 'DEMO-TONIC-01',
            'description' => 'Placeholder item for catalog testing',
            'mrp_paise' => 39900,
            'price_paise' => 34900,
            'stock' => 20,
            'images' => [],
            'status' => 'published',
        ]);

        $response = $this->withHeaders($this->statefulHeaders())
            ->getJson('/api/v1/products');

        $response->assertStatus(200);
        $products = $response->json('data');

        $this->assertNotEmpty($products);
        foreach ($products as $p) {
            $this->assertStringNotContainsString('[Demo Placeholder]', $p['name']);
        }
    }

    public function test_brand_content_endpoint_returns_verified_ayurvedic_details(): void
    {
        $response = $this->withHeaders($this->statefulHeaders())
            ->getJson('/api/v1/content/brand');

        $response->assertStatus(200);
        $brand = $response->json('data');

        $this->assertNotEmpty($brand['pharmacyInfo']['name']);
        $this->assertStringContainsString('Shri Shailam Ayurvedic Pharmacy', $brand['pharmacyInfo']['name']);
        $this->assertNotEmpty($brand['ingredients']);
        $this->assertEquals('Bhringraj', $brand['ingredients'][0]['name']);
    }

    public function test_customer_review_submission_with_profanity_is_rejected(): void
    {
        $response = $this->withHeaders($this->statefulHeaders())
            ->postJson('/api/v1/reviews', [
                'displayName' => 'Angry User',
                'rating' => 1,
                'title' => 'This is total bullshit',
                'body' => 'I am very upset, this is absolute scam and complete bullshit.',
            ]);

        $response->assertStatus(422)
            ->assertJsonStructure(['message', 'errors']);

        // Verify it was logged as rejected in the database with admin notes
        $rejected = Review::where('display_name', 'Angry User')->first();
        $this->assertNotNull($rejected);
        $this->assertEquals('rejected', $rejected->status);
        $this->assertStringContainsString('Automated filter blocked submission', $rejected->admin_notes);
    }

    public function test_clean_customer_review_is_accepted_as_pending_and_moderated_by_admin(): void
    {
        // 1. Submit clean customer review
        $submitRes = $this->withHeaders($this->statefulHeaders())
            ->postJson('/api/v1/reviews', [
                'displayName' => 'Sunil Joshi',
                'rating' => 5,
                'title' => 'Excellent soothing scalp oil',
                'body' => 'The oil feels remarkably pure and cools down the scalp pleasantly.',
            ]);

        $submitRes->assertStatus(201);
        $reviewId = $submitRes->json('data.id');

        // Review should be pending and NOT yet appear in public reviews
        $publicRes = $this->withHeaders($this->statefulHeaders())->getJson('/api/v1/reviews');
        $publicIds = collect($publicRes->json('data'))->pluck('id')->all();
        $this->assertNotContains((string) $reviewId, $publicIds);

        // 2. Admin logs in and approves review
        $admin = AdminUser::create([
            'name' => 'Store Moderator',
            'email' => 'mod@yogineehealthcare.com',
            'password' => Hash::make('SecretPass123!'),
            'role' => 'admin',
        ]);

        $adminLogin = $this->withHeaders($this->statefulHeaders())
            ->postJson('/api/v1/admin/auth/login', [
                'email' => 'mod@yogineehealthcare.com',
                'password' => 'SecretPass123!',
            ]);
        $adminLogin->assertStatus(200);

        // Admin updates status to approved
        $approveRes = $this->withHeaders($this->statefulHeaders())
            ->patchJson("/api/v1/admin/reviews/{$reviewId}/status", [
                'status' => 'approved',
                'adminNotes' => 'Verified customer feedback',
            ]);
        $approveRes->assertStatus(200)
            ->assertJsonPath('data.status', 'approved');

        // 3. Now the review is visible on the customer storefront
        $publicAfter = $this->withHeaders($this->statefulHeaders())->getJson('/api/v1/reviews');
        $publicAfterIds = collect($publicAfter->json('data'))->pluck('id')->all();
        $this->assertContains((string) $reviewId, $publicAfterIds);
    }
}
