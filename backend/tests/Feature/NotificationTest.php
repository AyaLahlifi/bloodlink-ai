<?php

use App\Enums\BloodGroup;
use App\Enums\NotificationType;
use App\Enums\Sex;
use App\Models\BloodRequest;
use App\Models\Center;
use App\Models\Donation;
use App\Models\DonorProfile;
use App\Models\Notification;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

/**
 * Crée une alerte de besoin pour un donneur (comme le ferait le job de US12).
 */
function needAlert(User $donor, ?BloodRequest $need = null, array $attributes = []): Notification
{
    $need ??= BloodRequest::factory()->create();

    return Notification::create([
        'user_id' => $donor->id,
        'type' => NotificationType::NeedAlert,
        'message' => "Besoin urgent de sang {$need->blood_group->value}.",
        'blood_request_id' => $need->id,
    ] + $attributes);
}

test('un donneur voit ses notifications, non lues d\'abord, avec la demande liée', function () {
    $donor = User::factory()->create();
    $other = User::factory()->create();

    $old = needAlert($donor, attributes: ['read_at' => now()->subDay()]);
    $old->forceFill(['created_at' => now()->subDays(2)])->save();
    $unread = needAlert($donor);
    needAlert($other); // pas la sienne

    Sanctum::actingAs($donor);

    $this->getJson('/api/my/notifications')
        ->assertOk()
        ->assertJsonCount(2, 'data')
        ->assertJsonPath('data.0.id', $unread->id)
        ->assertJsonPath('data.0.read_at', null)
        ->assertJsonPath('data.1.id', $old->id)
        ->assertJsonPath('meta.unread_count', 1)
        ->assertJsonPath('meta.total', 2)
        ->assertJsonStructure([
            'data' => [[
                'id', 'type', 'message', 'read_at', 'created_at', 'appointment',
                'blood_request' => ['id', 'blood_group', 'urgency', 'city', 'deadline_at', 'status', 'center' => ['id', 'name', 'city']],
            ]],
            'meta' => ['current_page', 'last_page', 'total', 'unread_count'],
        ]);
});

test('l\'alerte créée par la publication d\'une demande apparaît dans la cloche du donneur', function () {
    $center = Center::factory()->create(['city' => 'Casablanca']);
    $donor = User::factory()->create(['city' => 'Casablanca']);
    DonorProfile::factory()->create(['user_id' => $donor->id, 'blood_group' => BloodGroup::OPositive, 'sex' => Sex::Male]);
    Donation::factory()->create(['user_id' => $donor->id, 'donated_at' => now()->subMonths(4)->toDateString()]);

    Sanctum::actingAs(User::factory()->manager($center)->create());
    $this->postJson('/api/needs', ['blood_group' => 'O+', 'quantity' => 3, 'urgency' => '24h'])->assertCreated();

    Sanctum::actingAs($donor);
    $this->getJson('/api/my/notifications')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.type', 'alerte_besoin')
        ->assertJsonPath('data.0.blood_request.blood_group', 'O+')
        ->assertJsonPath('meta.unread_count', 1);
});

test('un donneur marque une notification comme lue', function () {
    $this->freezeTime();
    $donor = User::factory()->create();
    $alert = needAlert($donor);
    Sanctum::actingAs($donor);

    $this->patchJson("/api/my/notifications/{$alert->id}/read")->assertNoContent();
    expect($alert->refresh()->read_at->timestamp)->toBe(now()->timestamp);

    // Une deuxième lecture ne change pas la date de la première
    $this->travel(1)->hour();
    $this->patchJson("/api/my/notifications/{$alert->id}/read")->assertNoContent();
    expect($alert->refresh()->read_at->timestamp)->toBe(now()->subHour()->timestamp);

    $this->getJson('/api/my/notifications')->assertJsonPath('meta.unread_count', 0);
});

test('un donneur ne peut pas lire la notification d\'un autre', function () {
    $alert = needAlert(User::factory()->create());
    Sanctum::actingAs(User::factory()->create());

    $this->patchJson("/api/my/notifications/{$alert->id}/read")->assertNotFound();
    expect($alert->refresh()->read_at)->toBeNull();
});

test('tout marquer comme lu ne touche que ses propres notifications', function () {
    $donor = User::factory()->create();
    $other = User::factory()->create();
    needAlert($donor);
    needAlert($donor);
    $othersAlert = needAlert($other);
    Sanctum::actingAs($donor);

    $this->patchJson('/api/my/notifications/read-all')->assertNoContent();

    expect($donor->notifications()->whereNull('read_at')->count())->toBe(0)
        ->and($othersAlert->refresh()->read_at)->toBeNull();
});

test('les notifications sont réservées aux donneurs connectés', function () {
    $this->getJson('/api/my/notifications')->assertUnauthorized();

    Sanctum::actingAs(User::factory()->manager()->create());
    $this->getJson('/api/my/notifications')->assertForbidden();
});