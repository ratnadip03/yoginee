<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Expand banners table
        Schema::table('banners', function (Blueprint $table) {
            $table->string('placement', 40)->default('banner_1')->after('id')->index();
            $table->string('media_type', 20)->default('image')->after('placement');
            $table->string('video_url', 500)->nullable()->after('mobile_image');
            $table->string('poster_image', 500)->nullable()->after('video_url');
            $table->string('subheading', 255)->nullable()->after('title');
            $table->text('description')->nullable()->after('subtitle');
            $table->string('secondary_button_text', 80)->nullable()->after('button_link');
            $table->string('secondary_button_link', 255)->nullable()->after('secondary_button_text');
            $table->timestamp('start_date')->nullable()->after('is_active');
            $table->timestamp('end_date')->nullable()->after('start_date');
        });

        // 2. Create reviews table
        Schema::create('reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->foreignId('product_id')->nullable()->constrained('products')->cascadeOnDelete();
            $table->string('display_name', 120);
            $table->unsignedTinyInteger('rating')->default(5);
            $table->string('title', 191);
            $table->text('body');
            $table->enum('status', ['pending', 'approved', 'rejected', 'hidden'])->default('pending')->index();
            $table->boolean('is_featured')->default(false);
            $table->boolean('is_pinned')->default(false);
            $table->integer('sort_order')->default(0);
            $table->foreignId('moderator_id')->nullable()->constrained('admins')->nullOnDelete();
            $table->timestamp('moderated_at')->nullable();
            $table->text('admin_notes')->nullable();
            $table->timestamps();
        });

        // 3. Create review_media table
        Schema::create('review_media', function (Blueprint $table) {
            $table->id();
            $table->foreignId('review_id')->constrained('reviews')->cascadeOnDelete();
            $table->enum('media_type', ['image', 'video'])->default('image');
            $table->string('file_path', 500);
            $table->string('thumbnail_path', 500)->nullable();
            $table->string('caption', 191)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('review_media');
        Schema::dropIfExists('reviews');

        Schema::table('banners', function (Blueprint $table) {
            $table->dropColumn([
                'placement',
                'media_type',
                'video_url',
                'poster_image',
                'subheading',
                'description',
                'secondary_button_text',
                'secondary_button_link',
                'start_date',
                'end_date',
            ]);
        });
    }
};
