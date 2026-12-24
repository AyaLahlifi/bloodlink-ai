<?php

use App\Enums\AppointmentStatus;
use App\Enums\BloodGroup;
use App\Enums\BloodRequestStatus;
use App\Enums\NotificationType;
use App\Enums\Role;
use App\Models\Appointment;
use App\Models\BloodRequest;
use App\Models\Campaign;
use App\Models\Center;
use App\Models\Notification;
use App\Models\Slot;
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

test('le seeder garde les données des maquettes', function () {
    $this->seed(DatabaseSeeder::class);

    $casablanca = Center::where('city', 'Casablanca')->firstOrFail();
    $stocks = $casablanca->stocks->mapWithKeys(
        fn (Stock $stock) => [$stock->blood_group->value => [$stock->quantity, $stock->threshold]]
    );

    expect($stocks['O+'])->toBe([24, 20])
        ->and($stocks['O-'])->toBe([6, 10])
        ->and($casablanca->stocks->sum('quantity'))->toBe(182)
        ->and(Campaign::where('title', 'Collecte solidaire à l\'université')->firstOrFail()->slots()->count())->toBe(6)
        ->and(Campaign::where('title', 'Semaine du don au centre-ville')->firstOrFail()->slots()->count())->toBe(0);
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

test('le seeder remplit les 6 centres de façon cohérente', function () {
    $this->seed(DatabaseSeeder::class);

    // 6 centres, chacun avec ses 8 stocks, un responsable et un personnel médical
    expect(Center::count())->toBe(6)
        ->and(Stock::count())->toBe(48)
        ->and(User::where('role', Role::Manager)->count())->toBe(6)
        ->and(User::where('role', Role::MedicalStaff)->count())->toBe(6)
        ->and(User::where('role', Role::Donor)->count())->toBe(40)
        ->and(User::whereIn('role', [Role::Manager, Role::MedicalStaff])->whereNull('center_id')->count())->toBe(0)
        ->and(BloodRequest::where('status', BloodRequestStatus::Open)->count())->toBe(10);

    // Historique sur 30 jours pour les 8 groupes de chaque centre (graphiques et prévisions)
    foreach (Center::all() as $center) {
        expect(BloodRequest::where('center_id', $center->id)
            ->where('status', '!=', BloodRequestStatus::Open)
            ->distinct()->count('blood_group'))->toBe(8);
    }

    // Jamais plus de RDV actifs que de places, et jamais deux RDV à venir pour un même donneur
    Slot::withCount('activeAppointments')->get()
        ->each(fn (Slot $slot) => expect($slot->active_appointments_count)->toBeLessThanOrEqual($slot->capacity));

    $upcoming = Appointment::whereIn('status', [AppointmentStatus::Pending, AppointmentStatus::Confirmed])
        ->whereHas('slot', fn ($query) => $query->where('starts_at', '>=', today()))
        ->get();
    expect($upcoming->count())->toBe($upcoming->unique('user_id')->count());

    // Les donneurs éligibles ont été alertés de la demande O+ de Casablanca (dont Amine)
    $need = BloodRequest::where('status', BloodRequestStatus::Open)
        ->where('city', 'Casablanca')->where('blood_group', BloodGroup::OPositive)->firstOrFail();
    $amine = User::where('email', 'amine@bloodlink.test')->firstOrFail();

    expect($need->notified_count)->toBeGreaterThan(0)
        ->and(Notification::where('user_id', $amine->id)->where('blood_request_id', $need->id)->exists())->toBeTrue()
        ->and($need->appointments()->where('user_id', $amine->id)->exists())->toBeTrue();
});
