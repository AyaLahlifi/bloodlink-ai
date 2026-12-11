<?php

use App\Enums\AppointmentStatus;
use App\Models\Appointment;
use App\Models\Campaign;
use App\Models\Center;
use App\Models\Slot;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    $this->casablanca = Center::factory()->create(['city' => 'Casablanca']);
    $this->rabat = Center::factory()->create(['city' => 'Rabat']);
    $this->manager = User::factory()->manager($this->casablanca)->create();

    // Un créneau valide : demain de 9h à 11h, 6 places
    $this->body = [
        'starts_at' => today()->addDay()->setTime(9, 0)->toDateTimeString(),
        'ends_at' => today()->addDay()->setTime(11, 0)->toDateTimeString(),
        'capacity' => 6,
    ];
});

test('seul un responsable gère les créneaux', function () {
    $this->postJson('/api/slots', $this->body)->assertUnauthorized();

    Sanctum::actingAs(User::factory()->create()); // donneur
    $this->postJson('/api/slots', $this->body)->assertForbidden();
    $this->getJson('/api/center/slots')->assertForbidden();
});

test('le responsable crée un créneau pour SON centre, même s\'il envoie un autre center_id', function () {
    Sanctum::actingAs($this->manager);

    $this->postJson('/api/slots', $this->body + ['center_id' => $this->rabat->id])
        ->assertCreated()
        ->assertJsonPath('capacity', 6)
        ->assertJsonPath('remaining', 6);

    expect(Slot::sole()->center_id)->toBe($this->casablanca->id);
});

test('les règles de validation sont appliquées', function () {
    Sanctum::actingAs($this->manager);

    // Fin avant le début
    $this->postJson('/api/slots', array_merge($this->body, ['ends_at' => today()->addDay()->setTime(8, 0)->toDateTimeString()]))
        ->assertUnprocessable()->assertJsonValidationErrors('ends_at');

    // Sur deux jours
    $this->postJson('/api/slots', array_merge($this->body, ['ends_at' => today()->addDays(2)->setTime(10, 0)->toDateTimeString()]))
        ->assertUnprocessable()->assertJsonValidationErrors('ends_at');

    // Dans le passé
    $this->postJson('/api/slots', array_merge($this->body, ['starts_at' => now()->subHour()->toDateTimeString()]))
        ->assertUnprocessable()->assertJsonValidationErrors('starts_at');

    // Capacité hors limites
    $this->postJson('/api/slots', array_merge($this->body, ['capacity' => 0]))
        ->assertUnprocessable()->assertJsonValidationErrors('capacity');

    expect(Slot::count())->toBe(0);
});

test('la campagne doit être du même centre et couvrir la date du créneau', function () {
    Sanctum::actingAs($this->manager);

    $campaignRabat = Campaign::create([
        'center_id' => $this->rabat->id, 'title' => 'Rabat', 'location' => 'Campus',
        'starts_on' => today(), 'ends_on' => today()->addDays(5),
    ]);
    $campaignLater = Campaign::create([
        'center_id' => $this->casablanca->id, 'title' => 'Plus tard', 'location' => 'Campus',
        'starts_on' => today()->addDays(10), 'ends_on' => today()->addDays(12),
    ]);
    $campaignOk = Campaign::create([
        'center_id' => $this->casablanca->id, 'title' => 'Demain', 'location' => 'Campus',
        'starts_on' => today(), 'ends_on' => today()->addDays(3),
    ]);

    $this->postJson('/api/slots', $this->body + ['campaign_id' => $campaignRabat->id])
        ->assertUnprocessable()->assertJsonValidationErrors('campaign_id');

    $this->postJson('/api/slots', $this->body + ['campaign_id' => $campaignLater->id])
        ->assertUnprocessable()->assertJsonValidationErrors('campaign_id');

    $this->postJson('/api/slots', $this->body + ['campaign_id' => $campaignOk->id])
        ->assertCreated()
        ->assertJsonPath('campaign.id', $campaignOk->id);
});

test('le responsable ne touche pas aux créneaux d\'un autre centre', function () {
    $slotRabat = Slot::factory()->create(['center_id' => $this->rabat->id]);
    Sanctum::actingAs($this->manager);

    $this->patchJson("/api/slots/{$slotRabat->id}", $this->body)->assertForbidden();
    $this->deleteJson("/api/slots/{$slotRabat->id}")->assertForbidden();

    expect($slotRabat->fresh())->not->toBeNull();
});

test('la liste ne montre que les créneaux à venir de son centre', function () {
    $mine = Slot::factory()->create(['center_id' => $this->casablanca->id]);
    Slot::factory()->create(['center_id' => $this->rabat->id]);
    Slot::factory()->create([
        'center_id' => $this->casablanca->id,
        'starts_at' => now()->subDay(),
        'ends_at' => now()->subDay()->addHour(),
    ]);
    Appointment::factory()->create(['slot_id' => $mine->id]);

    Sanctum::actingAs($this->manager);

    $this->getJson('/api/center/slots')
        ->assertOk()
        ->assertJsonCount(1)
        ->assertJsonPath('0.id', $mine->id)
        ->assertJsonPath('0.remaining', $mine->capacity - 1);
});

test('la capacité ne descend pas sous le nombre de rendez-vous pris', function () {
    $slot = Slot::factory()->create(['center_id' => $this->casablanca->id, 'capacity' => 4]);
    Appointment::factory()->count(3)->create(['slot_id' => $slot->id]);
    Sanctum::actingAs($this->manager);

    $this->patchJson("/api/slots/{$slot->id}", array_merge($this->body, ['capacity' => 2]))
        ->assertUnprocessable()->assertJsonValidationErrors('capacity');

    $this->patchJson("/api/slots/{$slot->id}", array_merge($this->body, ['capacity' => 3]))
        ->assertOk()->assertJsonPath('remaining', 0);
});

test('un créneau avec des rendez-vous actifs ne peut pas être supprimé', function () {
    $slot = Slot::factory()->create(['center_id' => $this->casablanca->id]);
    $appointment = Appointment::factory()->create(['slot_id' => $slot->id]);
    Sanctum::actingAs($this->manager);

    $this->deleteJson("/api/slots/{$slot->id}")->assertUnprocessable();

    // Une fois le rendez-vous annulé, la suppression passe
    $appointment->update(['status' => AppointmentStatus::Cancelled]);
    $this->deleteJson("/api/slots/{$slot->id}")->assertNoContent();

    expect(Slot::count())->toBe(0);
});
