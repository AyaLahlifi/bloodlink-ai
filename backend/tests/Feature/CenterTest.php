<?php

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