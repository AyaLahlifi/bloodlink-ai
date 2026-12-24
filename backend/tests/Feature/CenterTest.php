<?php

use App\Enums\BloodGroup;
use App\Models\Center;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

test('la liste des centres exige un jeton', function () {
    $this->getJson('/api/centers')->assertUnauthorized();
});

test('la liste des centres est triée par ville puis par nom', function () {
    $rabat = Center::factory()->create(['name' => 'Centre de Rabat', 'city' => 'Rabat']);
    $casablanca = Center::factory()->create(['name' => 'Centre de Casablanca', 'city' => 'Casablanca']);

    Sanctum::actingAs(User::factory()->admin()->create());

    $this->getJson('/api/centers')
        ->assertOk()
        ->assertExactJson([
            ['id' => $casablanca->id, 'name' => 'Centre de Casablanca', 'city' => 'Casablanca'],
            ['id' => $rabat->id, 'name' => 'Centre de Rabat', 'city' => 'Rabat'],
        ]);
});

// --- T8 : POST /centers (admin) ---

test('l\'admin ajoute un centre avec ses 8 stocks vides', function () {
    Sanctum::actingAs(User::factory()->admin()->create());

    $response = $this->postJson('/api/centers', [
        'name' => '  Centre régional   de Fès ',
        'city' => 'Fès',
        'address' => 'Avenue Hassan II',
    ]);

    $response->assertCreated()
        ->assertJsonPath('name', 'Centre régional de Fès')   // espaces en trop retirés
        ->assertJsonPath('city', 'Fès')
        ->assertJsonPath('address', 'Avenue Hassan II')
        ->assertJsonPath('stocks_count', 8);

    $center = Center::findOrFail($response->json('id'));
    expect($center->stocks)->toHaveCount(8)
        ->and($center->stocks->pluck('blood_group.value')->sort()->values()->all())
        ->toBe(collect(BloodGroup::cases())->pluck('value')->sort()->values()->all())
        ->and($center->stocks->every(fn ($stock) => $stock->quantity === 0 && $stock->threshold === 10))->toBeTrue();
});

test('l\'adresse est facultative et le centre apparaît dans GET /centers', function () {
    Sanctum::actingAs(User::factory()->admin()->create());

    $id = $this->postJson('/api/centers', ['name' => 'Centre de Tanger', 'city' => 'Tanger'])
        ->assertCreated()
        ->assertJsonPath('address', null)
        ->json('id');

    $this->getJson('/api/centers')->assertJsonFragment(['id' => $id, 'name' => 'Centre de Tanger', 'city' => 'Tanger']);
});

test('le responsable d\'un nouveau centre voit ses 8 stocks', function () {
    Sanctum::actingAs(User::factory()->admin()->create());
    $id = $this->postJson('/api/centers', ['name' => 'Centre de Meknès', 'city' => 'Meknès'])->json('id');

    Sanctum::actingAs(User::factory()->manager(Center::find($id))->create());

    $this->getJson('/api/stocks')->assertOk()->assertJsonCount(8);
});

test('nom, ville et doublons sont vérifiés', function () {
    Sanctum::actingAs(User::factory()->admin()->create());
    Center::factory()->create(['name' => 'Centre de Rabat', 'city' => 'Rabat']);

    $this->postJson('/api/centers', [])
        ->assertJsonValidationErrors(['name' => 'obligatoire', 'city' => 'obligatoire']);

    $this->postJson('/api/centers', ['name' => 'Centre de Paris', 'city' => 'Paris'])
        ->assertJsonValidationErrors(['city' => 'Choisissez une ville de la liste.']);

    $this->postJson('/api/centers', ['name' => 'Centre de Rabat', 'city' => 'Rabat'])
        ->assertJsonValidationErrors(['name' => 'Un centre porte déjà ce nom dans cette ville.']);

    // Même nom dans une autre ville : accepté
    $this->postJson('/api/centers', ['name' => 'Centre de Rabat', 'city' => 'Salé'])->assertCreated();

    expect(Center::count())->toBe(2);
});

test('seul l\'admin peut ajouter un centre', function () {
    $this->postJson('/api/centers', ['name' => 'Centre X', 'city' => 'Rabat'])->assertUnauthorized();

    Sanctum::actingAs(User::factory()->manager(Center::factory()->create())->create());
    $this->postJson('/api/centers', ['name' => 'Centre X', 'city' => 'Rabat'])->assertForbidden();

    Sanctum::actingAs(User::factory()->create()); // donneur
    $this->postJson('/api/centers', ['name' => 'Centre X', 'city' => 'Rabat'])->assertForbidden();
});
