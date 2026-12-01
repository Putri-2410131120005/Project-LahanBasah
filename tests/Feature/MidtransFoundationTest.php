<?php
namespace Tests\Feature;

use App\Services\MidtransService;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class MidtransFoundationTest extends TestCase
{
    public function test_payment_tables_preserve_comments(): void
    {
        $this->assertTrue(Schema::hasTable('comments'));
        $this->assertTrue(Schema::hasTable('bookings'));
        $this->assertTrue(Schema::hasTable('payments'));
    }

    public function test_qris_uses_sandbox_and_server_auth(): void
    {
        config(['midtrans.server_key' => 'test-key', 'midtrans.is_production' => false]);
        Http::preventStrayRequests();
        Http::fake(['https://api.sandbox.midtrans.com/v2/charge' => Http::response([
            'status_code' => '201', 'order_id' => 'LB-TEST', 'transaction_id' => 'test-id', 'transaction_status' => 'pending',
        ], 201)]);
        $this->assertSame('pending', app(MidtransService::class)->chargeQris('LB-TEST', 10000)['transaction_status']);
        Http::assertSent(fn ($request) => $request->hasHeader('Authorization', 'Basic '.base64_encode('test-key:')) && $request['transaction_details']['gross_amount'] === 10000);
    }

    public function test_production_is_blocked(): void
    {
        config(['midtrans.server_key' => 'test-key', 'midtrans.is_production' => true]);
        Http::fake();
        $this->expectException(\RuntimeException::class);
        app(MidtransService::class)->chargeQris('LB-TEST', 10000);
    }
}
