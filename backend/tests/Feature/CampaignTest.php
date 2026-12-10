<?php

use App\Models\Campaign;
use App\Models\Center;

beforeEach(function () {
    $this->casablanca = Center::factory()->create(['name' => 'Centre de Casablanca', 'city' => 'Casablanca']);
    $this->rabat = Center::factory()->create(['name' => 'Centre de Rabat', 'city' => 'Rabat']);

    $this->campaign = fn (Center $center, int $startsIn, int $endsIn, string $title = 'Collecte') => Campaign::create([
        'center_id' => $center->id,
        'title' => $title,
        'location' => "Campus, {$center->city}",
        'starts_on' => today()->addDays($startsIn)->toDateString(),
        'ends_on' => today()->addDays($endsIn)->toDateString(),
    ]);
});

test('la liste est publique et au format attendu par la page /campagnes', function () {
    $campaign = ($this->campaign)($this->casablanca, 5, 6, 'Collecte solidaire à l\'université');

    $this->getJson('/api/campaigns')
        ->assertOk()
        ->assertExactJson([[
            'id' => $campaign->id,
            'title' => 'Collecte solidaire à l\'université',
            'location' => 'Campus, Casablanca',
            'starts_on' => today()->addDays(5)->toDateString(),
            'ends_on' => today()->addDays(6)->toDateString(),
            'center' => ['id' => $this->casablanca->id, 'name' => 'Centre de Casablanca', 'city' => 'Casablanca'],
        ]]);
});

test('seules les campagnes en cours ou à venir sont listées, de la plus proche à la plus lointaine', function () {
    ($this->campaign)($this->casablanca, -10, -3, 'Terminée');
    ($this->campaign)($this->casablanca, 7, 8, 'Plus tard');
    ($this->campaign)($this->rabat, -1, 2, 'En cours');
    ($this->campaign)($this->rabat, -2, 0, 'Dernier jour');

    $this->getJson('/api/campaigns')
        ->assertOk()
        ->assertJsonCount(3)
        ->assertJsonPath('0.title', 'Dernier jour')
        ->assertJsonPath('1.title', 'En cours')
        ->assertJsonPath('2.title', 'Plus tard');
});

test('on peut filtrer par ville du centre', function () {
    ($this->campaign)($this->casablanca, 1, 2, 'Casa');
    ($this->campaign)($this->rabat, 1, 2, 'Rabat');

    $this->getJson('/api/campaigns?city=Rabat')
        ->assertJsonCount(1)
        ->assertJsonPath('0.title', 'Rabat');
});

test('sans campagne, la réponse est un tableau vide', function () {
    $this->getJson('/api/campaigns')->assertOk()->assertExactJson([]);
});