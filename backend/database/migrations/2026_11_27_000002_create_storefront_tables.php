<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('categories', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120);
            $table->string('slug', 160)->unique();
            $table->text('description')->nullable();
            $table->string('image', 500)->nullable();
            $table->integer('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('category_id')->constrained('categories')->restrictOnDelete();
            $table->string('name', 191);
            $table->string('slug', 191)->unique();
            $table->string('sku', 80)->unique();
            $table->text('description');
            $table->string('short_description', 500)->nullable();
            $table->text('ingredients')->nullable();
            $table->text('usage')->nullable();
            $table->text('safety_info')->nullable();
            $table->text('additional_details')->nullable();
            $table->unsignedInteger('mrp_paise');
            $table->unsignedInteger('price_paise');
            $table->unsignedInteger('stock')->default(0);
            $table->unsignedInteger('low_stock_threshold')->default(10);
            $table->json('images');
            $table->string('video_url', 500)->nullable();
            $table->string('badge', 32)->default('');
            $table->boolean('is_featured')->default(false);
            $table->boolean('is_best_seller')->default(false);
            $table->enum('status', ['published', 'draft', 'archived'])->default('published');
            $table->timestamps();
        });

        Schema::create('product_variants', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->string('name', 120);
            $table->string('sku', 80);
            $table->unsignedInteger('mrp_paise');
            $table->unsignedInteger('price_paise');
            $table->unsignedInteger('stock')->default(0);
            $table->boolean('is_default')->default(false);
            $table->timestamps();
        });

        Schema::create('banners', function (Blueprint $table) {
            $table->id();
            $table->string('title', 191);
            $table->text('subtitle')->nullable();
            $table->string('desktop_image', 500);
            $table->string('mobile_image', 500);
            $table->string('button_text', 80)->default('Shop now');
            $table->string('button_link', 255)->default('/shop');
            $table->integer('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('coupons', function (Blueprint $table) {
            $table->id();
            $table->string('code', 60)->unique();
            $table->enum('discount_type', ['percentage', 'fixed']);
            $table->unsignedInteger('discount_value');
            $table->unsignedInteger('min_order_paise')->default(0);
            $table->unsignedInteger('max_discount_paise')->nullable();
            $table->timestamp('start_date');
            $table->timestamp('expiry_date');
            $table->unsignedInteger('usage_limit')->default(100);
            $table->unsignedInteger('used_count')->default(0);
            $table->json('product_ids')->nullable();
            $table->json('category_ids')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('wishlists', function (Blueprint $table) {
            $table->id();
            $table->foreignId('customer_id')->constrained('customers')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['customer_id', 'product_id']);
        });

        Schema::create('carts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->cascadeOnDelete();
            $table->string('session_id', 120)->nullable()->index();
            $table->string('coupon_code', 60)->nullable();
            $table->timestamps();

            $table->unique('customer_id');
        });

        Schema::create('cart_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cart_id')->constrained('carts')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->foreignId('variant_id')->nullable()->constrained('product_variants')->nullOnDelete();
            $table->unsignedInteger('quantity')->default(1);
            $table->timestamps();

            $table->unique(['cart_id', 'product_id', 'variant_id']);
        });

        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('order_number', 60)->unique();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->unsignedInteger('subtotal_paise');
            $table->unsignedInteger('shipping_paise')->default(0);
            $table->unsignedInteger('cod_charge_paise')->default(0);
            $table->string('coupon_code', 60)->nullable();
            $table->unsignedInteger('coupon_discount_paise')->default(0);
            $table->unsignedInteger('total_paise');
            $table->enum('payment_method', ['razorpay', 'cod']);
            $table->enum('payment_status', ['pending', 'paid', 'failed', 'refunded'])->default('pending');
            $table->enum('refund_status', ['none', 'requested', 'processing', 'refunded'])->default('none');
            $table->text('refund_note')->nullable();
            $table->string('fulfillment_status', 40)->default('placed');
            $table->json('status_history');
            $table->json('shipping_address');
            $table->string('razorpay_order_id', 120)->nullable();
            $table->string('razorpay_payment_id', 120)->nullable();
            $table->boolean('is_demo_order')->default(false);
            $table->timestamps();
        });

        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products')->restrictOnDelete();
            $table->foreignId('variant_id')->nullable()->constrained('product_variants')->nullOnDelete();
            $table->string('product_name', 191);
            $table->string('variant_name', 120)->nullable();
            $table->unsignedInteger('quantity');
            $table->unsignedInteger('price_paise');
            $table->unsignedInteger('mrp_paise');
            $table->string('image', 500)->nullable();
            $table->timestamps();
        });

        Schema::create('announcements', function (Blueprint $table) {
            $table->id();
            $table->string('text', 255);
            $table->boolean('is_active')->default(true);
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('homepage_sections', function (Blueprint $table) {
            $table->id();
            $table->string('type', 40);
            $table->string('title', 191);
            $table->text('subtitle')->nullable();
            $table->boolean('is_visible')->default(true);
            $table->integer('sort_order')->default(0);
            $table->json('data')->nullable();
            $table->timestamps();
        });

        Schema::create('faqs', function (Blueprint $table) {
            $table->id();
            $table->text('question');
            $table->text('answer');
            $table->integer('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('policy_pages', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 120)->unique();
            $table->string('title', 191);
            $table->longText('content');
            $table->timestamps();
        });

        Schema::create('site_settings', function (Blueprint $table) {
            $table->id();
            $table->string('business_name', 191);
            $table->string('business_email', 191);
            $table->string('business_phone', 40);
            $table->text('business_address');
            $table->string('logo_url', 500)->nullable();
            $table->unsignedInteger('shipping_charge_paise')->default(4900);
            $table->unsignedInteger('free_shipping_threshold_paise')->default(49900);
            $table->boolean('cod_available')->default(true);
            $table->unsignedInteger('cod_charge_paise')->default(0);
            $table->string('promo_text', 255)->nullable();
            $table->boolean('announcement_enabled')->default(true);
            $table->json('brand_content')->nullable();
            $table->timestamps();
        });

        Schema::create('admin_activities', function (Blueprint $table) {
            $table->id();
            $table->string('action', 120);
            $table->text('details');
            $table->foreignId('admin_id')->nullable()->constrained('admins')->nullOnDelete();
            $table->string('admin_name', 120);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('admin_activities');
        Schema::dropIfExists('site_settings');
        Schema::dropIfExists('policy_pages');
        Schema::dropIfExists('faqs');
        Schema::dropIfExists('homepage_sections');
        Schema::dropIfExists('announcements');
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
        Schema::dropIfExists('cart_items');
        Schema::dropIfExists('carts');
        Schema::dropIfExists('wishlists');
        Schema::dropIfExists('coupons');
        Schema::dropIfExists('banners');
        Schema::dropIfExists('product_variants');
        Schema::dropIfExists('products');
        Schema::dropIfExists('categories');
    }
};
