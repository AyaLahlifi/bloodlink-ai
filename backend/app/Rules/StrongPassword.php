<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Mot de passe fort : 8 à 64 caractères, avec une minuscule, une majuscule, un chiffre et un symbole.
 * Le message liste ce qui manque, pour que l'utilisateur sache quoi corriger.
 * (Le stockage, lui, est toujours haché avec bcrypt : cast « hashed » du modèle User.)
 */
class StrongPassword implements ValidationRule
{
    public const MIN = 8;

    public const MAX = 64;

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value)) {
            $fail('Le mot de passe est invalide.');

            return;
        }

        if (mb_strlen($value) > self::MAX) {
            $fail('Le mot de passe doit faire au plus '.self::MAX.' caractères.');

            return;
        }

        $missing = array_keys(array_filter([
            'au moins '.self::MIN.' caractères' => mb_strlen($value) < self::MIN,
            'une lettre minuscule' => ! preg_match('/\p{Ll}/u', $value),
            'une lettre majuscule' => ! preg_match('/\p{Lu}/u', $value),
            'un chiffre' => ! preg_match('/\d/', $value),
            'un symbole (par ex. ! @ # ? %)' => ! preg_match('/[^\p{L}\d\s]/u', $value),
        ]));

        if ($missing !== []) {
            $fail('Le mot de passe doit contenir '.implode(', ', $missing).'.');
        }
    }
}