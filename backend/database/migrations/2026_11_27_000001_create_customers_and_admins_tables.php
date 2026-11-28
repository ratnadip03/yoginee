<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('customers', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120);
            $table->string('email', 191)->unique();
            $table->string('phone', 20)->nullable();
            $table->string('password')->nullable();
            $table->string('google_id', 191)->nullable()->unique();
            $table->timestamp('email_verified_at')->nullable();
            $table->string('avatar_url', 500)->nullable();
            $table->enum('status', ['active', 'suspended'])->default('active');
            $table->rememberToken();
            $table->timestamps();
        });

        Schema::create('customer_social_accounts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('customer_id')->constrained('customers')->cascadeOnDelete();
            $table->string('provider', 32);
            $table->string('provider_user_id', 191);
            $table->string('provider_email', 191);
            $table->boolean('email_verified')->default(false);
            $table->string('avatar_url', 500)->nullable();
            $table->timestamps();

            $table->unique(['provider', 'provider_user_id']);
            $table->unique(['customer_id', 'provider']);
        });

        Schema::create('customer_addresses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('customer_id')->constrained('customers')->cascadeOnDelete();
            $table->string('name', 120);
            $table->string('phone', 20);
            $table->string('email', 191)->nullable();
            $table->string('house_number', 120);
            $table->string('street', 191);
            $table->string('area', 191);
            $table->string('city', 120);
            $table->string('state', 120);
            $table->string('pin_code', 12);
            $table->boolean('is_default')->default(false);
            $table->timestamps();
        });

        Schema::create('admins', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120);
            $table->string('email', 191)->unique();
            $table->string('username', 80)->nullable()->unique();
            $table->string('password');
            $table->enum('role', ['admin', 'superadmin'])->default('admin');
            $table->boolean('is_active')->default(true);
            $table->timestamp('last_login_at')->nullable();
            $table->rememberToken();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('admins');
        Schema::dropIfExists('customer_addresses');
        Schema::dropIfExists('customer_social_accounts');
        Schema::dropIfExists('customers');
    }
};
