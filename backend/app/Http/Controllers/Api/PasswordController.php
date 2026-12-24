<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\AccountRules;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Validation\ValidationException;
use Laravel\Sanctum\PersonalAccessToken;

/**
 * Mot de passe oublié (depuis la page de connexion) et changement de mot de passe (paramètres du compte).
 * On s'appuie sur le système natif de Laravel : table password_reset_tokens, jeton haché, valable 60 min.
 */
class PasswordController extends Controller
{
    /**
     * POST /forgot-password : envoie un lien de réinitialisation par e-mail.
     * La réponse est toujours la même, que le compte existe ou non : on ne révèle pas quels e-mails sont inscrits.
     */
    public function forgot(Request $request): JsonResponse
    {
        AccountRules::normalize($request);

        $data = $request->validate(
            ['email' => ['required', 'string', 'email', 'max:255']],
            ['email.email' => 'Adresse e-mail invalide (ex. prenom.nom@gmail.com).'],
        );

        // Le statut (envoyé, compte inconnu, demande trop rapprochée) est volontairement ignoré
        Password::sendResetLink($data);

        return response()->json([
            'message' => "Si un compte existe avec cette adresse, vous allez recevoir un e-mail avec un lien pour choisir un nouveau mot de passe. Le lien est valable ".config('auth.passwords.users.expire').' minutes.',
        ]);
    }

    /**
     * POST /reset-password : enregistre le nouveau mot de passe avec le jeton reçu par e-mail.
     */
    public function reset(Request $request): JsonResponse
    {
        AccountRules::normalize($request);

        $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'string', 'email'],
            'password' => ['required', ...AccountRules::password()],
        ], AccountRules::messages());

        $status = Password::reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function (User $user, string $password) {
                $user->forceFill(['password' => $password])->save(); // haché par le cast 'hashed'

                // Toutes les sessions ouvertes sont fermées (si quelqu'un avait volé une session)
                $user->tokens()->delete();
            },
        );

        if ($status !== Password::PASSWORD_RESET) {
            // Même message si l'e-mail est inconnu : on ne révèle rien
            throw ValidationException::withMessages([
                'token' => ['Ce lien de réinitialisation est invalide ou a expiré. Demandez-en un nouveau.'],
            ]);
        }

        return response()->json([
            'message' => 'Votre mot de passe a été modifié. Vous pouvez maintenant vous connecter.',
        ]);
    }

    /**
     * PUT /me/password : l'utilisateur connecté change son mot de passe (paramètres du compte).
     */
    public function update(Request $request): JsonResponse
    {
        $user = $request->user();

        $request->validate([
            'current_password' => ['required', 'string', function (string $attribute, mixed $value, \Closure $fail) use ($user) {
                if (! is_string($value) || ! Hash::check($value, $user->password)) {
                    $fail('Le mot de passe actuel est incorrect.');
                }
            }],
            'password' => ['required', ...AccountRules::password(), 'different:current_password'],
        ], AccountRules::messages() + [
            'password.different' => "Le nouveau mot de passe doit être différent de l'ancien.",
        ]);

        $user->forceFill(['password' => $request->input('password')])->save();

        // Les autres appareils sont déconnectés ; la session actuelle reste ouverte
        $current = $user->currentAccessToken();
        $user->tokens()
            ->when($current instanceof PersonalAccessToken, fn ($query) => $query->whereKeyNot($current->getKey()))
            ->delete();

        return response()->json([
            'message' => 'Votre mot de passe a été modifié. Vos autres sessions ont été déconnectées.',
        ]);
    }
}
