<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('midtrans:check {--order=}', function () {
    $service = app(\App\Services\MidtransService::class);
    try {
        $order = $this->option('order');
        if (!$order) {
            $order = 'LB-CHECK-' . \Illuminate\Support\Str::uuid();
            $this->line('Order ID: ' . $order);
            $data = $service->chargeQris($order, 10000);
        } else {
            $data = $service->status($order);
        }
        $this->info('Respons Midtrans Sandbox diterima.');
        $this->line('Order ID: ' . $order);
        $this->line('Status code: ' . ($data['status_code'] ?? '-'));
        $this->line('Transaction status: ' . ($data['transaction_status'] ?? '-'));
        $this->line('QR tersedia: ' . (collect($data['actions'] ?? [])->contains(fn($action) => str_starts_with((string) ($action['name'] ?? ''), 'generate-qr-code')) ? 'Ya' : 'Tidak / tidak dikembalikan'));
        $this->comment('Ini transaksi pengujian Sandbox, bukan tiket atau pembayaran nyata.');
        return 0;
    } catch (\Illuminate\Http\Client\ConnectionException $e) {
        $this->error('Koneksi Midtrans gagal atau timeout. Periksa internet; cek Order ID di dashboard sebelum mencoba lagi.');
        return 1;
    } catch (\RuntimeException $e) {
        $this->error($e->getMessage());
        return 1;
    } catch (\Throwable $e) {
        $this->error('Pengujian gagal. Periksa konfigurasi dan dashboard tanpa membagikan kredensial.');
        return 1;
    }
})->purpose('Uji pembuatan QRIS Sandbox atau baca status order yang sudah dibuat');
