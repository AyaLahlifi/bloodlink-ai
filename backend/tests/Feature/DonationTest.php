<?php

use App\Enums\AppointmentStatus;
use App\Enums\BloodGroup;
use App\Enums\DonationStatus;
use App\Enums\Sex;
use App\Models\Appointment;
use App\Models\Center;
use App\Models\Donation;
use App\Models\DonorProfile;
use App\Models\Slot;
use App\Models\Stock;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    // Toujours 10 h : le créneau de 9 h aujourd'hui est passé, celui de demain est à venir
    $this->travelTo(today()->setTime(10, 0));
    $this->center = Center::factory()->create(['name' => 'Centre de Casablanca', 'city' => 'Casablanca']);
    $this->staff = User::factory()->medicalStaff($this->center)->create(['name' => 'Leila']);

    $this->donor = User::factory()->create();
    DonorProfile::factory()->create(['user_id' => $this->donor->id, 'blood_group' => BloodGroup::ONegative, 'sex' => Sex::Female]);

    $this->stock = Stock::factory()->create(['center_id' => $this->center->id, 'blood_group' => BloodGroup::ONegative, 'quantity' => 6, 'threshold' => 10]);

    $this->appointmentAt = function (string $when, AppointmentStatus $status = AppointmentStatus::Confirmed, ?Center $center = null): Appointment {
        $slot = Slot::factory()->create([
            'center_id' => ($center ?? $this->center)->id,
            'starts_at' => $when,
            'ends_at' => now()->parse($when)->addMinutes(30),
        ]);

        return Appointment::factory()->create(['user_id' => $this->donor->id, 'slot_id' => $slot->id, 'status' => $status]);
    };
});

// --- POST /donations ---

test('enregistrer le don : don créé, RDV honoré, une poche de plus dans le stock', function () {
    $appointment = ($this->appointmentAt)(today()->setTime(9, 0));
    Sanctum::actingAs($this->staff);

    $this->postJson('/api/donations', ['appointment_id' => $appointment->id])
        ->assertCreated()
        ->assertJsonPath('donation.blood_group', 'O-')
        ->assertJsonPath('donation.volume_ml', 450)
        ->assertJsonPath('donation.status', 'valide')
        ->assertJsonPath('donation.donated_at', today()->toDateString())
        ->assertJsonPath('donation.appointment_id', $appointment->id)
        ->assertJsonPath('donation.center.name', 'Centre de Casablanca')
        ->assertJsonPath('stock.quantity', 7)
        ->assertJsonPath('stock.level', 'critique'); // 7 poches pour un seuil de 10 : sous 75 %

    $donation = Donation::sole();
    expect($donation->user_id)->toBe($this->donor->id)
        ->and($donation->validated_by)->toBe($this->staff->id)
        ->and($donation->status)->toBe(DonationStatus::Validated)
        ->and($appointment->fresh()->status)->toBe(AppointmentStatus::Honored)
        ->and($this->stock->fresh()->quantity)->toBe(7);
});

test('le volume peut être précisé, et le RDV « en attente » du jour est accepté', function () {
    $appointment = ($this->appointmentAt)(today()->setTime(16, 0), AppointmentStatus::Pending);
    Sanctum::actingAs($this->staff);

    $this->postJson('/api/donations', ['appointment_id' => $appointment->id, 'volume_ml' => 400])
        ->assertCreated()
        ->assertJsonPath('donation.volume_ml', 400);
});

test('le don rend le donneur inéligible jusqu\'au prochain don possible', function () {
    $appointment = ($this->appointmentAt)(today()->setTime(9, 0));
    Sanctum::actingAs($this->staff);
    $this->postJson('/api/donations', ['appointment_id' => $appointment->id])->assertCreated();

    Sanctum::actingAs($this->donor);
    $this->getJson('/api/my/eligibility')
        ->assertJsonPath('eligible', false)
        ->assertJsonPath('last_donation_at', today()->toDateString());
});

test('si le centre ne suivait pas ce groupe, la ligne de stock est créée', function () {
    $this->stock->delete();
    $appointment = ($this->appointmentAt)(today()->setTime(9, 0));
    Sanctum::actingAs($this->staff);

    $this->postJson('/api/donations', ['appointment_id' => $appointment->id])
        ->assertCreated()
        ->assertJsonPath('stock.quantity', 1);

    expect(Stock::where('center_id', $this->center->id)->where('blood_group', 'O-')->value('quantity'))->toBe(1);
});

test('le responsable du centre peut aussi enregistrer un don', function () {
    $appointment = ($this->appointmentAt)(today()->setTime(9, 0));
    Sanctum::actingAs(User::factory()->manager($this->center)->create());

    $this->postJson('/api/donations', ['appointment_id' => $appointment->id])->assertCreated();
});

test('un RDV annulé, déjà honoré ou d\'un jour futur est refusé', function (string $case) {
    $appointment = match ($case) {
        'annulé' => ($this->appointmentAt)(today()->setTime(9, 0), AppointmentStatus::Cancelled),
        'déjà honoré' => ($this->appointmentAt)(today()->setTime(9, 0), AppointmentStatus::Honored),
        'demain' => ($this->appointmentAt)(today()->addDay()->setTime(9, 0)),
    };
    Sanctum::actingAs($this->staff);

    $this->postJson('/api/donations', ['appointment_id' => $appointment->id])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('appointment_id');

    expect(Donation::count())->toBe(0)
        ->and($this->stock->fresh()->quantity)->toBe(6);
})->with(['annulé', 'déjà honoré', 'demain']);

test('un donneur qui a donné trop récemment est refusé, avec la date possible', function () {
    Donation::factory()->create(['user_id' => $this->donor->id, 'donated_at' => today()->subDays(30)->toDateString()]);
    $appointment = ($this->appointmentAt)(today()->setTime(9, 0));
    Sanctum::actingAs($this->staff);

    $next = today()->subDays(30)->addDays(config('bloodlink.eligibility.min_days_between_donations')['F'])->format('d/m/Y');

    $this->postJson('/api/donations', ['appointment_id' => $appointment->id])
        ->assertUnprocessable()
        ->assertJsonPath('errors.appointment_id.0', "Le donneur n'est pas encore éligible : prochain don possible le {$next}.");

    expect($appointment->fresh()->status)->toBe(AppointmentStatus::Confirmed);
});

test('les données envoyées sont vérifiées', function () {
    Sanctum::actingAs($this->staff);

    $this->postJson('/api/donations', ['appointment_id' => 999999, 'volume_ml' => 2000])
        ->assertJsonValidationErrors(['appointment_id', 'volume_ml']);
});

test('un centre ne peut pas enregistrer le don d\'un RDV d\'un autre centre', function () {
    $appointment = ($this->appointmentAt)(today()->setTime(9, 0), AppointmentStatus::Confirmed, Center::factory()->create());
    Sanctum::actingAs($this->staff);

    $this->postJson('/api/donations', ['appointment_id' => $appointment->id])->assertNotFound();
    expect(Donation::count())->toBe(0);
});

test('le donneur et l\'admin ne peuvent pas enregistrer de don', function () {
    $appointment = ($this->appointmentAt)(today()->setTime(9, 0));

    $this->postJson('/api/donations', ['appointment_id' => $appointment->id])->assertUnauthorized();

    Sanctum::actingAs($this->donor);
    $this->postJson('/api/donations', ['appointment_id' => $appointment->id])->assertForbidden();

    Sanctum::actingAs(User::factory()->admin()->create());
    $this->postJson('/api/donations', ['appointment_id' => $appointment->id])->assertForbidden();
});

test('la liste des RDV du centre indique quand le don peut être enregistré', function () {
    $today = ($this->appointmentAt)(today()->setTime(9, 0));
    $cancelled = ($this->appointmentAt)(today()->setTime(11, 0), AppointmentStatus::Cancelled);
    Sanctum::actingAs($this->staff);

    $response = $this->getJson('/api/appointments')->assertOk();
    $flags = collect($response->json())->pluck('can_record_donation', 'id');

    expect($flags[$today->id])->toBeTrue()
        ->and($flags[$cancelled->id])->toBeFalse();

    $this->postJson('/api/donations', ['appointment_id' => $today->id])->assertCreated();
    $this->getJson('/api/appointments')->assertJsonPath('0.status', 'honore')->assertJsonPath('0.can_record_donation', false);
});

// --- GET /my/donations ---

test('le donneur voit ses dons, du plus récent au plus ancien, sans ceux des autres', function () {
    $other = Center::factory()->create(['name' => 'Centre de Rabat', 'city' => 'Rabat']);
    Donation::factory()->create(['user_id' => $this->donor->id, 'center_id' => $other->id, 'blood_group' => BloodGroup::ONegative, 'donated_at' => '2026-03-01']);
    Donation::factory()->create(['user_id' => $this->donor->id, 'center_id' => $this->center->id, 'blood_group' => BloodGroup::ONegative, 'donated_at' => '2026-07-15', 'volume_ml' => 400]);
    Donation::factory()->create(); // un autre donneur
    Sanctum::actingAs($this->donor);

    $this->getJson('/api/my/donations')
        ->assertOk()
        ->assertJsonCount(2)
        ->assertJsonPath('0.donated_at', '2026-07-15')
        ->assertJsonPath('0.volume_ml', 400)
        ->assertJsonPath('0.center', ['id' => $this->center->id, 'name' => 'Centre de Casablanca', 'city' => 'Casablanca'])
        ->assertJsonPath('1.donated_at', '2026-03-01')
        ->assertJsonPath('1.center.city', 'Rabat');
});

test('l\'historique est vide pour un nouveau donneur et réservé au donneur', function () {
    Sanctum::actingAs($this->donor);
    $this->getJson('/api/my/donations')->assertOk()->assertJsonCount(0);

    Sanctum::actingAs($this->staff);
    $this->getJson('/api/my/donations')->assertForbidden();
});