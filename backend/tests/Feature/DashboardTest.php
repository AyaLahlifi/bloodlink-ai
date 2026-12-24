<?php

use App\Enums\AppointmentStatus;
use App\Enums\BloodGroup;
use App\Enums\BloodRequestStatus;
use App\Enums\NotificationType;
use App\Models\Appointment;
use App\Models\BloodRequest;
use App\Models\Center;
use App\Models\DonorProfile;
use App\Models\Notification;
use App\Models\Slot;
use App\Models\Stock;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

/**
 * Rendez-vous dans le centre donné, aujourd'hui à l'heure donnée (ou à une autre date).
 */
function centerAppointment(Center $center, string $time = '11:00', array $attributes = [], ?string $day = null): Appointment
{
    $startsAt = ($day ? now()->parse($day) : today())->setTimeFromTimeString($time);
    $slot = Slot::factory()->create(['center_id' => $center->id, 'starts_at' => $startsAt, 'ends_at' => $startsAt->copy()->addMinutes(30)]);
    $donor = User::factory()->create();
    DonorProfile::factory()->create(['user_id' => $donor->id, 'blood_group' => BloodGroup::ANegative]);

    return Appointment::factory()->create(['slot_id' => $slot->id, 'user_id' => $donor->id] + $attributes);
}

beforeEach(function () {
    // Toujours 10 h : les RDV « de 11 h aujourd'hui » sont à venir, quelle que soit l'heure du test
    $this->travelTo(today()->setTime(10, 0));
    $this->center = Center::factory()->create();
    $this->manager = User::factory()->manager($this->center)->create();
});

// --- GET /dashboard ---

test('le tableau de bord donne les 4 chiffres, les stocks, la demande et les RDV du jour', function () {
    Stock::factory()->create(['center_id' => $this->center->id, 'blood_group' => BloodGroup::OPositive, 'quantity' => 30, 'threshold' => 10]);
    Stock::factory()->create(['center_id' => $this->center->id, 'blood_group' => BloodGroup::ONegative, 'quantity' => 2, 'threshold' => 10]);
    Stock::factory()->create(['blood_group' => BloodGroup::APositive, 'quantity' => 99]); // autre centre

    BloodRequest::factory()->create(['center_id' => $this->center->id, 'quantity' => 4]);
    BloodRequest::factory()->create(['center_id' => $this->center->id, 'quantity' => 3, 'requested_at' => now()->subDays(2)]);
    BloodRequest::factory()->create(['center_id' => $this->center->id, 'blood_group' => BloodGroup::ANegative]); // autre groupe
    BloodRequest::factory()->fulfilled()->create(['center_id' => $this->center->id, 'quantity' => 1]); // close, mais compte dans la demande

    $late = centerAppointment($this->center, '15:00');
    $early = centerAppointment($this->center, '11:00', ['status' => AppointmentStatus::Confirmed]);
    centerAppointment($this->center, '12:00', ['status' => AppointmentStatus::Cancelled]);
    centerAppointment($this->center, '11:00', [], now()->addDay()->toDateString()); // demain
    centerAppointment(Center::factory()->create()); // autre centre

    Sanctum::actingAs($this->manager);

    $response = $this->getJson('/api/dashboard')
        ->assertOk()
        ->assertJsonPath('stats', ['total_stock' => 32, 'open_requests' => 3, 'today_appointments' => 2, 'alerts' => 1])
        ->assertJsonCount(2, 'stocks_by_group')
        ->assertJsonPath('stocks_by_group.0.blood_group', 'O+')
        ->assertJsonPath('stocks_by_group.1.level', 'critique')
        ->assertJsonPath('demand_series.blood_group', 'O+')
        ->assertJsonCount(5, 'demand_series.history')
        ->assertJsonPath('demand_series.forecast', [])
        ->assertJsonCount(2, 'today_appointments')
        ->assertJsonPath('today_appointments.0.id', $early->id)
        ->assertJsonPath('today_appointments.0.donor.blood_group', 'A-')
        ->assertJsonPath('today_appointments.1.id', $late->id);

    expect($response->json('demand_series.history'))->toBe([
        ['date' => today()->subDays(4)->toDateString(), 'quantity' => 0],
        ['date' => today()->subDays(3)->toDateString(), 'quantity' => 0],
        ['date' => today()->subDays(2)->toDateString(), 'quantity' => 3],
        ['date' => today()->subDay()->toDateString(), 'quantity' => 0],
        ['date' => today()->toDateString(), 'quantity' => 5],
    ]);
});

test('le graphique de demande peut afficher un autre groupe', function () {
    BloodRequest::factory()->create(['center_id' => $this->center->id, 'blood_group' => BloodGroup::ANegative, 'quantity' => 7]);
    Sanctum::actingAs($this->manager);

    $this->getJson('/api/dashboard?blood_group=A-')
        ->assertOk()
        ->assertJsonPath('demand_series.blood_group', 'A-')
        ->assertJsonPath('demand_series.history.4.quantity', 7);

    $this->getJson('/api/dashboard?blood_group=Z')->assertJsonValidationErrors('blood_group');
});

test('le tableau de bord est réservé au responsable', function () {
    $this->getJson('/api/dashboard')->assertUnauthorized();

    Sanctum::actingAs(User::factory()->medicalStaff($this->center)->create());
    $this->getJson('/api/dashboard')->assertForbidden();
});

// --- GET /appointments?date= ---

test('le centre voit ses rendez-vous d\'une journée, triés par heure', function () {
    $late = centerAppointment($this->center, '16:00');
    $early = centerAppointment($this->center, '11:00', ['status' => AppointmentStatus::Cancelled]);
    $tomorrow = centerAppointment($this->center, '09:00', [], now()->addDay()->toDateString());
    centerAppointment(Center::factory()->create());

    Sanctum::actingAs($this->manager);

    $this->getJson('/api/appointments')
        ->assertOk()
        ->assertJsonCount(2)
        ->assertJsonPath('0.id', $early->id)
        ->assertJsonPath('0.status', 'annule')
        ->assertJsonPath('1.id', $late->id)
        ->assertJsonStructure([['id', 'status', 'starts_at', 'ends_at', 'donor' => ['id', 'name', 'phone', 'blood_group'], 'blood_request']]);

    $this->getJson('/api/appointments?date='.now()->addDay()->toDateString())
        ->assertOk()
        ->assertJsonCount(1)
        ->assertJsonPath('0.id', $tomorrow->id);

    $this->getJson('/api/appointments?date=09-12-2026')->assertJsonValidationErrors('date');
});

test('le personnel médical voit aussi les rendez-vous de son centre, pas le donneur', function () {
    centerAppointment($this->center);

    Sanctum::actingAs(User::factory()->medicalStaff($this->center)->create());
    $this->getJson('/api/appointments')->assertOk()->assertJsonCount(1);

    Sanctum::actingAs(User::factory()->create());
    $this->getJson('/api/appointments')->assertForbidden();
});

// --- PATCH /appointments/{id} ---

test('le centre confirme un rendez-vous et le donneur est notifié', function () {
    $appointment = centerAppointment($this->center);
    Sanctum::actingAs($this->manager);

    $this->patchJson("/api/appointments/{$appointment->id}", ['status' => 'confirme'])
        ->assertOk()
        ->assertJsonPath('status', 'confirme');

    $notification = Notification::sole();
    expect($notification->user_id)->toBe($appointment->user_id)
        ->and($notification->appointment_id)->toBe($appointment->id)
        ->and($notification->type)->toBe(NotificationType::AppointmentConfirmation);
});

test('le centre annule un rendez-vous confirmé et le donneur est notifié', function () {
    $appointment = centerAppointment($this->center, '11:00', ['status' => AppointmentStatus::Confirmed]);
    Sanctum::actingAs(User::factory()->medicalStaff($this->center)->create());

    $this->patchJson("/api/appointments/{$appointment->id}", ['status' => 'annule'])
        ->assertOk()
        ->assertJsonPath('status', 'annule');

    expect(Notification::sole()->type)->toBe(NotificationType::AppointmentCancellation);
});

test('les changements de statut impossibles sont refusés', function () {
    $cancelled = centerAppointment($this->center, '11:00', ['status' => AppointmentStatus::Cancelled]);
    $confirmed = centerAppointment($this->center, '12:00', ['status' => AppointmentStatus::Confirmed]);
    $past = centerAppointment($this->center, '08:00');
    Sanctum::actingAs($this->manager);

    $this->patchJson("/api/appointments/{$cancelled->id}", ['status' => 'confirme'])->assertJsonValidationErrors('status');
    $this->patchJson("/api/appointments/{$confirmed->id}", ['status' => 'confirme'])->assertJsonValidationErrors('status');
    $this->patchJson("/api/appointments/{$past->id}", ['status' => 'annule'])->assertJsonValidationErrors('status');
    $this->patchJson("/api/appointments/{$confirmed->id}", ['status' => 'honore'])->assertJsonValidationErrors('status');

    expect(Notification::count())->toBe(0);
});

test('un centre ne peut pas modifier le rendez-vous d\'un autre centre', function () {
    $appointment = centerAppointment(Center::factory()->create());
    Sanctum::actingAs($this->manager);

    $this->patchJson("/api/appointments/{$appointment->id}", ['status' => 'annule'])->assertNotFound();
    expect($appointment->refresh()->status)->toBe(AppointmentStatus::Pending);
});

test('le donneur garde sa route d\'annulation mais ne peut pas utiliser celle du centre', function () {
    $appointment = centerAppointment($this->center);
    Sanctum::actingAs($appointment->user);

    $this->patchJson("/api/appointments/{$appointment->id}", ['status' => 'annule'])->assertForbidden();
    $this->patchJson("/api/appointments/{$appointment->id}/cancel")->assertOk();
});