<?php

namespace App\Support;

use App\Rules\MoroccanPhone;
use App\Rules\StrongPassword;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Règles communes aux comptes : inscription (POST /register) et profil (PUT /me).
 * Une seule source de vérité : le front reprend les mêmes règles pour aider l'utilisateur,
 * mais c'est Laravel qui décide.
 */
class AccountRules
{
    /**
     * À appeler avant validate() : e-mail en minuscules sans espaces, téléphone au format 06XXXXXXXX.
     */
    public static function normalize(Request $request): void
    {
        $clean = [];

        if (is_string($request->input('email'))) {
            $clean['email'] = mb_strtolower(trim($request->input('email')));
        }
        if ($request->has('phone')) {
            $clean['phone'] = MoroccanPhone::normalize($request->input('phone'));
        }
        if (is_string($request->input('name'))) {
            $clean['name'] = preg_replace('/\s+/u', ' ', trim($request->input('name')));
        }

        $request->merge($clean);
    }

    /** Lettres (accents compris), espaces, apostrophes et tirets : « Aït-Ben Haddou », « N'Diaye ». */
    public static function name(): array
    {
        return ['string', 'min:2', 'max:255', "regex:/^[\\pL\\s'’-]+$/u"];
    }

    /** Format e-mail RFC + un domaine avec une extension (ex. gmail.com). */
    public static function email(): array
    {
        return ['string', 'max:255', 'email:rfc,strict', 'regex:/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i'];
    }

    public static function password(): array
    {
        return ['string', 'confirmed', new StrongPassword];
    }

    public static function phone(): array
    {
        return ['string', new MoroccanPhone];
    }

    /** La ville doit être dans la liste config('bloodlink.cities') (GET /cities). */
    public static function city(): array
    {
        return [Rule::in(config('bloodlink.cities'))];
    }

    /**
     * Messages en français pour les règles de Laravel (les nôtres ont déjà leur message).
     *
     * @return array<string, string>
     */
    public static function messages(): array
    {
        return [
            'name.min' => 'Le nom doit contenir au moins 2 lettres.',
            'name.regex' => 'Le nom ne peut contenir que des lettres, des espaces, des apostrophes et des tirets.',
            'email.email' => 'Adresse e-mail invalide (ex. prenom.nom@gmail.com).',
            'email.regex' => 'Adresse e-mail invalide (ex. prenom.nom@gmail.com).',
            'email.unique' => 'Un compte existe déjà avec cette adresse e-mail.',
            'password.confirmed' => 'Les deux mots de passe ne correspondent pas.',
            'city.in' => 'Choisissez une ville de la liste.',
        ];
    }
}