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

// --- Durée du jeton selon le rôle : 7 jours (donneur), 8 h (personnel, responsable, admin) ---

test('la durée du jeton dépend du rôle', function (string $state, int $hours) {
    $this->travelTo(now()->startOfMinute());
    $factory = $state === 'donneur' ? User::factory() : User::factory()->{$state}(); // par défaut : donneur
    $factory->create(['email' => 'compte@example.com']);

    $login = $this->postJson('/api/login', ['email' => 'compte@example.com', 'password' => 'password'])->assertOk();

    expect($login->json('expires_at'))->toStartWith(now()->addHours($hours)->utc()->format('Y-m-d\TH:i'));
})->with([
    'donneur : 7 jours' => ['donneur', 24 * 7],
    'responsable : 8 h' => ['manager', 8],
    'personnel médical : 8 h' => ['medicalStaff', 8],
    'admin : 8 h' => ['admin', 8],
]);

test('le jeton d\'un responsable marche toute la journée, puis expire après 8 h', function () {
    User::factory()->manager()->create(['email' => 'sofia.test@example.com']);
    $token = $this->postJson('/api/login', ['email' => 'sofia.test@example.com', 'password' => 'password'])->json('token');
    $me = function () use ($token) {
        app('auth')->forgetGuards();

        return $this->withToken($token)->getJson('/api/me');
    };

    $this->travel(7)->hours();
    $me()->assertOk();

    $this->travel(2)->hours(); // 9 h après la connexion
    $me()->assertUnauthorized();
});

test('quand l\'admin change le rôle d\'un compte, ses jetons sont supprimés', function () {
    $admin = User::factory()->admin()->create();
    $donor = User::factory()->create(['email' => 'futur.responsable@example.com']);
    $center = App\Models\Center::factory()->create();
    $donorToken = $this->postJson('/api/login', ['email' => 'futur.responsable@example.com', 'password' => 'password'])->json('token');
    $otherDonor = User::factory()->create();
    $otherDonor->createToken('api');

    Laravel\Sanctum\Sanctum::actingAs($admin);
    $this->patchJson("/api/users/{$donor->id}", ['role' => 'responsable', 'center_id' => $center->id])->assertOk();

    expect($donor->tokens()->count())->toBe(0)
        ->and($otherDonor->tokens()->count())->toBe(1); // les autres comptes ne sont pas touchés

    // L'ancien jeton de donneur (7 jours) ne marche plus : il faut se reconnecter
    app('auth')->forgetGuards();
    $this->withToken($donorToken)->getJson('/api/me')->assertUnauthorized();

    // À la reconnexion, le jeton dure 8 h (nouveau rôle)
    app('auth')->forgetGuards();
    $this->postJson('/api/login', ['email' => 'futur.responsable@example.com', 'password' => 'password'])
        ->assertOk()
        ->assertJsonPath('user.role', 'responsable');
    expect($donor->tokens()->sole()->expires_at->diffInHours(now(), true))->toEqualWithDelta(8, 0.1);
});

test('enregistrer le même rôle ne déconnecte pas la personne', function () {
    $admin = User::factory()->admin()->create();
    $center = App\Models\Center::factory()->create();
    $manager = User::factory()->manager($center)->create();
    $manager->createToken('api');

    Laravel\Sanctum\Sanctum::actingAs($admin);
    $this->patchJson("/api/users/{$manager->id}", ['role' => 'responsable', 'center_id' => App\Models\Center::factory()->create()->id])->assertOk();

    expect($manager->tokens()->count())->toBe(1);
});
