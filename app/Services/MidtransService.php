<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use RuntimeException;

class MidtransService
{
    private function request()
    {
        if (config('midtrans.is_production') !== false) {
            throw new RuntimeException('Tahap integrasi ini hanya mengizinkan Sandbox.');
        }
        $key = trim((string) config('midtrans.server_key'));
        if ($key === '') {
            throw new RuntimeException('MIDTRANS_SERVER_KEY belum diatur.');
        }
        return Http::baseUrl('https://api.sandbox.midtrans.com/v2')
            ->withBasicAuth($key, '')->acceptJson()->asJson()
            ->connectTimeout(10)->timeout(25)->withOptions(['allow_redirects' => false]);
    }

    public function chargeQris(string $orderId, int $amount): array
    {
        return $this->charge($orderId, $amount, 'qris');
    }

    public function charge(string $orderId, int $amount, string $method): array
    {
        if ($amount < 1 || !preg_match('/^[A-Za-z0-9_-]{1,50}$/D', $orderId)) {
            throw new RuntimeException('Data transaksi tidak valid.');
        }
        $extra = match ($method) {
            'qris' => ['payment_type' => 'qris'],
            'bca', 'bni', 'bri', 'permata' => ['payment_type' => 'bank_transfer', 'bank_transfer' => ['bank' => $method]],
            'mandiri' => ['payment_type' => 'echannel', 'echannel' => ['bill_info1' => 'Pembayaran:', 'bill_info2' => 'Lok Baintan Explorer']],
            'gopay' => ['payment_type' => 'gopay', 'gopay' => ['enable_callback' => false]],
            'shopeepay' => ['payment_type' => 'shopeepay', 'shopeepay' => ['callback_url' => url('/')]],
            default => throw new RuntimeException('Metode tidak tersedia.'),
        };
        $response = $this->request()->post('charge', $extra + [
            'transaction_details' => ['order_id' => $orderId, 'gross_amount' => $amount],
        ]);
        $data = $response->json();
        if (
            !is_array($data) || !$response->successful() || (string) ($data['status_code'] ?? '') !== '201'
            || ($data['order_id'] ?? '') !== $orderId || empty($data['transaction_id'])
        ) {
            $code = is_array($data) ? (string) ($data['status_code'] ?? $response->status()) : (string) $response->status();
            throw new RuntimeException('Midtrans menolak atau belum mengonfirmasi pembuatan transaksi. Kode: ' . preg_replace('/[^0-9]/', '', $code));
        }
        return $data;
    }

    public function status(string $orderId): array
    {
        if (!preg_match('/^[A-Za-z0-9_-]{1,50}$/D', $orderId)) {
            throw new RuntimeException('Order ID tidak valid.');
        }
        $response = $this->request()->get(rawurlencode($orderId) . '/status');
        $data = $response->json();
        if (!$response->successful() || !is_array($data) || ($data['order_id'] ?? '') !== $orderId || empty($data['transaction_status'])) {
            throw new RuntimeException('Status transaksi belum dapat diverifikasi.');
        }
        return $data;
    }
}
