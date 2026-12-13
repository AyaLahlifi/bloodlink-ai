<?php

namespace App\Http\Controllers\Api;

use App\Enums\BloodGroup;
use App\Support\AccountRules;
use App\Enums\Role;
use App\Enums\Sex;
use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Inscription, connexion, déconnexion (US1).
 */
class AuthController extends Controller
{
    /**
     * Inscription : crée toujours un DONNEUR et son profil de donneur.
     * Les autres rôles sont attribués ensuite par un admin.
     */
    public function register(Request $request): JsonResponse
    {
        // E-mail en minuscules, téléphone au format 06XXXXXXXX, espaces du nom nettoyés
        AccountRules::normalize($request);

        $data = $request->validate([
            'name' => ['required', ...AccountRules::name()],
            'email' => ['required', ...AccountRules::email(), 'unique:users,email'],
            'password' => ['required', ...AccountRules::password()],
            'phone' => ['required', ...AccountRules::phone()],
            'city' => ['required', ...AccountRules::city()],
            'blood_group' => ['required', Rule::enum(BloodGroup::class)],
            'sex' => ['required', Rule::enum(Sex::class)],
            'birth_date' => ['required', 'date', 'before:today'],
        ], AccountRules::messages());

        // Transaction : si la création du profil échoue, le compte n'est pas créé non plus.
        $user = DB::transaction(function () use ($data) {
            $user = new User($data);
            $user->role = Role::Donor;
            $user->save();

            $user->donorProfile()->create($data);

            return $user;
        });

        return $this->tokenResponse($user, 201);
    }

    /**
     * Connexion : vérifie l'e-mail et le mot de passe, puis renvoie un jeton.
     */
    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

                // Les e-mails sont enregistrés en minuscules : « Sofia@BloodLink.test » marche aussi
        $user = User::where('email', mb_strtolower(trim($data['email'])))->first();

        if (! $user || ! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['E-mail ou mot de passe incorrect.'],
            ]);
        }

        return $this->tokenResponse($user);
    }

    /**
     * Utilisateur connecté, avec son profil de donneur et son centre.
     */
    public function me(Request $request): UserResource
    {
        return new UserResource($request->user()->load(['donorProfile', 'center']));
    }

    /**
     * Déconnexion : supprime le jeton utilisé pour cette requête.
     */
    public function logout(Request $request): Response
    {
        $request->user()->currentAccessToken()->delete();

        return response()->noContent();
    }

    /**
     * Réponse commune à l'inscription et à la connexion : { token, user }.
     */
    private function tokenResponse(User $user, int $status = 200): JsonResponse
    {
        // Durée selon le rôle : 7 jours pour un donneur, 8 h pour le personnel et l'admin
        $hours = config('bloodlink.token_lifetime_hours')[$user->role->value];
        $token = $user->createToken('api', ['*'], now()->addHours($hours));

        return response()->json([
            'token' => $token->plainTextToken,
            'expires_at' => $token->accessToken->expires_at,
            'user' => new UserResource($user->load(['donorProfile', 'center'])),
        ], $status);
    }
}
