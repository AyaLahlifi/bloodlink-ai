<?php

namespace App\Http\Controllers\Api;

use App\Enums\BloodGroup;
use App\Enums\Role;
use App\Enums\Sex;
use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Modification de son propre profil (US1).
 */
class ProfileController extends Controller
{
    /**
     * Tous les champs sont optionnels : React n'envoie que ce qui change.
     * Le rôle, le centre et l'e-mail ne se modifient pas ici.
     */
    public function update(Request $request): UserResource
    {
        $user = $request->user();

        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'phone' => ['sometimes', 'string', 'max:20'],
            'city' => ['sometimes', 'string', 'max:100'],
            'blood_group' => ['sometimes', Rule::enum(BloodGroup::class)],
            'sex' => ['sometimes', Rule::enum(Sex::class)],
            'birth_date' => ['sometimes', 'date', 'before:today'],
            'availability' => ['sometimes', 'nullable', 'string', 'max:255'],
            'alerts_enabled' => ['sometimes', 'boolean'],
        ]);

        $user->update($data);

        // Les champs médicaux et les préférences d'alertes ne concernent que les donneurs.
        if ($user->role === Role::Donor) {
            $user->donorProfile?->update($data);
        }

        return new UserResource($user->load(['donorProfile', 'center']));
    }
}
