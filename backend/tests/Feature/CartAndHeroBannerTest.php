<?php

namespace Tests\Feature;

use App\Models\AdminUser;
use App\Models\Banner;
use App\Models\CartItem;
use App\Models\Category;
use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductVariant;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CartAndHeroBannerTest extends TestCase
{
    use RefreshDatabase;

    private function statefulHeaders(): array
    {
        return [
            'Referer' => 'http://localhost:5173/',
            'Origin' => 'http://localhost:5173',
        ];
    }

    private function fakeValidPng(string $filename, int $width, int $height): UploadedFile
    {
        $pngChunk = static function (string $type, string $data): string {
            return pack('N', strlen($data)).$type.$data.pack('N', crc32($type.$data));
        };
        $ihdr = pack('NNCCCCC', $width, $height, 8, 2, 0, 0, 0);
        // Single filter-byte + minimal RGB scanline compressed payload (valid header + dimensions)
        $idat = gzcompress(str_repeat("\x00\x20\x30\x25", min(4, $width)));
        $png = "\x89PNG\r\n\x1a\n"
            .$pngChunk('IHDR', $ihdr)
            .$pngChunk('IDAT', $idat)
            .$pngChunk('IEND', '');

        return UploadedFile::fake()->createWithContent($filename, $png);
    }

    public function test_cart_deduplicates_null_and_variant_items_and_enforces_stock(): void
    {
        $category = Category::create([
            'name' => 'Hair Care',
            'slug' => 'hair-care',
            'is_active' => true,
        ]);

        $product = Product::create([
            'category_id' => $category->id,
            'name' => 'Yoginee Bhringa Hair Oil',
            'slug' => 'yoginee-bhringa-hair-oil',
            'sku' => 'YOG-100',
            'description' => 'Ayurvedic oil',
            'mrp_paise' => 29900,
            'price_paise' => 24900,
            'stock' => 4,
            'images' => ['/assets/products/yoginee-bhringa-hair-oil-main.webp'],
            'status' => 'published',
        ]);

        $v1 = ProductVariant::create([
            'product_id' => $product->id,
            'name' => '100 ml',
            'sku' => 'YOG-100-A',
            'mrp_paise' => 29900,
            'price_paise' => 24900,
            'stock' => 3,
            'is_default' => true,
        ]);

        $v2 = ProductVariant::create([
            'product_id' => $product->id,
            'name' => '200 ml',
            'sku' => 'YOG-200-B',
            'mrp_paise' => 54900,
            'price_paise' => 44900,
            'stock' => 5,
            'is_default' => false,
        ]);

        $customer = Customer::create([
            'name' => 'Test Buyer',
            'email' => 'buyer@example.com',
            'password' => Hash::make('Pass@1234'),
            'auth_provider' => 'email',
        ]);

        $this->actingAs($customer, 'web');

        // Repeated adds of same variant increment without creating duplicate rows
        $this->withHeaders($this->statefulHeaders())
            ->postJson('/api/v1/cart/items', ['productId' => $product->id, 'variantId' => $v1->id, 'quantity' => 1])
            ->assertStatus(200);
        $res = $this->withHeaders($this->statefulHeaders())
            ->postJson('/api/v1/cart/items', ['productId' => $product->id, 'variantId' => $v1->id, 'quantity' => 2]);
        $res->assertStatus(200);
        $this->assertCount(1, $res->json('data.items'));
        $this->assertSame(3, $res->json('data.items.0.quantity'));

        // Exceeding stock for v1 returns 422
        $overRes = $this->withHeaders($this->statefulHeaders())
            ->postJson('/api/v1/cart/items', ['productId' => $product->id, 'variantId' => $v1->id, 'quantity' => 1]);
        $overRes->assertStatus(422);

        // Adding different variant keeps separate line item
        $v2Res = $this->withHeaders($this->statefulHeaders())
            ->postJson('/api/v1/cart/items', ['productId' => $product->id, 'variantId' => $v2->id, 'quantity' => 2]);
        $v2Res->assertStatus(200);
        $this->assertCount(2, $v2Res->json('data.items'));

        // Adding with null variant twice deduplicates via variant_key = 0
        $this->withHeaders($this->statefulHeaders())
            ->postJson('/api/v1/cart/items', ['productId' => $product->id, 'quantity' => 1])
            ->assertStatus(200);
        $nullRes = $this->withHeaders($this->statefulHeaders())
            ->postJson('/api/v1/cart/items', ['productId' => $product->id, 'quantity' => 1]);
        $nullRes->assertStatus(200);
        $this->assertSame(3, CartItem::count());
    }

    public function test_admin_can_configure_hero_duration_focal_point_and_video_banner(): void
    {
        $admin = AdminUser::create([
            'name' => 'Store Admin',
            'email' => 'admin@yogineehealthcare.com',
            'password' => Hash::make('Admin@123456'),
            'role' => 'superadmin',
            'is_active' => true,
        ]);

        $this->withHeaders($this->statefulHeaders())
            ->postJson('/api/v1/admin/auth/login', [
                'email' => 'admin@yogineehealthcare.com',
                'password' => 'Admin@123456',
            ])
            ->assertStatus(200);

        $createRes = $this->withHeaders($this->statefulHeaders())
            ->postJson('/api/v1/admin/banners', [
                'placement' => 'banner_1',
                'mediaType' => 'video',
                'title' => "Pure Bhringraj.\nCold Infused.",
                'subheading' => 'AYURVEDIC HERITAGE',
                'subtitle' => "Nature's wisdom. Your ritual.",
                'description' => 'Prepared traditionally in Nippani.',
                'videoUrl' => '/assets/videos/bhringa-ritual.mp4',
                'posterImage' => '/assets/banners/horizons-hero.png',
                'focalPoint' => '65% center',
                'indexCaption' => 'BOTANICAL VIDEO',
                'durationSeconds' => 9,
                'buttonText' => 'Explore ritual',
                'buttonLink' => '/shop',
                'isActive' => true,
            ]);

        $createRes->assertStatus(201)
            ->assertJsonPath('data.mediaType', 'video')
            ->assertJsonPath('data.focalPoint', '65% center')
            ->assertJsonPath('data.indexCaption', 'BOTANICAL VIDEO')
            ->assertJsonPath('data.durationSeconds', 9);
    }

    public function test_banner_multipart_upload_validation_storage_urls_and_lifecycle_cleanup(): void
    {
        Storage::fake('public');

        // Unauthenticated users cannot upload banner media
        $this->postJson('/api/v1/admin/media', [
            'file' => $this->fakeValidPng('hero.png', 1472, 640),
        ])->assertStatus(401);

        AdminUser::create([
            'name' => 'Store Admin',
            'email' => 'admin@yogineehealthcare.com',
            'password' => Hash::make('Admin@123456'),
            'role' => 'superadmin',
            'is_active' => true,
        ]);

        $this->withHeaders($this->statefulHeaders())
            ->postJson('/api/v1/admin/auth/login', [
                'email' => 'admin@yogineehealthcare.com',
                'password' => 'Admin@123456',
            ])
            ->assertStatus(200);

        // Reject spoofed PHP / HTML payload even with .jpg extension
        $phpPayload = UploadedFile::fake()->createWithContent('evil.jpg', '<?php system($_GET["c"]); ?>');
        $this->withHeaders($this->statefulHeaders())
            ->post('/api/v1/admin/media', ['file' => $phpPayload, 'folder' => 'banners'], ['Accept' => 'application/json'])
            ->assertStatus(422);

        // Reject blob: / data: client URLs in banner persistence
        $this->withHeaders($this->statefulHeaders())
            ->postJson('/api/v1/admin/banners', [
                'title' => 'Invalid Blob Banner',
                'desktopImage' => 'blob:http://localhost:5173/1234',
                'mobileImage' => 'data:image/png;base64,iVBOR',
            ])
            ->assertStatus(422);

        // Mismatched dimensions trigger warning while storing validly under banners/
        $squareUpload = $this->fakeValidPng('square.png', 600, 600);
        $warnRes = $this->withHeaders($this->statefulHeaders())
            ->post('/api/v1/admin/media', ['file' => $squareUpload, 'folder' => 'banners', 'target' => 'desktop'], ['Accept' => 'application/json']);
        $warnRes->assertStatus(201);
        $this->assertNotEmpty($warnRes->json('data.dimensionWarning'));
        $this->assertStringStartsWith('banners/', $warnRes->json('data.path'));
        $this->assertStringStartsWith('/storage/banners/', $warnRes->json('data.url'));
        Storage::disk('public')->assertExists($warnRes->json('data.path'));

        // Multipart create stores desktop + mobile independently in banners/
        $desktopFile = $this->fakeValidPng('desktop-banner.png', 1472, 640);
        $mobileFile = $this->fakeValidPng('mobile-banner.png', 750, 800);

        $storeRes = $this->withHeaders($this->statefulHeaders())
            ->post('/api/v1/admin/banners', [
                'placement' => 'banner_1',
                'media_type' => 'image',
                'heading' => 'Monsoon Ritual Campaign',
                'description' => 'Botanical nourishment.',
                'cta_text' => 'Shop Oils',
                'cta_url' => '/shop',
                'sort_order' => 1,
                'active' => '1',
                'duration' => 8,
                'desktop_image' => $desktopFile,
                'mobile_image' => $mobileFile,
            ], ['Accept' => 'application/json']);

        $storeRes->assertStatus(201);
        $bannerId = $storeRes->json('data.id');
        $desktopPath1 = $storeRes->json('data.desktopImagePath');
        $mobilePath1 = $storeRes->json('data.mobileImagePath');

        $this->assertStringStartsWith('banners/', $desktopPath1);
        $this->assertStringStartsWith('banners/', $mobilePath1);
        $this->assertNotSame($desktopPath1, $mobilePath1);
        $this->assertSame('/storage/'.$desktopPath1, $storeRes->json('data.desktopImageUrl'));
        $this->assertSame('/storage/'.$mobilePath1, $storeRes->json('data.mobileImageUrl'));
        Storage::disk('public')->assertExists($desktopPath1);
        Storage::disk('public')->assertExists($mobilePath1);

        // Public storefront API exposes valid /storage/ URLs when active
        $this->getJson('/api/v1/banners?placement=banner_1')
            ->assertStatus(200)
            ->assertJsonPath('data.0.desktopImage', '/storage/'.$desktopPath1)
            ->assertJsonPath('data.0.mobileImage', '/storage/'.$mobilePath1);

        // Replace desktop image -> new file stored, old unused file deleted, mobile file preserved
        $replacementDesktop = $this->fakeValidPng('desktop-v2.png', 1472, 640);
        $updateRes = $this->withHeaders($this->statefulHeaders())
            ->post("/api/v1/admin/banners/{$bannerId}", [
                'desktop_image' => $replacementDesktop,
            ], ['Accept' => 'application/json']);

        $updateRes->assertStatus(200);
        $desktopPath2 = $updateRes->json('data.desktopImagePath');
        $this->assertNotSame($desktopPath1, $desktopPath2);
        Storage::disk('public')->assertMissing($desktopPath1);
        Storage::disk('public')->assertExists($desktopPath2);
        Storage::disk('public')->assertExists($mobilePath1);

        // Create a second banner sharing $mobilePath1 -> deleting first banner must NOT delete shared file
        $sharedBanner = Banner::create([
            'placement' => 'banner_2',
            'media_type' => 'image',
            'title' => 'Shared Mobile File Test',
            'desktop_image' => $desktopPath2,
            'mobile_image' => $mobilePath1,
            'button_text' => 'View',
            'button_link' => '/shop',
            'sort_order' => 1,
            'is_active' => true,
        ]);

        $this->withHeaders($this->statefulHeaders())
            ->deleteJson("/api/v1/admin/banners/{$bannerId}")
            ->assertStatus(204);

        Storage::disk('public')->assertExists($desktopPath2);
        Storage::disk('public')->assertExists($mobilePath1);

        // Deleting last referencing banner cleans up both files
        $this->withHeaders($this->statefulHeaders())
            ->deleteJson("/api/v1/admin/banners/{$sharedBanner->id}")
            ->assertStatus(204);

        Storage::disk('public')->assertMissing($desktopPath2);
        Storage::disk('public')->assertMissing($mobilePath1);
    }
}
