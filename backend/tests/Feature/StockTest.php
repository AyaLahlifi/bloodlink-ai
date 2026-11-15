<?php

use App\Enums\BloodGroup;
use App\Models\Center;
use App\Models\Stock;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

test('le niveau du stock suit le seuil : suffisant, faible, critique', function (int $quantity, string $level) {
    $stock = Stock::factory()->make(['quantity' => $quantity, 'threshold' => 10]);

    expect($stock->level())->toBe($level);
})->with([
    'au-dessus du seuil' => [24, 'suffisant'],
    'pile au seuil' => [10, 'suffisant'],
    'juste sous le seuil' => [9, 'faible'],
    'bien sous le seuil' => [6, 'critique'],
    'vide' => [0, 'critique'],
]);

test('un responsable voit uniquement les stocks de son centre', function () {
    $center = Center::factory()->create();
    Stock::factory()->for($center)->create(['blood_group' => BloodGroup::ANegative, 'quantity' => 9]);
    Stock::factory()->for($center)->create(['blood_group' => BloodGroup::OPositive, 'quantity' => 24]);
    Stock::factory()->create(); // stock d'un autre centre

    Sanctum::actingAs(User::factory()->manager($center)->create());

    $this->getJson('/api/stocks')
        ->assertOk()
        ->assertJsonCount(2)
        ->assertJsonPath('0.blood_group', 'O+')
        ->assertJsonPath('0.level', 'suffisant')
        ->assertJsonPath('1.blood_group', 'A-')
        ->assertJsonPath('1.level', 'faible')
        ->assertJsonStructure([['id', 'blood_group', 'quantity', 'threshold', 'level', 'updated_at']]);
});

test('un responsable met à jour un stock de son centre', function () {
    $center = Center::factory()->create();
    $stock = Stock::factory()->for($center)->create(['quantity' => 20, 'threshold' => 10]);
    Sanctum::actingAs(User::factory()->manager($center)->create());

    $this->putJson("/api/stocks/{$stock->id}", ['quantity' => 4])
        ->assertOk()
        ->assertJsonPath('quantity', 4)
        ->assertJsonPath('threshold', 10)
        ->assertJsonPath('level', 'critique');

    $this->putJson("/api/stocks/{$stock->id}", ['quantity' => 4, 'threshold' => 4])
        ->assertOk()
        ->assertJsonPath('level', 'suffisant');
});

test("un responsable ne peut pas modifier le stock d'un autre centre", function () {
    $stock = Stock::factory()->create(['quantity' => 20]);
    Sanctum::actingAs(User::factory()->manager()->create());

    $this->putJson("/api/stocks/{$stock->id}", ['quantity' => 0])->assertForbidden();

    expect($stock->fresh()->quantity)->toBe(20);
});

test('une quantité négative est refusée', function () {
    $center = Center::factory()->create();
    $stock = Stock::factory()->for($center)->create();
    Sanctum::actingAs(User::factory()->manager($center)->create());

    $this->putJson("/api/stocks/{$stock->id}", ['quantity' => -1])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('quantity');
});

test('les stocks sont réservés aux responsables', function () {
    $this->getJson('/api/stocks')->assertUnauthorized();

    Sanctum::actingAs(User::factory()->create());
    $this->getJson('/api/stocks')->assertForbidden();

    Sanctum::actingAs(User::factory()->medicalStaff()->create());
    $this->getJson('/api/stocks')->assertForbidden();
});
