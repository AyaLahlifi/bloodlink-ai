<?php

use App\Models\User;
use App\Notifications\ResetPasswordLink;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Laravel\Sanctum\Sanctum;

const NEW_PASSWORD = 'Nouveau#2026';

beforeEach(fn () => Notification::fake());

// --- Mot de passe oublié : demande du lien ---

test('un compte existant reçoit un e-mail avec un lien vers la page React', function () {
    $user = User::factory()->create(['email' => 'sofia.test@example.com']);

    $this->postJson('/api/forgot-password', ['email' => ' Sofia.Test@Example.com '])
        ->assertOk()
        ->assertJsonPath('message', fn ($message) => str_starts_with($message, 'Si un compte existe'));

    Notification::assertSentOnDemand(ResetPasswordLink::class, function (ResetPasswordLink $notification, array $channels, AnonymousNotifiable $notifiable) use ($user) {
        return $notifiable->routes['mail'] === 'sofia.test@example.com'
            && $notification->user->is($user)
            && str_starts_with($notification->url(), 'http://localhost:5173/reinitialiser-mot-de-passe?token=')
            && str_contains($notification->url(), 'email=sofia.test%40example.com');
    });
});

test('un e-mail inconnu reçoit exactement la même réponse, sans envoi', function () {
    User::factory()->create(['email' => 'sofia.test@example.com']);
    $known = $this->postJson('/api/forgot-password', ['email' => 'sofia.test@example.com'])->json();

    $unknown = $this->postJson('/api/forgot-password', ['email' => 'personne@example.com'])->assertOk()->json();

    expect($unknown)->toBe($known); // impossible de savoir quels e-mails sont inscrits
    Notification::assertSentOnDemandTimes(ResetPasswordLink::class, 1);
});

test('l\'e-mail est en français et contient le lien', function () {
    $user = User::factory()->create(['name' => 'Sofia Alaoui']);
    $mail = (new ResetPasswordLink($user, 'jeton-test'))->toMail($user);
    $html = (string) $mail->render();

    expect($mail->subject)->toBe('Réinitialisation de votre mot de passe BloodLink AI')
        ->and($html)->toContain('Bonjour Sofia Alaoui')
        ->toContain('Choisir un nouveau mot de passe')
        ->toContain('valable 60 minutes')
        ->toContain('reinitialiser-mot-de-passe?token=jeton-test');
});

test('les demandes de lien sont limitées à 5 par minute', function () {
    foreach (range(1, 5) as $i) {
        $this->postJson('/api/forgot-password', ['email' => "personne{$i}@example.com"])->assertOk();
    }

    $this->postJson('/api/forgot-password', ['email' => 'personne6@example.com'])->assertTooManyRequests();
});

// --- Mot de passe oublié : nouveau mot de passe ---

test('avec le lien reçu, on choisit un nouveau mot de passe et toutes les sessions sont fermées', function () {
    $user = User::factory()->create(['email' => 'amine.test@example.com']);
    $oldToken = $user->createToken('api')->plainTextToken;
    $token = Password::createToken($user);

    $this->postJson('/api/reset-password', [
        'token' => $token,
        'email' => 'amine.test@example.com',
        'password' => NEW_PASSWORD,
        'password_confirmation' => NEW_PASSWORD,
    ])->assertOk()->assertJsonPath('message', 'Votre mot de passe a été modifié. Vous pouvez maintenant vous connecter.');

    expect($user->tokens()->count())->toBe(0);
    app('auth')->forgetGuards();
    $this->withToken($oldToken)->getJson('/api/me')->assertUnauthorized();

    // Le nouveau mot de passe marche, l'ancien non
    $this->postJson('/api/login', ['email' => 'amine.test@example.com', 'password' => 'password'])->assertUnprocessable();
    $this->postJson('/api/login', ['email' => 'amine.test@example.com', 'password' => NEW_PASSWORD])->assertOk();
});

test('le lien ne sert qu\'une fois', function () {
    $user = User::factory()->create();
    $body = ['token' => Password::createToken($user), 'email' => $user->email, 'password' => NEW_PASSWORD, 'password_confirmation' => NEW_PASSWORD];

    $this->postJson('/api/reset-password', $body)->assertOk();
    $this->postJson('/api/reset-password', $body)
        ->assertUnprocessable()
        ->assertJsonPath('errors.token.0', 'Ce lien de réinitialisation est invalide ou a expiré. Demandez-en un nouveau.');
});

test('un lien faux ou expiré (plus de 60 min) est refusé', function () {
    $user = User::factory()->create();
    $body = ['email' => $user->email, 'password' => NEW_PASSWORD, 'password_confirmation' => NEW_PASSWORD];

    $this->postJson('/api/reset-password', $body + ['token' => 'faux-jeton'])->assertJsonValidationErrors('token');

    $token = Password::createToken($user);
    $this->travel(61)->minutes();
    $this->postJson('/api/reset-password', $body + ['token' => $token])->assertJsonValidationErrors('token');

    expect(Hash::check('password', $user->refresh()->password))->toBeTrue(); // rien n'a changé
});

test('le nouveau mot de passe suit les mêmes règles qu\'à l\'inscription', function () {
    $user = User::factory()->create();
    $token = Password::createToken($user);

    $this->postJson('/api/reset-password', ['token' => $token, 'email' => $user->email, 'password' => 'faible', 'password_confirmation' => 'faible'])
        ->assertJsonValidationErrors('password');
    $this->postJson('/api/reset-password', ['token' => $token, 'email' => $user->email, 'password' => NEW_PASSWORD, 'password_confirmation' => 'Autre#2026'])
        ->assertJsonValidationErrors(['password' => 'Les deux mots de passe ne correspondent pas.']);
});

// --- Changer son mot de passe (paramètres du compte) ---

test('un utilisateur connecté change son mot de passe ; ses autres appareils sont déconnectés', function () {
    $user = User::factory()->manager()->create(['email' => 'sofia.test@example.com']);
    $otherDevice = $user->createToken('telephone')->plainTextToken;
    $thisDevice = $this->postJson('/api/login', ['email' => 'sofia.test@example.com', 'password' => 'password'])->json('token');

    app('auth')->forgetGuards();
    $this->withToken($thisDevice)->putJson('/api/me/password', [
        'current_password' => 'password',
        'password' => NEW_PASSWORD,
        'password_confirmation' => NEW_PASSWORD,
    ])->assertOk()->assertJsonPath('message', 'Votre mot de passe a été modifié. Vos autres sessions ont été déconnectées.');

    expect(Hash::check(NEW_PASSWORD, $user->refresh()->password))->toBeTrue()
        ->and($user->tokens()->count())->toBe(1);

    app('auth')->forgetGuards();
    $this->withToken($thisDevice)->getJson('/api/me')->assertOk();           // cette session reste ouverte
    app('auth')->forgetGuards();
    $this->withToken($otherDevice)->getJson('/api/me')->assertUnauthorized(); // l'autre appareil est déconnecté
});

test('le mot de passe actuel doit être correct, et le nouveau différent', function () {
    Sanctum::actingAs($user = User::factory()->create());

    $this->putJson('/api/me/password', ['current_password' => 'mauvais', 'password' => NEW_PASSWORD, 'password_confirmation' => NEW_PASSWORD])
        ->assertJsonValidationErrors(['current_password' => 'Le mot de passe actuel est incorrect.']);

    $this->putJson('/api/me/password', ['current_password' => 'password', 'password' => 'password', 'password_confirmation' => 'password'])
        ->assertJsonValidationErrors('password');

    $this->putJson('/api/me/password', ['current_password' => 'password', 'password' => 'faible', 'password_confirmation' => 'faible'])
        ->assertJsonValidationErrors('password');

    expect(Hash::check('password', $user->refresh()->password))->toBeTrue();
});

test('changer de mot de passe demande d\'être connecté', function () {
    $this->putJson('/api/me/password', ['current_password' => 'password', 'password' => NEW_PASSWORD, 'password_confirmation' => NEW_PASSWORD])
        ->assertUnauthorized();
});

test('les essais de mot de passe actuel sont limités à 5 par minute', function () {
    Sanctum::actingAs(User::factory()->create());

    foreach (range(1, 5) as $i) {
        $this->putJson('/api/me/password', ['current_password' => "essai{$i}", 'password' => NEW_PASSWORD, 'password_confirmation' => NEW_PASSWORD])
            ->assertUnprocessable();
    }

    $this->putJson('/api/me/password', ['current_password' => 'essai6', 'password' => NEW_PASSWORD, 'password_confirmation' => NEW_PASSWORD])
        ->assertTooManyRequests();
});
