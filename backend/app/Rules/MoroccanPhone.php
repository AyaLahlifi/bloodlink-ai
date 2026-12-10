<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Numéro marocain : 05, 06 ou 07 suivi de 8 chiffres (ex. 0612345678).
 * Accepté aussi avec +212 / 00212 et avec des espaces, points ou tirets : normalize() le remet au format 06XXXXXXXX.
 */
class MoroccanPhone implements ValidationRule
{
    public const PATTERN = '/^0[5-7]\d{8}$/';

    /**
     * « +212 6 12-34-56-78 » → « 0612345678 ». Ce qui n'est pas une chaîne est renvoyé tel quel.
     */
    public static function normalize(mixed $phone): mixed
    {
        if (! is_string($phone)) {
            return $phone;
        }

        $digits = preg_replace('/[\s.\-()]/', '', $phone);

        return preg_replace('/^(?:\+|00)212/', '0', $digits);
    }

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value) || ! preg_match(self::PATTERN, $value)) {
            $fail('Le numéro doit être un numéro marocain : 06, 07 ou 05 suivi de 8 chiffres (ex. 0612345678 ou +212612345678).');
        }
    }
}