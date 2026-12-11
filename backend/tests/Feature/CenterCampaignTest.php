<?php

use App\Models\Campaign;
use App\Models\Center;
use App\Models\Slot;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    $this->casablanca = Center::factory()->create(['city' => 'Casablanca']);
    $this->rabat = Center::factory()->create(['city' => 'Rabat']);
    $this->manager = User::factory()->manager($this->casablanca)->create();

    // Une campagne valide : du 5e au 7e jour à partir d'aujourd'hui
    $this->body = [
        'title' => 'Collecte de fin d\'année',
        'location' => 'Faculté de médecine, Casablanca',
        'starts_on' => today()->addDays(5)->toDateString(),
        'ends_on' => today()->addDays(7)->toDateString(),
    ];

    $this->campaign = fn (Center $center, int $startsIn = 1, int $endsIn = 3) => Campaign::create([
        'center_id' => $center->id,
        'title' => 'Collecte',
        'location' => 'Campus',
        'starts_on' => today()->addDays($startsIn),
        'ends_on' => today()->addDays($endsIn),
    ]);
});

test('seul un responsable gère les campagnes', function () {
    $this->postJson('/api/campaigns', $this->body)->assertUnauthorized();

    Sanctum::actingAs(User::factory()->create()); // donneur
    $this->postJson('/api/campaigns', $this->body)->assertForbidden();
    $this->getJson('/api/center/campaigns')->assertForbidden();

    Sanctum::actingAs(User::factory()->admin()->create());
    $this->postJson('/api/campaigns', $this->body)->assertForbidden();
});

test('le responsable crée une campagne pour SON centre, même s\'il envoie un autre center_id', function () {
    Sanctum::actingAs($this->manager);

    $this->postJson('/api/campaigns', $this->body + ['center_id' => $this->rabat->id])
        ->assertCreated()
        ->assertExactJson([
            'id' => Campaign::sole()->id,
            'title' => 'Collecte de fin d\'année',
            'location' => 'Faculté de médecine, Casablanca',
            'starts_on' => today()->addDays(5)->toDateString(),
            'ends_on' => today()->addDays(7)->toDateString(),
            'slots_count' => 0,
        ]);

    expect(Campaign::sole()->center_id)->toBe($this->casablanca->id);
});

test('les règles de validation sont appliquées', function () {
    Sanctum::actingAs($this->manager);

    $this->postJson('/api/campaigns', [])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['title', 'location', 'starts_on', 'ends_on']);

    // Début dans le passé
    $this->postJson('/api/campaigns', array_merge($this->body, ['starts_on' => today()->subDay()->toDateString()]))
        ->assertUnprocessable()->assertJsonValidationErrors('starts_on');

    // Fin avant le début
    $this->postJson('/api/campaigns', array_merge($this->body, ['ends_on' => today()->addDays(4)->toDateString()]))
        ->assertUnprocessable()->assertJsonValidationErrors('ends_on');

    // Une campagne d'un seul jour est acceptée
    $this->postJson('/api/campaigns', array_merge($this->body, ['ends_on' => $this->body['starts_on']]))
        ->assertCreated();
});

test('la liste montre toutes les campagnes de son centre, les plus récentes d\'abord', function () {
    $old = ($this->campaign)($this->casablanca, -20, -18);
    $next = ($this->campaign)($this->casablanca, 10, 12);
    ($this->campaign)($this->rabat);
    Slot::factory()->count(2)->create([
        'center_id' => $this->casablanca->id,
        'campaign_id' => $next->id,
        'starts_at' => today()->addDays(10)->setTime(9, 0),
        'ends_at' => today()->addDays(10)->setTime(10, 0),
    ]);

    Sanctum::actingAs($this->manager);

    $this->getJson('/api/center/campaigns')
        ->assertOk()
        ->assertJsonCount(2)
        ->assertJsonPath('0.id', $next->id)
        ->assertJsonPath('0.slots_count', 2)
        ->assertJsonPath('1.id', $old->id);
});

test('le responsable ne touche pas aux campagnes d\'un autre centre', function () {
    $campaignRabat = ($this->campaign)($this->rabat);
    Sanctum::actingAs($this->manager);

    $this->patchJson("/api/campaigns/{$campaignRabat->id}", $this->body)->assertForbidden();
    $this->deleteJson("/api/campaigns/{$campaignRabat->id}")->assertForbidden();

    expect($campaignRabat->fresh()->title)->toBe('Collecte');
});

test('la modification garde les créneaux dans les dates de la campagne', function () {
    $campaign = ($this->campaign)($this->casablanca, 5, 7);
    Slot::factory()->create([
        'center_id' => $this->casablanca->id,
        'campaign_id' => $campaign->id,
        'starts_at' => today()->addDays(6)->setTime(9, 0),
        'ends_at' => today()->addDays(6)->setTime(10, 0),
    ]);
    Sanctum::actingAs($this->manager);

    // Le créneau du 6e jour sortirait de la campagne
    $this->patchJson("/api/campaigns/{$campaign->id}", array_merge($this->body, [
        'starts_on' => today()->addDays(7)->toDateString(),
        'ends_on' => today()->addDays(8)->toDateString(),
    ]))->assertUnprocessable()->assertJsonValidationErrors('starts_on');

    // Changer le titre en gardant les dates : accepté
    $this->patchJson("/api/campaigns/{$campaign->id}", array_merge($this->body, ['title' => 'Nouveau titre']))
        ->assertOk()
        ->assertJsonPath('title', 'Nouveau titre')
        ->assertJsonPath('slots_count', 1);
});

test('supprimer une campagne garde ses créneaux, sans campagne', function () {
    $campaign = ($this->campaign)($this->casablanca);
    $slot = Slot::factory()->create(['center_id' => $this->casablanca->id, 'campaign_id' => $campaign->id]);
    Sanctum::actingAs($this->manager);

    $this->deleteJson("/api/campaigns/{$campaign->id}")->assertNoContent();

    expect(Campaign::count())->toBe(0)
        ->and($slot->fresh()->campaign_id)->toBeNull();
});
