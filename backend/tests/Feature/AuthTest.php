<?php

use App\Enums\Role;
use App\Models\DonorProfile;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

/**
 * Données valides pour s'inscrire ; chaque test peut en remplacer une partie.
 *
 * @param  array<string, mixed>  $overrides
 * @return array<string, mixed>
 */
function registrationData(array $overrides = []): array
{
    return [
        'name' => 'Amine Test',
        'email' => 'amine.test@example.com',
        'password' => 'motdepasse123',
        'password_confirmation' => 'motdepasse123',
        'phone' => '0612345678',
        'city' => 'Casablanca',
        'blood_group' => 'O+',
        'sex' => 'M',
        'birth_date' => '1998-04-12',
        ...$overrides,
    ];
}

test("l'inscription crée un donneur, son profil et renvoie un jeton", function () {
    $response = $this->postJson('/api/register', registrationData());

    $response->assertCreated()
        ->assertJsonStructure(['token', 'user' => ['id', 'name', 'email', 'role', 'donor_profile']])
        ->assertJsonPath('user.role', 'donneur')
        ->assertJsonPath('user.donor_profile.blood_group', 'O+')
        ->assertJsonMissingPath('user.password');

    $user = User::where('email', 'amine.test@example.com')->firstOrFail();
    expect($user->role)->toBe(Role::Donor)
        ->and($user->donorProfile)->not->toBeNull();
});

test("on ne peut pas choisir son rôle à l'inscription", function () {
    $this->postJson('/api/register', registrationData(['role' => 'admin', 'center_id' => 1]))
        ->assertCreated()
        ->assertJsonPath('user.role', 'donneur')
        ->assertJsonPath('user.center_id', null);
});

test("l'inscription refuse les données invalides", function () {
    User::factory()->create(['email' => 'pris@example.com']);

    $this->postJson('/api/register', registrationData([
        'email' => 'pris@example.com',
        'password_confirmation' => 'different',
        'blood_group' => 'Z+',
        'birth_date' => now()->addYear()->toDateString(),
    ]))
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['email', 'password', 'blood_group', 'birth_date']);

    expect(User::count())->toBe(1);
});

test('la connexion renvoie un jeton avec le bon mot de passe', function () {
    $user = User::factory()->create();

    $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])
        ->assertOk()
        ->assertJsonStructure(['token', 'user'])
        ->assertJsonPath('user.id', $user->id);
});

test('la connexion refuse un mauvais mot de passe', function () {
    $user = User::factory()->create();

    $this->postJson('/api/login', ['email' => $user->email, 'password' => 'mauvais'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('email')
        ->assertJsonMissingPath('token');
});

test('/me exige un jeton', function () {
    $this->getJson('/api/me')->assertUnauthorized();
});

test('/me renvoie le compte connecté avec son profil de donneur', function () {
    $user = DonorProfile::factory()->create()->user;
    Sanctum::actingAs($user);

    $this->getJson('/api/me')
        ->assertOk()
        ->assertJsonPath('email', $user->email)
        ->assertJsonPath('donor_profile.alerts_enabled', true);
});

test('un donneur modifie son profil mais pas son rôle', function () {
    $user = DonorProfile::factory()->create()->user;
    Sanctum::actingAs($user);

    $this->putJson('/api/me', ['city' => 'Rabat', 'alerts_enabled' => false, 'role' => 'admin'])
        ->assertOk()
        ->assertJsonPath('city', 'Rabat')
        ->assertJsonPath('donor_profile.alerts_enabled', false)
        ->assertJsonPath('role', 'donneur');

    expect($user->fresh()->role)->toBe(Role::Donor);
});

test('la déconnexion supprime le jeton', function () {
    $user = User::factory()->create();
    $token = $user->createToken('api')->plainTextToken;

    $this->withToken($token)->postJson('/api/logout')->assertNoContent();

    expect($user->tokens()->count())->toBe(0);
});
