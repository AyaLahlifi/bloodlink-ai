<?php

use App\Enums\AppointmentStatus;
use App\Models\Appointment;
use App\Models\BloodRequest;
use App\Models\Center;
use App\Models\Slot;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    $this->center = Center::factory()->create(['city' => 'Casablanca']);
    $this->need = BloodRequest::factory()->create(['center_id' => $this->center->id, 'notified_count' => 12]);
    $this->slot = Slot::factory()->create(['center_id' => $this->center->id, 'capacity' => 10]);

    $this->book = fn (AppointmentStatus $status, ?BloodRequest $need = null) => Appointment::factory()->create([
        'slot_id' => $this->slot->id,
        'blood_request_id' => ($need ?? $this->need)->id,
        'status' => $status,
    ]);
});

test('chaque demande indique le nombre de réservations reçues, sans les annulées', function () {
    ($this->book)(AppointmentStatus::Pending);
    ($this->book)(AppointmentStatus::Confirmed);
    ($this->book)(AppointmentStatus::Honored);      // don fait : compte toujours
    ($this->book)(AppointmentStatus::Cancelled);    // ne compte pas
    Appointment::factory()->create(['slot_id' => $this->slot->id]); // RDV sans lien avec la demande

    $this->getJson("/api/needs?center_id={$this->center->id}")
        ->assertOk()
        ->assertJsonPath('0.id', $this->need->id)
        ->assertJsonPath('0.notified_count', 12)
        ->assertJsonPath('0.bookings_count', 3);
});

test('une demande sans réservation affiche 0', function () {
    $this->getJson('/api/needs')->assertJsonPath('0.bookings_count', 0);
});

test('chaque demande a son propre compteur', function () {
    $other = BloodRequest::factory()->create(['center_id' => $this->center->id, 'deadline_at' => now()->addDays(3)]);
    ($this->book)(AppointmentStatus::Pending);
    ($this->book)(AppointmentStatus::Pending, $other);
    ($this->book)(AppointmentStatus::Confirmed, $other);

    $counts = collect($this->getJson('/api/needs')->json())->pluck('bookings_count', 'id');

    expect($counts[$this->need->id])->toBe(1)
        ->and($counts[$other->id])->toBe(2);
});

test('la publication et la clôture renvoient aussi le compteur', function () {
    $manager = User::factory()->manager($this->center)->create();
    Sanctum::actingAs($manager);

    $this->postJson('/api/needs', ['blood_group' => 'O+', 'quantity' => 3, 'urgency' => '48h'])
        ->assertCreated()
        ->assertJsonPath('bookings_count', 0);

    ($this->book)(AppointmentStatus::Confirmed);
    $this->patchJson("/api/needs/{$this->need->id}", ['status' => 'satisfaite'])
        ->assertOk()
        ->assertJsonPath('bookings_count', 1);
});
