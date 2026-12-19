<?php

use App\Enums\BloodGroup;
use App\Enums\NotificationType;
use App\Enums\Sex;
use App\Jobs\NotifyEligibleDonors;
use App\Models\Appointment;
use App\Models\BloodRequest;
use App\Models\Campaign;
use App\Models\Center;
use App\Models\Donation;
use App\Models\DonorProfile;
use App\Models\Notification;
use App\Models\Slot;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

/**
 * Donneur O+ de Casablanca ; $lastDonation = date du dernier don (null = jamais donné).
 */
function pauseDonor(?string $lastDonation, Sex $sex = Sex::Female, array $profile = [], string $city = 'Casablanca'): User
{
    $donor = User::factory()->create(['city' => $city]);
    DonorProfile::factory()->create(['user_id' => $donor->id, 'blood_group' => BloodGroup::OPositive, 'sex' => $sex] + $profile);

    if ($lastDonation !== null) {
        Donation::factory()->create(['user_id' => $donor->id, 'blood_group' => BloodGroup::OPositive, 'donated_at' => $lastDonation]);
    }

    return $donor;
}

beforeEach(function () {
    $this->center = Center::factory()->create(['name' => 'Centre de Casablanca', 'city' => 'Casablanca']);
    // Femme ayant donné il y a 3 semaines : délai de 84 jours, donc non éligible pendant encore ~63 jours
    $this->pausedDonor = pauseDonor(now()->subWeeks(3)->toDateString());
});

// --- Réservation bloquée pendant la pause ---

test('un donneur en pause ne peut pas réserver, même un créneau lointain', function () {
    $farSlot = Slot::factory()->create(['center_id' => $this->center->id, 'starts_at' => now()->addDays(100)->setTime(9, 30), 'ends_at' => now()->addDays(100)->setTime(10, 0)]);
    Sanctum::actingAs($this->pausedDonor);

    $this->postJson('/api/appointments', ['slot_id' => $farSlot->id])
        ->assertUnprocessable()
        ->assertJsonPath('errors.slot_id.0', 'Vous n\'êtes pas encore éligible au don. Prochain don possible le '
            .now()->subWeeks(3)->startOfDay()->addDays(84)->format('d/m/Y').'.');

    expect(Appointment::count())->toBe(0);
});

test('un donneur en pause ne peut pas participer à une campagne', function () {
    $campaign = Campaign::create([
        'center_id' => $this->center->id, 'title' => 'Collecte de fin d\'année', 'location' => 'Casablanca',
        'starts_on' => now()->toDateString(), 'ends_on' => now()->addDays(3)->toDateString(),
    ]);
    $slot = Slot::factory()->create(['center_id' => $this->center->id, 'campaign_id' => $campaign->id]);
    Sanctum::actingAs($this->pausedDonor);

    $this->postJson('/api/appointments', ['slot_id' => $slot->id])->assertUnprocessable();

    expect(Appointment::count())->toBe(0);
});

test('la pause terminée, le donneur réserve comme d\'habitude', function () {
    Sanctum::actingAs($this->pausedDonor);

    // 84 jours après le don d'il y a 3 semaines : il reste 63 jours
    $this->travel(64)->days();
    $slot = Slot::factory()->create(['center_id' => $this->center->id]);

    $this->postJson('/api/appointments', ['slot_id' => $slot->id])->assertCreated();
});

test('GET /slots indique si le donneur peut réserver', function () {
    Slot::factory()->create(['center_id' => $this->center->id]);

    Sanctum::actingAs($this->pausedDonor);
    $this->getJson('/api/slots')
        ->assertOk()
        ->assertJsonPath('meta.can_book', false)
        ->assertJsonPath('meta.next_possible_date', now()->subWeeks(3)->startOfDay()->addDays(84)->toDateString());

    Sanctum::actingAs(pauseDonor(now()->subMonths(6)->toDateString()));
    $this->getJson('/api/slots')
        ->assertOk()
        ->assertJsonPath('meta.can_book', true)
        ->assertJsonPath('meta.next_possible_date', null);
});

test('/my/eligibility donne la raison de la pause', function () {
    Sanctum::actingAs($this->pausedDonor);
    $this->getJson('/api/my/eligibility')->assertOk()->assertJsonPath('eligible', false)->assertJsonPath('reason', 'delai');

    Sanctum::actingAs(pauseDonor(now()->subMonths(6)->toDateString()));
    $this->getJson('/api/my/eligibility')->assertOk()->assertJsonPath('eligible', true)->assertJsonPath('reason', null);
});

// --- Message « passez le mot » ---

function publishNeed(string $group = 'O+'): BloodRequest
{
    Sanctum::actingAs(User::factory()->manager(test()->center)->create());
    test()->postJson('/api/needs', ['blood_group' => $group, 'quantity' => 5, 'urgency' => '24h'])->assertCreated();

    return BloodRequest::latest('id')->firstOrFail();
}

test('un donneur en pause du même groupe reçoit un message pour prévenir ses proches', function () {
    $need = publishNeed();

    $relay = Notification::where('user_id', $this->pausedDonor->id)->sole();
    expect($relay->type)->toBe(NotificationType::NeedRelay)
        ->and($relay->blood_request_id)->toBe($need->id)
        ->and($relay->message)->toContain('prévenez vos proches')
        ->and($relay->message)->toContain(now()->subWeeks(3)->startOfDay()->addDays(84)->format('d/m/Y'));
});

test('le message de relais ne compte pas dans notified_count', function () {
    $eligible = pauseDonor(now()->subMonths(6)->toDateString(), Sex::Male);
    $need = publishNeed();

    expect($need->notified_count)->toBe(1)
        ->and(Notification::where('user_id', $eligible->id)->sole()->type)->toBe(NotificationType::NeedAlert);
});

test('pas de message de relais : autre groupe, autre ville, alertes coupées, jamais donné, trop âgé', function () {
    $otherGroup = User::factory()->create(['city' => 'Casablanca']);
    DonorProfile::factory()->create(['user_id' => $otherGroup->id, 'blood_group' => BloodGroup::APositive, 'sex' => Sex::Female]);
    Donation::factory()->create(['user_id' => $otherGroup->id, 'donated_at' => now()->subWeeks(3)->toDateString()]);

    $others = [
        $otherGroup,
        pauseDonor(now()->subWeeks(3)->toDateString(), city: 'Rabat'),
        pauseDonor(now()->subWeeks(3)->toDateString(), profile: ['alerts_enabled' => false]),
        pauseDonor(null),
        pauseDonor(now()->subWeeks(3)->toDateString(), profile: ['birth_date' => now()->subYears(70)->toDateString()]),
    ];

    publishNeed();

    expect(Notification::whereIn('user_id', collect($others)->pluck('id'))->exists())->toBeFalse();
});

test('un donneur qui sera éligible avant la date limite reçoit l\'alerte, pas le relais', function () {
    // Dernier don il y a 83 jours (femme, délai 84) : éligible demain, donc avant la date limite de 24 h
    $soon = pauseDonor(now()->subDays(83)->toDateString());

    publishNeed();

    expect(Notification::where('user_id', $soon->id)->sole()->type)->toBe(NotificationType::NeedAlert);
});

test('relancer l\'envoi ne crée pas de doublon de relais', function () {
    $need = publishNeed();

    NotifyEligibleDonors::dispatchSync($need);

    expect(Notification::where('user_id', $this->pausedDonor->id)->count())->toBe(1);
});

test('le message de relais apparaît dans la cloche du donneur en pause', function () {
    publishNeed();

    Sanctum::actingAs($this->pausedDonor);
    $this->getJson('/api/my/notifications')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.type', 'relais_besoin')
        ->assertJsonPath('data.0.blood_request.blood_group', 'O+')
        ->assertJsonPath('meta.unread_count', 1);
});
