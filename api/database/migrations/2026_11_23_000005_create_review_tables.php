<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_item_id')->unique()->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->foreignId('shop_id')->constrained()->cascadeOnDelete();
            $table->foreignId('customer_id')->constrained('users')->cascadeOnDelete();
            $table->string('variant_name');
            $table->unsignedTinyInteger('rating');
            $table->text('body')->nullable();
            $table->json('tags')->nullable();
            $table->boolean('is_anonymous')->default(false);
            $table->unsignedInteger('helpful_count')->default(0);
            $table->text('shop_reply')->nullable();
            $table->timestamp('shop_replied_at')->nullable();
            $table->timestamps();

            $table->index(['product_id', 'rating']);
            $table->index(['shop_id', 'shop_replied_at']);
        });

        Schema::create('review_photos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_review_id')->constrained()->cascadeOnDelete();
            $table->string('path');
            $table->unsignedTinyInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('review_helpful_votes', function (Blueprint $table) {
            $table->foreignId('product_review_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->timestamp('created_at')->nullable();
            $table->primary(['product_review_id', 'user_id']);
        });

        Schema::create('reports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('reporter_id')->constrained('users')->cascadeOnDelete();
            $table->morphs('reportable');
            $table->string('reason', 500);
            $table->string('status', 20)->default('open')->index();
            $table->timestamps();

            $table->unique(['reporter_id', 'reportable_type', 'reportable_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reports');
        Schema::dropIfExists('review_helpful_votes');
        Schema::dropIfExists('review_photos');
        Schema::dropIfExists('product_reviews');
    }
};
