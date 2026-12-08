<?php

use App\Enums\AppointmentStatus;
use App\Enums\BloodGroup;
use App\Enums\Sex;
use App\Models\Appointment;
use App\Models\BloodRequest;
use App\Models\Center;
use App\Models\Donation;
use App\Models\DonorProfile;
use App\Models\Slot;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

/**
 * Donneur avec profil ; $lastDonation = date du dernier don (null = jamais donné).
 */
function bookingDonor(?string $lastDonation = null, Sex $sex = Sex::Male): User
{
    $donor = User::factory()->create();
    DonorProfile::factory()->create(['user_id' => $donor->id, 'blood_group' => BloodGroup::OPositive, 'sex' => $sex]);

    if ($lastDonation !== null) {
        Donation::factory()->create(['user_id' => $donor->id, 'donated_at' => $lastDonation]);
    }

    return $donor;
}

beforeEach(function () {
    $this->center = Center::factory()->create(['city' => 'Casablanca']);
});

// --- GET /slots ---

test('le donneur voit les créneaux à venir avec les places restantes', function () {
    $slot = Slot::factory()->create(['center_id' => $this->center->id, 'capacity' => 3]);
    Appointment::factory()->create(['slot_id' => $slot->id]);
    Appointment::factory()->create(['slot_id' => $slot->id, 'status' => AppointmentStatus::Cancelled]); // ne compte pas
    Slot::factory()->create(['center_id' => $this->center->id, 'starts_at' => now()->subHour(), 'ends_at' => now()]); // passé

    Sanctum::actingAs(bookingDonor());

    $this->getJson('/api/slots')
        ->assertOk()
        ->assertJsonCount(1)
        ->assertJsonPath('0.id', $slot->id)
        ->assertJsonPath('0.remaining', 2)
        ->assertJsonStructure([['id', 'starts_at', 'ends_at', 'capacity', 'remaining', 'center' => ['id', 'name', 'city', 'address'], 'campaign']]);
});

test('les créneaux se filtrent par centre et par demande (jusqu\'à sa date limite)', function () {
    $other = Center::factory()->create();
    $before = Slot::factory()->create(['center_id' => $this->center->id, 'starts_at' => now()->addHours(5), 'ends_at' => now()->addHours(6)]);
    Slot::factory()->create(['center_id' => $this->center->id, 'starts_at' => now()->addDays(3), 'ends_at' => now()->addDays(3)->addHour()]);
    Slot::factory()->create(['center_id' => $other->id]);
    $need = BloodRequest::factory()->create(['center_id' => $this->center->id, 'deadline_at' => now()->addDay()]);

    Sanctum::actingAs(bookingDonor());

    $this->getJson("/api/slots?center_id={$other->id}")->assertOk()->assertJsonCount(1);

    $this->getJson("/api/slots?blood_request_id={$need->id}")
        ->assertOk()
        ->assertJsonCount(1)
        ->assertJsonPath('0.id', $before->id);
});

// --- POST /appointments ---

test('un donneur éligible réserve un créneau', function () {
    $slot = Slot::factory()->create(['center_id' => $this->center->id]);
    $need = BloodRequest::factory()->create(['center_id' => $this->center->id, 'deadline_at' => now()->addDays(2)]);
    $donor = bookingDonor(now()->subMonths(4)->toDateString());
    Sanctum::actingAs($donor);

    $this->postJson('/api/appointments', ['slot_id' => $slot->id, 'blood_request_id' => $need->id])
        ->assertCreated()
        ->assertJsonPath('status', 'en_attente')
        ->assertJsonPath('can_cancel', true)
        ->assertJsonPath('slot.id', $slot->id)
        ->assertJsonPath('slot.remaining', 3)
        ->assertJsonPath('blood_request.id', $need->id);

    expect(Appointment::sole()->user_id)->toBe($donor->id);
});

test('un premier don est autorisé (donneur qui n\'a jamais donné)', function () {
    $slot = Slot::factory()->create(['center_id' => $this->center->id]);
    Sanctum::actingAs(bookingDonor());

    $this->postJson('/api/appointments', ['slot_id' => $slot->id])->assertCreated();
});

test('un donneur non éligible reçoit une erreur 422 avec la date du prochain don', function () {
    $slot = Slot::factory()->create(['center_id' => $this->center->id]);
    $lastDonation = now()->subWeeks(3);
    Sanctum::actingAs(bookingDonor($lastDonation->toDateString(), Sex::Female));

    $this->postJson('/api/appointments', ['slot_id' => $slot->id])
        ->assertUnprocessable()
        ->assertJsonPath('errors.slot_id.0', 'Vous ne pouvez pas encore donner à cette date. Prochain don possible le '
            .$lastDonation->copy()->startOfDay()->addDays(84)->format('d/m/Y').'.');

    expect(Appointment::count())->toBe(0);
});

test('un créneau complet est refusé', function () {
    $slot = Slot::factory()->create(['center_id' => $this->center->id, 'capacity' => 1]);
    Appointment::factory()->create(['slot_id' => $slot->id]);
    Sanctum::actingAs(bookingDonor());

    $this->postJson('/api/appointments', ['slot_id' => $slot->id])
        ->assertUnprocessable()
        ->assertJsonPath('errors.slot_id.0', 'Ce créneau est complet. Choisissez-en un autre.');
});

test('un donneur ne peut pas avoir deux rendez-vous à venir', function () {
    $first = Slot::factory()->create(['center_id' => $this->center->id]);
    $second = Slot::factory()->create(['center_id' => $this->center->id, 'starts_at' => now()->addDays(2), 'ends_at' => now()->addDays(2)->addMinutes(30)]);
    Sanctum::actingAs(bookingDonor());

    $this->postJson('/api/appointments', ['slot_id' => $first->id])->assertCreated();
    $this->postJson('/api/appointments', ['slot_id' => $second->id])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('slot_id');
});

test('créneau passé, demande close ou créneau d\'un autre centre sont refusés', function () {
    $past = Slot::factory()->create(['center_id' => $this->center->id, 'starts_at' => now()->subHour(), 'ends_at' => now()]);
    $slot = Slot::factory()->create(['center_id' => $this->center->id]);
    $closed = BloodRequest::factory()->fulfilled()->create(['center_id' => $this->center->id]);
    $elsewhere = BloodRequest::factory()->create(['deadline_at' => now()->addDays(2)]);
    Sanctum::actingAs(bookingDonor());

    $this->postJson('/api/appointments', ['slot_id' => $past->id])->assertJsonValidationErrors('slot_id');
    $this->postJson('/api/appointments', ['slot_id' => $slot->id, 'blood_request_id' => $closed->id])->assertJsonValidationErrors('blood_request_id');
    $this->postJson('/api/appointments', ['slot_id' => $slot->id, 'blood_request_id' => $elsewhere->id])->assertJsonValidationErrors('slot_id');
    $this->postJson('/api/appointments', ['slot_id' => 9999])->assertJsonValidationErrors('slot_id');

    expect(Appointment::count())->toBe(0);
});

// --- PATCH /appointments/{id}/cancel et GET /my/appointments ---

test('un donneur annule son rendez-vous, ce qui libère la place', function () {
    $slot = Slot::factory()->create(['center_id' => $this->center->id, 'capacity' => 1]);
    $donor = bookingDonor();
    $appointment = Appointment::factory()->create(['user_id' => $donor->id, 'slot_id' => $slot->id]);
    Sanctum::actingAs($donor);

    $this->patchJson("/api/appointments/{$appointment->id}/cancel")
        ->assertOk()
        ->assertJsonPath('status', 'annule')
        ->assertJsonPath('slot.remaining', 1)
        ->assertJsonPath('can_cancel', false);

    $this->getJson('/api/slots')->assertJsonPath('0.remaining', 1);
    $this->patchJson("/api/appointments/{$appointment->id}/cancel")->assertUnprocessable();
});

test('un donneur ne peut pas annuler le rendez-vous d\'un autre', function () {
    $appointment = Appointment::factory()->create();
    Sanctum::actingAs(bookingDonor());

    $this->patchJson("/api/appointments/{$appointment->id}/cancel")->assertNotFound();
    expect($appointment->refresh()->status)->toBe(AppointmentStatus::Pending);
});

test('un donneur voit ses rendez-vous, du plus récent au plus ancien', function () {
    $donor = bookingDonor();
    $past = Appointment::factory()->create([
        'user_id' => $donor->id,
        'status' => AppointmentStatus::Honored,
        'slot_id' => Slot::factory()->create(['starts_at' => now()->subMonth(), 'ends_at' => now()->subMonth()->addMinutes(30)])->id,
    ]);
    $upcoming = Appointment::factory()->create(['user_id' => $donor->id]);
    Appointment::factory()->create(); // celui d'un autre donneur
    Sanctum::actingAs($donor);

    $this->getJson('/api/my/appointments')
        ->assertOk()
        ->assertJsonCount(2)
        ->assertJsonPath('0.id', $upcoming->id)
        ->assertJsonPath('0.can_cancel', true)
        ->assertJsonPath('1.id', $past->id)
        ->assertJsonPath('1.can_cancel', false)
        ->assertJsonStructure([['id', 'status', 'reserved_at', 'can_cancel', 'blood_request', 'slot' => ['id', 'starts_at', 'ends_at', 'center']]]);
});

test('les créneaux et rendez-vous sont réservés aux donneurs', function () {
    $this->getJson('/api/slots')->assertUnauthorized();

    Sanctum::actingAs(User::factory()->manager()->create());
    $this->getJson('/api/slots')->assertForbidden();
    $this->postJson('/api/appointments', ['slot_id' => 1])->assertForbidden();
});