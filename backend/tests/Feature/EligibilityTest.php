<?php

use App\Enums\BloodGroup;
use App\Enums\NotificationType;
use App\Enums\Sex;
use App\Jobs\NotifyEligibleDonors;
use App\Models\BloodRequest;
use App\Models\Center;
use App\Models\Donation;
use App\Models\DonorProfile;
use App\Models\Notification;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

/**
 * Crée un donneur avec son profil et, si $lastDonation est donné, un don à cette date.
 */
function makeDonor(string $city, BloodGroup $group, Sex $sex, ?string $lastDonation, array $profile = []): User
{
    $donor = User::factory()->create(['city' => $city]);
    DonorProfile::factory()->create(['user_id' => $donor->id, 'blood_group' => $group, 'sex' => $sex] + $profile);

    if ($lastDonation !== null) {
        Donation::factory()->create(['user_id' => $donor->id, 'blood_group' => $group, 'donated_at' => $lastDonation]);
    }

    return $donor;
}

beforeEach(function () {
    $this->center = Center::factory()->create(['name' => 'Centre de Casablanca', 'city' => 'Casablanca']);
    $this->manager = User::factory()->manager($this->center)->create();

    // Les 5 donneurs du tableau de docs/eligibilite-notifications.md
    $this->amine = makeDonor('Casablanca', BloodGroup::OPositive, Sex::Male, now()->subMonths(4)->toDateString());
    $this->salma = makeDonor('Casablanca', BloodGroup::OPositive, Sex::Female, now()->subWeeks(3)->toDateString());
    $this->youssef = makeDonor('Casablanca', BloodGroup::APositive, Sex::Male, now()->subMonths(6)->toDateString());
    $this->nora = makeDonor('Casablanca', BloodGroup::OPositive, Sex::Female, null);
    $this->karim = makeDonor('Rabat', BloodGroup::OPositive, Sex::Male, now()->subMonths(5)->toDateString());
});

function publishOPositive(): \Illuminate\Testing\TestResponse
{
    return test()->postJson('/api/needs', ['blood_group' => 'O+', 'quantity' => 5, 'urgency' => '24h']);
}

test('publier une demande O+ à Casablanca alerte uniquement Amine', function () {
    Sanctum::actingAs($this->manager);

    publishOPositive()->assertCreated()->assertJsonPath('notified_count', 1);

    $alert = Notification::where('type', NotificationType::NeedAlert)->sole();
    expect($alert->user_id)->toBe($this->amine->id)
        ->and($alert->type)->toBe(NotificationType::NeedAlert)
        ->and($alert->message)->toContain('O+')->toContain('Centre de Casablanca');
});

test('Salma n\'est pas alertée : dernier don trop récent', function () {
    Sanctum::actingAs($this->manager);
    publishOPositive();
    expect(Notification::where('user_id', $this->salma->id)->where('type', NotificationType::NeedAlert)->exists())->toBeFalse();
});

test('Youssef n\'est pas alerté : mauvais groupe', function () {
    Sanctum::actingAs($this->manager);
    publishOPositive();
    expect(Notification::where('user_id', $this->youssef->id)->exists())->toBeFalse();
});

test('Nora n\'est pas alertée : elle n\'a jamais donné', function () {
    Sanctum::actingAs($this->manager);
    publishOPositive();
    expect(Notification::where('user_id', $this->nora->id)->exists())->toBeFalse();
});

test('Karim n\'est pas alerté : autre ville', function () {
    Sanctum::actingAs($this->manager);
    publishOPositive();
    expect(Notification::where('user_id', $this->karim->id)->exists())->toBeFalse();
});

test('un donneur qui a désactivé les alertes ou qui est trop âgé n\'est pas alerté', function () {
    $noAlerts = makeDonor('Casablanca', BloodGroup::OPositive, Sex::Male, now()->subMonths(4)->toDateString(), ['alerts_enabled' => false]);
    $tooOld = makeDonor('Casablanca', BloodGroup::OPositive, Sex::Male, now()->subMonths(4)->toDateString(), ['birth_date' => now()->subYears(70)->toDateString()]);
    Sanctum::actingAs($this->manager);

    publishOPositive();

    expect(Notification::whereIn('user_id', [$noAlerts->id, $tooOld->id])->exists())->toBeFalse();
});

test('relancer l\'envoi ne crée pas de doublon', function () {
    Sanctum::actingAs($this->manager);
    publishOPositive();
    $need = BloodRequest::sole();

    NotifyEligibleDonors::dispatchSync($need);

    // 1 alerte (Amine) + 1 message de relais (Salma) ; notified_count ne compte que les alertes
    expect(Notification::count())->toBe(2)
        ->and(Notification::where('type', NotificationType::NeedAlert)->count())->toBe(1)
        ->and($need->refresh()->notified_count)->toBe(1);
});

test('le responsable voit combien de donneurs seront alertés avant de publier', function () {
    Sanctum::actingAs($this->manager);

    $this->getJson('/api/needs/eligible-donors/count?blood_group='.urlencode('O+'))
        ->assertOk()
        ->assertExactJson(['count' => 1]);

    $this->getJson('/api/needs/eligible-donors/count?blood_group='.urlencode('O+').'&city=Rabat')
        ->assertOk()
        ->assertExactJson(['count' => 1]);

    $this->getJson('/api/needs/eligible-donors/count')->assertUnprocessable();
});

test('un donneur ne peut pas utiliser le compteur', function () {
    Sanctum::actingAs($this->amine);
    $this->getJson('/api/needs/eligible-donors/count?blood_group='.urlencode('O+'))->assertForbidden();
});

test('un donneur voit son éligibilité et la date de son prochain don possible', function () {
    $this->freezeTime();

    Sanctum::actingAs($this->amine);
    $this->getJson('/api/my/eligibility')
        ->assertOk()
        ->assertJsonPath('eligible', true);

    Sanctum::actingAs($this->salma);
    $this->getJson('/api/my/eligibility')
        ->assertOk()
        ->assertJsonPath('eligible', false)
        ->assertJsonPath('next_possible_date', now()->subWeeks(3)->addDays(84)->toDateString())
        ->assertJsonPath('last_donation_at', now()->subWeeks(3)->toDateString());

    Sanctum::actingAs($this->nora);
    $this->getJson('/api/my/eligibility')
        ->assertOk()
        ->assertJsonPath('eligible', true)
        ->assertJsonPath('next_possible_date', null);
});