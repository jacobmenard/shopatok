<?php

namespace App\Services;

use App\Models\Order;

class OrderCodes
{
    /** Uppercase letters and digits that are hard to misread aloud (no 0/O, 1/I/L). */
    private const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

    public function transactionCode(): string
    {
        $prefix = config('shopatok.transaction_code_prefix');

        do {
            $code = $prefix.'-'.$this->random(6);
        } while (Order::where('transaction_code', $code)->exists());

        return $code;
    }

    public function orderNumber(): string
    {
        do {
            $number = 'SPT-'.now()->format('ymd').'-'.$this->random(5);
        } while (Order::where('order_no', $number)->exists());

        return $number;
    }

    private function random(int $length): string
    {
        $max = strlen(self::ALPHABET) - 1;
        $out = '';

        for ($i = 0; $i < $length; $i++) {
            $out .= self::ALPHABET[random_int(0, $max)];
        }

        return $out;
    }

    /**
     * Normalise what a seller typed: trim, uppercase, and accept the code with or without the dash.
     */
    public static function normalise(string $input): string
    {
        $clean = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $input) ?? '');
        $prefix = config('shopatok.transaction_code_prefix');

        if (str_starts_with($clean, $prefix)) {
            return $prefix.'-'.substr($clean, strlen($prefix));
        }

        return $clean;
    }
}
