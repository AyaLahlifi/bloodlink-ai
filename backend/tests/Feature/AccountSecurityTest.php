<?php

use App\Models\DonorProfile;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;

// registrationData() vient de AuthTest.php (Pest charge tous les fichiers de tests)

// --- Mot de passe ---

test('le mot de passe est enregistré haché, jamais en clair', function () {
    $this->postJson('/api/register', registrationData())->assertCreated();

    $stored = User::sole()->getRawOriginal('password');

    expect($stored)->not->toBe('Sang#Don2026')
        ->and($stored)->toStartWith('$2y$')               // bcrypt
        ->and(Hash::check('Sang#Don2026', $stored))->toBeTrue();
});

test('un mot de passe faible est refusé avec ce qui manque', function (string $password, string $message) {
    $this->postJson('/api/register', registrationData(['password' => $password, 'password_confirmation' => $password]))
        ->assertUnprocessable()
        ->assertJsonPath('errors.password.0', $message);

    expect(User::count())->toBe(0);
})->with([
    'trop court' => ['Ab1!', 'Le mot de passe doit contenir au moins 8 caractères.'],
    'sans majuscule' => ['sang#don2026', 'Le mot de passe doit contenir une lettre majuscule.'],
    'sans minuscule' => ['SANG#DON2026', 'Le mot de passe doit contenir une lettre minuscule.'],
    'sans chiffre' => ['Sang#Donneur', 'Le mot de passe doit contenir un chiffre.'],
    'sans symbole' => ['SangDon2026', 'Le mot de passe doit contenir un symbole (par ex. ! @ # ? %).'],
    'plusieurs manques' => ['password', 'Le mot de passe doit contenir une lettre majuscule, un chiffre, un symbole (par ex. ! @ # ? %).'],
    'trop long' => [str_repeat('Aa1!', 17), 'Le mot de passe doit faire au plus 64 caractères.'],
]);

test('la confirmation du mot de passe doit être identique', function () {
    $this->postJson('/api/register', registrationData(['password_confirmation' => 'Autre#Mot2026']))
        ->assertJsonPath('errors.password.0', 'Les deux mots de passe ne correspondent pas.');
});

// --- E-mail ---

test('l\'e-mail est enregistré en minuscules et la connexion ignore les majuscules', function () {
    $this->postJson('/api/register', registrationData(['email' => '  Amine.Test@Example.COM ']))
        ->assertCreated()
        ->assertJsonPath('user.email', 'amine.test@example.com');

    $this->postJson('/api/login', ['email' => 'AMINE.TEST@example.com', 'password' => 'Sang#Don2026'])->assertOk();
});

test('un e-mail mal formé est refusé', function (string $email) {
    $this->postJson('/api/register', registrationData(['email' => $email]))
        ->assertJsonPath('errors.email.0', 'Adresse e-mail invalide (ex. prenom.nom@gmail.com).');
})->with(['amine', 'amine@', 'amine@gmail', 'amine @gmail.com', 'amine@gmail.c']);

test('un e-mail déjà utilisé est refusé, même avec d\'autres majuscules', function () {
    User::factory()->create(['email' => 'pris@example.com']);

    $this->postJson('/api/register', registrationData(['email' => 'Pris@Example.com']))
        ->assertJsonPath('errors.email.0', 'Un compte existe déjà avec cette adresse e-mail.');
});

// --- Téléphone ---

test('le téléphone marocain est accepté sous plusieurs formes et enregistré en 06XXXXXXXX', function (string $phone, string $stored) {
    $this->postJson('/api/register', registrationData(['phone' => $phone]))
        ->assertCreated()
        ->assertJsonPath('user.phone', $stored);
})->with([
    'simple' => ['0612345678', '0612345678'],
    'avec espaces' => ['06 12 34 56 78', '0612345678'],
    'avec +212' => ['+212 7 12-34-56-78', '0712345678'],
    'avec 00212' => ['00212512345678', '0512345678'],
]);

test('un téléphone qui n\'est pas marocain est refusé', function (string $phone) {
    $this->postJson('/api/register', registrationData(['phone' => $phone]))
        ->assertJsonPath('errors.phone.0', 'Le numéro doit être un numéro marocain : 06, 07 ou 05 suivi de 8 chiffres (ex. 0612345678 ou +212612345678).');
})->with(['061234567', '06123456789', '0812345678', '+33612345678', 'abcdefghij']);

// --- Ville et nom ---

test('la liste des villes est publique', function () {
    $this->getJson('/api/cities')
        ->assertOk()
        ->assertJsonCount(count(config('bloodlink.cities')))
        ->assertJsonFragment(['Casablanca'])
        ->assertJsonFragment(['Fès']);
});

test('une ville hors de la liste est refusée', function () {
    $this->postJson('/api/register', registrationData(['city' => 'Paris']))
        ->assertJsonPath('errors.city.0', 'Choisissez une ville de la liste.');
});

test('le nom n\'accepte que des lettres, espaces, apostrophes et tirets', function () {
    $this->postJson('/api/register', registrationData(['name' => "  Nora   Aït-El'Fassi "]))
        ->assertCreated()
        ->assertJsonPath('user.name', "Nora Aït-El'Fassi");

    $this->postJson('/api/register', registrationData(['email' => 'autre@example.com', 'name' => '<script>alert(1)</script>']))
        ->assertJsonValidationErrors('name');
});

// --- Profil (PUT /me) : mêmes règles ---

test('le profil applique les mêmes règles de téléphone, ville et nom', function () {
    $user = DonorProfile::factory()->create()->user;
    Sanctum::actingAs($user);

    $this->putJson('/api/me', ['phone' => '+212 6 98 76 54 32', 'city' => 'Tanger'])
        ->assertOk()
        ->assertJsonPath('phone', '0698765432')
        ->assertJsonPath('city', 'Tanger');

    $this->putJson('/api/me', ['phone' => '12345', 'city' => 'Lyon', 'name' => 'X'])
        ->assertJsonValidationErrors(['phone', 'city', 'name']);
});

test('les comptes de démo gardent leur mot de passe « password »', function () {
    // Les règles s'appliquent aux NOUVEAUX mots de passe : la connexion ne les vérifie pas
    $user = User::factory()->create();

    $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])->assertOk();
});