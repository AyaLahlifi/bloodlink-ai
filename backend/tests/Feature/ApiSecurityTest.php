<?php

use App\Models\User;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;

// --- Jetons de connexion : 7 jours ---

test('un jeton de connexion marche pendant 7 jours, puis il faut se reconnecter', function () {
    $user = User::factory()->create();
    $token = $user->createToken('api')->plainTextToken;
    $asUser = fn () => $this->withToken($token)->getJson('/api/me');

    $asUser()->assertOk();

    $this->travel(6)->days();
    app('auth')->forgetGuards(); // nouvelle requête : rien ne reste en mémoire
    $asUser()->assertOk();

    $this->travel(2)->days(); // 8 jours après la connexion
    app('auth')->forgetGuards();
    $asUser()->assertUnauthorized();
});

test('la commande planifiée supprime les jetons expirés', function () {
    $user = User::factory()->create();
    $user->createToken('ancien');
    $this->travel(9)->days();
    $user->createToken('récent');

    Artisan::call('sanctum:prune-expired', ['--hours' => 24]);

    expect(DB::table('personal_access_tokens')->pluck('name')->all())->toBe(['récent']);
});

// --- Trop d'essais : 429 avec un message en français ---

test('l\'inscription est limitée à 5 essais par minute', function () {
    foreach (range(1, 5) as $attempt) {
        $this->postJson('/api/register', [])->assertUnprocessable(); // formulaire vide : 422, mais l'essai compte
    }

    $this->postJson('/api/register', registrationData())
        ->assertStatus(429)
        ->assertJsonPath('message', 'Trop de tentatives. Réessayez dans une minute.')
        ->assertHeader('Retry-After');

    expect(User::count())->toBe(0);

    // Une minute plus tard, c'est de nouveau possible
    $this->travel(61)->seconds();
    $this->postJson('/api/register', registrationData())->assertCreated();
});

test('la connexion répond aussi en français après 10 essais', function () {
    foreach (range(1, 10) as $attempt) {
        $this->postJson('/api/login', ['email' => 'personne@example.com', 'password' => 'faux']);
    }

    $this->postJson('/api/login', ['email' => 'personne@example.com', 'password' => 'faux'])
        ->assertStatus(429)
        ->assertJsonPath('message', 'Trop de tentatives. Réessayez dans une minute.');
});

// --- En-têtes de sécurité ---

test('toutes les réponses ont les en-têtes de sécurité', function (string $method, string $uri) {
    $this->json($method, $uri)
        ->assertHeader('X-Content-Type-Options', 'nosniff')
        ->assertHeader('X-Frame-Options', 'DENY')
        ->assertHeader('Referrer-Policy', 'no-referrer');
})->with([
    'route publique' => ['GET', '/api/needs'],
    'non connecté (401)' => ['GET', '/api/me'],
    'erreur de validation (422)' => ['POST', '/api/login'],
]);
