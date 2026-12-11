<?php

use App\Models\Campaign;
use App\Models\Center;
use App\Models\Slot;
use Laravel\Sanctum\Sanctum;

// bookingDonor() vient de AppointmentTest.php (Pest charge tous les fichiers de tests)

beforeEach(function () {
    // Toujours 10 h : les créneaux « aujourd'hui à 15 h » sont à venir
    $this->travelTo(today()->setTime(10, 0));
    $this->center = Center::factory()->create(['city' => 'Casablanca']);
    $this->campaign = Campaign::create([
        'center_id' => $this->center->id,
        'title' => 'Collecte à la Faculté',
        'location' => 'Faculté de médecine, Casablanca',
        'starts_on' => today()->addDays(20)->toDateString(),
        'ends_on' => today()->addDays(22)->toDateString(),
    ]);

    $this->slotOn = fn (int $days, ?Campaign $campaign = null, int $hour = 9) => Slot::factory()->create([
        'center_id' => $this->center->id,
        'campaign_id' => $campaign?->id,
        'starts_at' => today()->addDays($days)->setTime($hour, 0),
        'ends_at' => today()->addDays($days)->setTime($hour + 1, 0),
    ]);
});

test('« Participer » : seulement les créneaux de la campagne, même au-delà de 14 jours', function () {
    $first = ($this->slotOn)(20, $this->campaign);
    $last = ($this->slotOn)(22, $this->campaign, 15);
    ($this->slotOn)(3);                                  // créneau ordinaire du centre
    $other = Campaign::create([
        'center_id' => $this->center->id, 'title' => 'Autre', 'location' => 'Ailleurs',
        'starts_on' => today()->addDays(20)->toDateString(), 'ends_on' => today()->addDays(21)->toDateString(),
    ]);
    ($this->slotOn)(20, $other, 11);                     // autre campagne
    Sanctum::actingAs(bookingDonor());

    $this->getJson("/api/slots?campaign_id={$this->campaign->id}")
        ->assertOk()
        ->assertJsonCount(2)
        ->assertJsonPath('0.id', $first->id)
        ->assertJsonPath('0.campaign.title', 'Collecte à la Faculté')
        ->assertJsonPath('1.id', $last->id);
});

test('sans filtre, la fenêtre reste de 14 jours', function () {
    ($this->slotOn)(20, $this->campaign);
    $soon = ($this->slotOn)(3);
    Sanctum::actingAs(bookingDonor());

    $this->getJson('/api/slots')
        ->assertJsonCount(1)
        ->assertJsonPath('0.id', $soon->id);
});

test('une campagne sans créneau à venir renvoie une liste vide', function () {
    Sanctum::actingAs(bookingDonor());

    $this->getJson("/api/slots?campaign_id={$this->campaign->id}")
        ->assertOk()
        ->assertJsonCount(0);
});

test('une campagne inconnue est refusée', function () {
    Sanctum::actingAs(bookingDonor());

    $this->getJson('/api/slots?campaign_id=999999')->assertJsonValidationErrors('campaign_id');
});

test('un créneau de la campagne se réserve normalement', function () {
    $slot = ($this->slotOn)(20, $this->campaign);
    Sanctum::actingAs(bookingDonor());

    $this->postJson('/api/appointments', ['slot_id' => $slot->id])
        ->assertCreated()
        ->assertJsonPath('slot.campaign.title', 'Collecte à la Faculté');
});