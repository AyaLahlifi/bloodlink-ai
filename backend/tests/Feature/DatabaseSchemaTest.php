<?php

use App\Enums\BloodGroup;
use App\Enums\BloodRequestStatus;
use App\Enums\NotificationType;
use App\Enums\Role;
use App\Models\BloodRequest;
use App\Models\Center;
use App\Models\Notification;
use App\Models\Stock;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Database\UniqueConstraintViolationException;

test('un centre ne peut avoir qu\'un seul stock par groupe sanguin', function () {
    $center = Center::factory()->create();
    Stock::factory()->for($center)->create(['blood_group' => BloodGroup::OPositive]);

    expect(fn () => Stock::factory()->for($center)->create(['blood_group' => BloodGroup::OPositive]))
        ->toThrow(UniqueConstraintViolationException::class);
});

test('un donneur ne peut recevoir qu\'une seule alerte par demande', function () {
    $donor = User::factory()->create();
    $request = BloodRequest::factory()->create();
    $alert = [
        'user_id' => $donor->id,
        'blood_request_id' => $request->id,
        'type' => NotificationType::NeedAlert,
        'message' => 'Besoin urgent O+',
    ];
    Notification::create($alert);

    expect(fn () => Notification::create($alert))
        ->toThrow(UniqueConstraintViolationException::class);
});

test('le rôle et le groupe sanguin sont lus comme des enums', function () {
    $manager = User::factory()->manager()->create();
    $stock = Stock::factory()->create(['blood_group' => 'AB-']);

    expect($manager->fresh()->role)->toBe(Role::Manager)
        ->and($manager->center)->not->toBeNull()
        ->and($stock->fresh()->blood_group)->toBe(BloodGroup::AbNegative);
});

test('le seeder crée les données des maquettes', function () {
    $this->seed(DatabaseSeeder::class);

    $casablanca = Center::where('city', 'Casablanca')->firstOrFail();
    $stocks = $casablanca->stocks->mapWithKeys(
        fn (Stock $stock) => [$stock->blood_group->value => [$stock->quantity, $stock->threshold]]
    );

    expect($stocks['O+'])->toBe([24, 20])
        ->and($stocks['O-'])->toBe([6, 10])
        ->and($casablanca->stocks->sum('quantity'))->toBe(182)
        ->and(BloodRequest::where('status', BloodRequestStatus::Open)->count())->toBe(3)
        ->and(BloodRequest::where('status', '!=', BloodRequestStatus::Open)->count())->toBe(30)
        ->and(User::where('role', Role::Donor)->count())->toBe(5);
});

test('le seeder couvre les cas d\'éligibilité de la démo', function () {
    $this->seed(DatabaseSeeder::class);

    $lastDonation = fn (string $email) => User::where('email', $email)->firstOrFail()->donations()->max('donated_at');

    expect($lastDonation('nora@bloodlink.test'))->toBeNull()
        ->and($lastDonation('amine@bloodlink.test'))->toStartWith(now()->subMonths(4)->toDateString())
        ->and($lastDonation('salma@bloodlink.test'))->toStartWith(now()->subWeeks(3)->toDateString())
        ->and(User::where('email', 'karim@bloodlink.test')->value('city'))->toBe('Rabat')
        ->and(User::where('email', 'youssef@bloodlink.test')->firstOrFail()->donorProfile->blood_group)->toBe(BloodGroup::APositive);
});
