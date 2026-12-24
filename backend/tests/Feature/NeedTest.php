<?php

use App\Enums\BloodGroup;
use App\Enums\BloodRequestStatus;
use App\Models\BloodRequest;
use App\Models\Center;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

test('tout le monde voit les demandes ouvertes, les plus urgentes en premier', function () {
    BloodRequest::factory()->create(['deadline_at' => now()->addHours(72)]);
    $urgent = BloodRequest::factory()->create(['deadline_at' => now()->addHours(24)]);
    BloodRequest::factory()->fulfilled()->create();                       // clôturée
    BloodRequest::factory()->create(['deadline_at' => now()->subHour()]); // date limite dépassée

    $this->getJson('/api/needs')
        ->assertOk()
        ->assertJsonCount(2)
        ->assertJsonPath('0.id', $urgent->id)
        ->assertJsonStructure([[
            'id', 'blood_group', 'quantity', 'urgency', 'city', 'message', 'status',
            'requested_at', 'deadline_at', 'notified_count', 'center' => ['id', 'name', 'city'],
        ]]);
});

test('les demandes se filtrent par ville et par groupe sanguin', function () {
    BloodRequest::factory()->create(['city' => 'Casablanca', 'blood_group' => BloodGroup::OPositive]);
    BloodRequest::factory()->create(['city' => 'Rabat', 'blood_group' => BloodGroup::ANegative]);

    $this->getJson('/api/needs?city=Rabat')
        ->assertOk()
        ->assertJsonCount(1)
        ->assertJsonPath('0.city', 'Rabat');

    $this->getJson('/api/needs?blood_group='.urlencode('O+'))
        ->assertOk()
        ->assertJsonCount(1)
        ->assertJsonPath('0.blood_group', 'O+');

    $this->getJson('/api/needs?blood_group=Z')->assertUnprocessable();
});

test('un responsable publie une demande pour son centre', function () {
    $this->freezeTime();
    $center = Center::factory()->create(['city' => 'Rabat']);
    $manager = User::factory()->manager($center)->create();
    Sanctum::actingAs($manager);

    $this->postJson('/api/needs', [
        'blood_group' => 'O-',
        'quantity' => 5,
        'urgency' => '48h',
        'message' => 'Urgent : 5 poches O- recherchées.',
        'center_id' => 999, // ignoré : le centre vient toujours du compte connecté
    ])
        ->assertCreated()
        ->assertJsonPath('blood_group', 'O-')
        ->assertJsonPath('status', 'ouverte')
        ->assertJsonPath('city', 'Rabat')
        ->assertJsonPath('center.id', $center->id)
        ->assertJsonPath('notified_count', 0);

    $need = BloodRequest::sole();
    expect($need->created_by)->toBe($manager->id)
        ->and($need->center_id)->toBe($center->id)
        ->and($need->deadline_at->timestamp)->toBe(now()->addHours(48)->timestamp);
});

test('une demande invalide est refusée', function () {
    Sanctum::actingAs(User::factory()->manager()->create());

    $this->postJson('/api/needs', [
        'blood_group' => 'Z+',
        'quantity' => 0,
        'urgency' => '12h',
        'deadline_at' => now()->subDay()->toIso8601String(),
    ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['blood_group', 'quantity', 'urgency', 'deadline_at']);

    expect(BloodRequest::count())->toBe(0);
});

test('seul un responsable peut publier une demande', function () {
    $payload = ['blood_group' => 'O+', 'quantity' => 2, 'urgency' => '24h'];

    $this->postJson('/api/needs', $payload)->assertUnauthorized();

    Sanctum::actingAs(User::factory()->create());
    $this->postJson('/api/needs', $payload)->assertForbidden();

    Sanctum::actingAs(User::factory()->admin()->create());
    $this->postJson('/api/needs', $payload)->assertForbidden();

    expect(BloodRequest::count())->toBe(0);
});

test('un responsable clôture une demande de son centre, une seule fois', function () {
    $center = Center::factory()->create();
    $need = BloodRequest::factory()->for($center)->create();
    Sanctum::actingAs(User::factory()->manager($center)->create());

    $this->patchJson("/api/needs/{$need->id}", ['status' => 'satisfaite'])
        ->assertOk()
        ->assertJsonPath('status', 'satisfaite');

    // Déjà clôturée : on ne peut plus changer son statut, ni la rouvrir.
    $this->patchJson("/api/needs/{$need->id}", ['status' => 'annulee'])->assertUnprocessable();
    $this->patchJson("/api/needs/{$need->id}", ['status' => 'ouverte'])->assertUnprocessable();

    expect($need->fresh()->status)->toBe(BloodRequestStatus::Fulfilled);
    $this->getJson('/api/needs')->assertJsonCount(0);
});

test("un responsable ne peut pas clôturer la demande d'un autre centre", function () {
    $need = BloodRequest::factory()->create();
    Sanctum::actingAs(User::factory()->manager()->create());

    $this->patchJson("/api/needs/{$need->id}", ['status' => 'annulee'])->assertForbidden();

    expect($need->fresh()->status)->toBe(BloodRequestStatus::Open);
});
