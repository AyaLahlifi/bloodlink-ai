<?php

namespace App\Http\Controllers\Api;

use App\Enums\BloodGroup;
use App\Http\Controllers\Controller;
use App\Models\Center;
use App\Support\AccountRules;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/**
 * Centres de transfusion : liste pour les listes déroulantes
 * (ex. l'admin rattache un responsable à un centre, US9) et ajout d'un centre par l'admin (T8).
 */
class CenterController extends Controller
{
    /** Seuil d'alerte par défaut des stocks d'un nouveau centre (en poches). */
    public const DEFAULT_THRESHOLD = 10;

    public function index(): JsonResponse
    {
        $centers = Center::orderBy('city')
            ->orderBy('name')
            ->get(['id', 'name', 'city']);

        return response()->json($centers);
    }

    /**
     * T8 : l'admin ajoute un centre. On crée aussi ses 8 lignes de stock (une par groupe,
     * 0 poche, seuil 10) dans la même transaction : la page Stocks du futur responsable
     * est complète dès le premier jour, ou rien n'est créé en cas d'erreur.
     */
    public function store(Request $request): JsonResponse
    {
        $request->merge(array_map(
            fn ($value) => is_string($value) ? preg_replace('/\s+/u', ' ', trim($value)) : $value,
            $request->only(['name', 'address']),
        ));

        $data = $request->validate([
            'name' => [
                'required', 'string', 'min:3', 'max:255',
                // Deux centres de même nom dans la même ville prêteraient à confusion
                Rule::unique('centers')->where('city', $request->input('city')),
            ],
            'city' => ['required', ...AccountRules::city()],
            'address' => ['sometimes', 'nullable', 'string', 'max:255'],
        ], [
            'name.required' => 'Le nom du centre est obligatoire.',
            'name.min' => 'Le nom du centre doit contenir au moins 3 caractères.',
            'name.unique' => 'Un centre porte déjà ce nom dans cette ville.',
            'city.required' => 'La ville est obligatoire.',
            'city.in' => 'Choisissez une ville de la liste.',
            'address.max' => "L'adresse ne doit pas dépasser 255 caractères.",
        ]);

        $center = DB::transaction(function () use ($data) {
            $center = Center::create($data);

            foreach (BloodGroup::cases() as $group) {
                $center->stocks()->create([
                    'blood_group' => $group,
                    'quantity' => 0,
                    'threshold' => self::DEFAULT_THRESHOLD,
                ]);
            }

            return $center;
        });

        return response()->json([
            'id' => $center->id,
            'name' => $center->name,
            'city' => $center->city,
            'address' => $center->address,
            'stocks_count' => $center->stocks()->count(),
        ], 201);
    }
}
