<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('bookings', function (Blueprint $table): void {
            $table->id();
            $table->uuid('code')->unique();
            $table->string('customer_name', 80);
            $table->date('visit_date');
            $table->unsignedInteger('visitors');
            $table->string('package_code', 40);
            $table->string('departure', 40);
            $table->json('activities');
            $table->text('notes')->nullable();
            $table->unsignedBigInteger('total_amount');
            $table->string('status', 30)->default('pending')->index();
            $table->timestamps();
        });
    }
    public function down(): void { Schema::dropIfExists('bookings'); }
};
