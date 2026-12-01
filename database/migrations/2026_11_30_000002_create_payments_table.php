<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('payments', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('booking_id')->constrained('bookings')->restrictOnDelete();
            $table->string('order_id', 50)->unique();
            $table->string('transaction_id', 100)->nullable()->unique();
            $table->string('method', 30);
            $table->unsignedBigInteger('amount');
            $table->string('status', 30)->default('pending')->index();
            $table->string('va_number', 80)->nullable();
            $table->text('qr_url')->nullable();
            $table->json('provider_details')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
        });
    }
    public function down(): void { Schema::dropIfExists('payments'); }
};
