<?php

use App\Enums\AppointmentStatus;
use App\Enums\BloodRequestStatus;
use App\Enums\NotificationType;
use App\Models\Appointment;
use App\Models\BloodRequest;
use App\Models\Center;
use App\Models\Notification;
use App\Models\Slot;
use App\Models\User;
use Illuminate\Support\Facades\Artisan;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    $this->travelTo(today()->setTime(18, 0)); // les rappels partent à 18 h
});

// --- needs:expire ---

test('les demandes ouvertes dont la date limite est passée deviennent « expirée »', function () {
    $late = BloodRequest::factory()->create(['deadline_at' => now()->subMinute()]);
    $stillOpen = BloodRequest::factory()->create(['deadline_at' => now()->addHour()]);
    $fulfilled = BloodRequest::factory()->fulfilled()->create(['deadline_at' => now()->subDay()]);

    $this->artisan('needs:expire')
        ->expectsOutputToContain('1 demande(s) passée(s) au statut « expirée »')
        ->assertSuccessful();

    expect($late->refresh()->status)->toBe(BloodRequestStatus::Expired)
        ->and($stillOpen->refresh()->status)->toBe(BloodRequestStatus::Open)
        ->and($fulfilled->refresh()->status)->toBe(BloodRequestStatus::Fulfilled); // une demande clôturée ne change pas
});

test('une demande expirée ne peut plus être clôturée par le responsable', function () {
    $center = Center::factory()->create();
    $need = BloodRequest::factory()->create(['center_id' => $center->id, 'deadline_at' => now()->subMinute()]);
    Artisan::call('needs:expire');
    Sanctum::actingAs(User::factory()->manager($center)->create());

    $this->patchJson("/api/needs/{$need->id}", ['status' => 'satisfaite'])->assertJsonValidationErrors('status');
});

// --- appointments:remind ---

/**
 * Rendez-vous dans le centre de Casablanca, au jour et à l'heure donnés.
 */
function appointmentAt(\Carbon\CarbonInterface $startsAt, AppointmentStatus $status = AppointmentStatus::Confirmed): Appointment
{
    $center = Center::firstOrCreate(['name' => 'Centre de Casablanca'], ['city' => 'Casablanca', 'address' => 'Boulevard Zerktouni']);

    return Appointment::factory()->create([
        'slot_id' => Slot::factory()->create([
            'center_id' => $center->id,
            'starts_at' => $startsAt,
            'ends_at' => $startsAt->copy()->addMinutes(30),
        ])->id,
        'status' => $status,
    ]);
}

test('les donneurs qui ont un rendez-vous demain reçoivent un rappel', function () {
    $confirmed = appointmentAt(today()->addDay()->setTime(10, 30));
    $pending = appointmentAt(today()->addDay()->setTime(15, 0), AppointmentStatus::Pending);

    $this->artisan('appointments:remind')
        ->expectsOutputToContain('2 rappel(s) de rendez-vous envoyé(s)')
        ->assertSuccessful();

    $reminder = Notification::where('appointment_id', $confirmed->id)->sole();
    expect($reminder->type)->toBe(NotificationType::AppointmentReminder)
        ->and($reminder->user_id)->toBe($confirmed->user_id)
        ->and($reminder->read_at)->toBeNull()
        ->and($reminder->message)->toContain('demain à 10:30 au Centre de Casablanca')
        ->and($reminder->message)->not->toContain('en attente');

    expect(Notification::where('appointment_id', $pending->id)->sole()->message)
        ->toContain('demain à 15:00')
        ->toContain('en attente de confirmation');
});

test('pas de rappel pour un rendez-vous annulé, honoré, aujourd\'hui ou après-demain', function () {
    appointmentAt(today()->addDay()->setTime(10, 0), AppointmentStatus::Cancelled);
    appointmentAt(today()->addDay()->setTime(11, 0), AppointmentStatus::Honored);
    appointmentAt(now()->addHour());                          // aujourd'hui
    appointmentAt(today()->addDays(2)->setTime(9, 30));        // après-demain

    $this->artisan('appointments:remind')->expectsOutputToContain('0 rappel(s)')->assertSuccessful();

    expect(Notification::count())->toBe(0);
});

test('relancer la commande n\'envoie pas deux fois le même rappel', function () {
    appointmentAt(today()->addDay()->setTime(10, 30));

    Artisan::call('appointments:remind');
    Artisan::call('appointments:remind');

    expect(Notification::where('type', NotificationType::AppointmentReminder)->count())->toBe(1);
});

test('le donneur voit le rappel dans ses notifications', function () {
    $appointment = appointmentAt(today()->addDay()->setTime(9, 30));
    Artisan::call('appointments:remind');
    Sanctum::actingAs($appointment->user);

    $this->getJson('/api/my/notifications')
        ->assertOk()
        ->assertJsonPath('data.0.type', 'rappel_rdv')
        ->assertJsonPath('meta.unread_count', 1);
});

// --- Planificateur ---

test('les deux commandes sont planifiées', function () {
    Artisan::call('schedule:list');
    $schedule = Artisan::output();

    expect($schedule)->toContain('needs:expire')
        ->toContain('appointments:remind')
        ->toContain('forecasts:generate');
});
