<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\Payment;
use App\Services\MidtransService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class BookingPaymentController extends Controller
{
    public function store(Request $request, MidtransService $midtrans)
    {
        $data = $request->validate([
            'code' => 'required|uuid',
            'customer_name' => 'required|string|max:80',
            'visit_date' => 'required|date_format:Y-m-d|after_or_equal:' . now('Asia/Makassar')->toDateString(),
            'visitors' => 'required|integer|min:1|max:999',
            'package_code' => ['required', Rule::in(['siring', 'dermaga-lokal', 'martapura'])],
            'departure' => ['required', Rule::in(['siring', 'desa', 'banjarbaru'])],
            'activities' => 'required|array|min:1|max:4',
            'activities.*' => 'required|string|max:150',
            'notes' => 'nullable|string|max:1000',
        ]);
        $method = $request->validate(['method' => ['nullable', Rule::in(['qris', 'bca', 'bni', 'bri', 'permata', 'mandiri', 'gopay', 'shopeepay', 'cash', 'bsi', 'btn', 'cimb', 'danamon', 'dana', 'ovo', 'linkaja'])]])['method'] ?? 'qris';
        abort_if(config('midtrans.is_production') !== false, 403, 'Hanya pengujian.');
        $localStatus = $method === 'cash' ? 'awaiting_cash' : (in_array($method, ['bsi', 'btn', 'cimb', 'danamon', 'dana', 'ovo', 'linkaja'], true) ? 'simulated' : null);
        $existing = Booking::where('code', $data['code'])->first();
        if ($existing) {
            $this->authorizeBooking($request, $existing);
            return $this->payload($existing, $existing->payments()->firstOrFail());
        }
        [$price, $capacity] = match ($data['package_code']) {
            'siring' => [450000, 15],
            'dermaga-lokal' => [250000, 8],
            'martapura' => [50000, 1],
        };
        $amount = intdiv($data['visitors'] + $capacity - 1, $capacity) * $price;
        [$booking, $payment] = DB::transaction(function () use ($data, $amount, $method, $localStatus) {
            $booking = new Booking;
            $booking->forceFill($data + ['total_amount' => $amount, 'status' => $localStatus ?? 'pending'])->save();
            $payment = new Payment;
            $payment->forceFill(['booking_id' => $booking->id, 'order_id' => 'LB-' . Str::uuid(), 'method' => $method, 'amount' => $amount, 'status' => $localStatus ?? 'creating'])->save();
            return [$booking, $payment];
        });
        $request->session()->put('lb_booking_' . $booking->code, true);
        if ($localStatus !== null) return $this->payload($booking, $payment);
        try {
            $response = $midtrans->charge($payment->order_id, $amount, $method);
            $url = collect($response['actions'] ?? [])->firstWhere('name', 'generate-qr-code')['url'] ?? null;
            $parts = is_string($url) ? parse_url($url) : false;
            if (!$parts || ($parts['scheme'] ?? '') !== 'https' || !in_array($parts['host'] ?? '', ['api.sandbox.midtrans.com', 'api.sandbox.veritrans.co.id'], true)) {
                $url = null;
            }
            $payment->forceFill(['transaction_id' => $response['transaction_id'], 'qr_url' => $url, 'va_number' => $response['va_numbers'][0]['va_number'] ?? $response['permata_va_number'] ?? $response['bill_key'] ?? null, 'provider_details' => ['biller_code' => $response['biller_code'] ?? null, 'actions' => $response['actions'] ?? [], 'expiry_time' => $response['expiry_time'] ?? null], 'status' => 'pending'])->save();
        } catch (\Throwable $e) {
            // Do not retry charge blindly: provider may have accepted it.
            $payment->forceFill(['status' => 'unknown'])->save();
        }
        return $this->payload($booking, $payment);
    }

    private function authorizeBooking(Request $request, Booking $booking): void
    {
        abort_unless($request->session()->get('lb_booking_' . $booking->code) === true, 404);
    }

    public function status(Request $request, string $code, MidtransService $midtrans)
    {
        $booking = Booking::where('code', $code)->firstOrFail();
        $this->authorizeBooking($request, $booking);
        $payment = $booking->payments()->firstOrFail();
        if (!in_array($payment->status, ['paid', 'awaiting_cash', 'simulated'], true)) {
            try {
                $data = $midtrans->status($payment->order_id);
                if (!isset($data['gross_amount'], $data['transaction_id']) || !is_numeric($data['gross_amount']) || (float)$data['gross_amount'] !== (float)$payment->amount || ($data['payment_type'] ?? '') !== match ($payment->method) {
                    'bca', 'bni', 'bri', 'permata' => 'bank_transfer',
                    'mandiri' => 'echannel',
                    default => $payment->method
                } || ($payment->transaction_id && $payment->transaction_id !== $data['transaction_id'])) {
                    abort(409, 'Data pembayaran tidak cocok.');
                }
                $status = match ($data['transaction_status']) {
                    'settlement' => in_array($data['fraud_status'] ?? 'accept', ['accept'], true) ? 'paid' : 'pending',
                    'expire', 'cancel', 'deny', 'failure' => 'failed',
                    default => 'pending',
                };
                DB::transaction(function () use ($payment, $booking, $status, $data) {
                    $fresh = Payment::whereKey($payment->id)->lockForUpdate()->firstOrFail();
                    if ($fresh->status === 'paid') return;
                    $fresh->forceFill(['status' => $status, 'provider_details' => array_merge($fresh->provider_details ?? [], array_filter(['expiry_time' => $data['expiry_time'] ?? null, 'failure_reason' => $status === 'failed' ? $data['transaction_status'] : null], fn($v) => $v !== null)), 'transaction_id' => $data['transaction_id'], 'paid_at' => $status === 'paid' ? now() : null])->save();
                    $booking->forceFill(['status' => $status])->save();
                });
            } catch (\RuntimeException $e) {
                return response()->json(['message' => 'Status belum dapat diperiksa. Coba kembali.'], 503);
            }
        }
        return $this->payload($booking->fresh(), $payment->fresh());
    }

    private function expiryIso($value): ?string
    {
        if (!is_string($value) || $value === '') return null;
        try {
            return \Illuminate\Support\Carbon::parse($value, 'Asia/Jakarta')->toIso8601String();
        } catch (\Throwable $e) {
            return null;
        }
    }

    private function payload(Booking $booking, Payment $payment)
    {
        return response()->json(['code' => $booking->code, 'order_id' => $payment->order_id, 'amount' => $payment->amount, 'status' => $payment->status, 'qr_url' => $payment->qr_url, 'method' => $payment->method, 'va_number' => $payment->va_number, 'biller_code' => $payment->provider_details['biller_code'] ?? null, 'actions' => $payment->provider_details['actions'] ?? [], 'expiry_at' => $this->expiryIso($payment->provider_details['expiry_time'] ?? null), 'failure_reason' => $payment->provider_details['failure_reason'] ?? null, 'ticket_code' => in_array($payment->status, ['paid', 'awaiting_cash', 'simulated'], true) ? 'LB-' . $booking->code : null]);
    }
}
