<?php

namespace Database\Seeders;

use App\Enums\AppointmentStatus;
use App\Enums\BloodGroup;
use App\Enums\BloodRequestStatus;
use App\Enums\DonationStatus;
use App\Enums\Sex;
use App\Enums\Urgency;
use App\Models\Appointment;
use App\Models\BloodRequest;
use App\Models\Campaign;
use App\Models\Center;
use App\Models\Donation;
use App\Models\DonorProfile;
use App\Models\Slot;
use App\Models\Stock;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

/**
 * Données de démonstration (fictives), identiques aux maquettes.
 * Tous les comptes ont le mot de passe « password ».
 * Les dates sont calculées par rapport à aujourd'hui : relancer
 * `php artisan migrate:fresh --seed` avant une démo.
 */
class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        $casablanca = Center::create([
            'name' => 'Centre de Casablanca',
            'city' => 'Casablanca',
            'address' => 'Boulevard Zerktouni, Casablanca',
        ]);
        $rabat = Center::create([
            'name' => 'Centre de Rabat',
            'city' => 'Rabat',
            'address' => 'Avenue Hassan II, Rabat',
        ]);

        // --- Comptes du personnel ---
        User::factory()->admin()->create([
            'name' => 'Admin BloodLink',
            'email' => 'admin@bloodlink.test',
            'phone' => '0600000001',
        ]);
        $sofia = User::factory()->manager($casablanca)->create([
            'name' => 'Sofia Bennani',
            'email' => 'sofia@bloodlink.test',
            'phone' => '0600000002',
        ]);
        $hamid = User::factory()->manager($rabat)->create([
            'name' => 'Hamid Tazi',
            'email' => 'hamid@bloodlink.test',
            'phone' => '0600000003',
            'city' => 'Rabat',
        ]);
        $leila = User::factory()->medicalStaff($casablanca)->create([
            'name' => 'Leila Idrissi',
            'email' => 'leila@bloodlink.test',
            'phone' => '0600000004',
        ]);

        // --- Donneurs : un cas par ligne du tableau d'éligibilité (US12) ---
        $amine = $this->donor('Amine El Mansouri', 'amine@bloodlink.test', 'Casablanca', BloodGroup::OPositive, Sex::Male, '1995-03-14');
        $salma = $this->donor('Salma Benali', 'salma@bloodlink.test', 'Casablanca', BloodGroup::OPositive, Sex::Female, '1998-07-02');
        $youssef = $this->donor('Youssef Alaoui', 'youssef@bloodlink.test', 'Casablanca', BloodGroup::APositive, Sex::Male, '1990-11-23');
        $this->donor('Nora Chraibi', 'nora@bloodlink.test', 'Casablanca', BloodGroup::OPositive, Sex::Female, '2001-01-30');
        $karim = $this->donor('Karim Fassi', 'karim@bloodlink.test', 'Rabat', BloodGroup::OPositive, Sex::Male, '1988-05-09');

        // Nora n'a volontairement aucun don
        $this->donation($amine, $casablanca, $leila, now()->subMonths(4));
        $this->donation($salma, $casablanca, $leila, now()->subWeeks(3));
        $this->donation($youssef, $casablanca, $leila, now()->subMonths(6));
        $this->donation($karim, $rabat, null, now()->subMonths(5));

        // --- Stocks : [quantité, seuil] ---
        $this->stocks($casablanca, [
            'O+' => [24, 20], 'O-' => [6, 10], 'A+' => [18, 15], 'A-' => [9, 10],
            'B+' => [21, 12], 'B-' => [18, 10], 'AB+' => [50, 20], 'AB-' => [36, 15],
        ]);
        $this->stocks($rabat, [
            'O+' => [30, 20], 'O-' => [12, 10], 'A+' => [22, 15], 'A-' => [4, 10],
            'B+' => [16, 12], 'B-' => [11, 10], 'AB+' => [14, 8], 'AB-' => [9, 8],
        ]);

        // --- 3 demandes ouvertes (page d'accueil) ---
        $openOPositive = $this->request($casablanca, $sofia, BloodGroup::OPositive, 5, Urgency::Hours24, now()->subHours(2));
        $this->request($rabat, $hamid, BloodGroup::ANegative, 3, Urgency::Hours48, now()->subHours(5));
        $this->request($casablanca, $sofia, BloodGroup::BPositive, 4, Urgency::Hours72, now()->subHours(8));

        // --- 30 jours de demandes O+ clôturées (historique du graphique et des prévisions) ---
        $dailyQuantities = [4, 6, 5, 7, 6, 8, 5, 4, 6, 7, 5, 6, 8, 7, 5, 6, 4, 7, 6, 8, 7, 5, 6, 7, 8, 5, 7, 6, 9, 8];
        foreach ($dailyQuantities as $index => $quantity) {
            $daysAgo = count($dailyQuantities) - $index;
            $this->request(
                $casablanca, $sofia, BloodGroup::OPositive, $quantity, Urgency::Hours24,
                now()->subDays($daysAgo)->setTime(9, 0),
                $daysAgo % 7 === 0 ? BloodRequestStatus::Expired : BloodRequestStatus::Fulfilled,
            );
        }

        // --- Créneaux : aujourd'hui et les 3 prochains jours à Casablanca, 2 jours à Rabat ---
        $todaySlots = $this->daySlots($casablanca, now());
        foreach ([1, 2, 3] as $days) {
            $this->daySlots($casablanca, now()->addDays($days));
        }
        foreach ([1, 2] as $days) {
            $this->daySlots($rabat, now()->addDays($days));
        }

        // --- Une campagne à venir, avec ses créneaux ---
        $campaign = Campaign::create([
            'center_id' => $casablanca->id,
            'title' => 'Collecte solidaire à l\'université',
            'location' => 'Campus UM6SS, Casablanca',
            'starts_on' => now()->addDays(5)->toDateString(),
            'ends_on' => now()->addDays(6)->toDateString(),
        ]);
        foreach ([5, 6] as $days) {
            $this->daySlots($casablanca, now()->addDays($days), $campaign, 10);
        }

                // --- Une campagne EN COURS à Rabat (badge « En cours » sur la page /campagnes) ---
        Campaign::create([
            'center_id' => $rabat->id,
            'title' => 'Semaine du don au centre-ville',
            'location' => 'Place Bab El Had, Rabat',
            'starts_on' => now()->subDay()->toDateString(),
            'ends_on' => now()->addDays(2)->toDateString(),
        ]);


        // --- Rendez-vous du jour (tableau de bord) ---
        Appointment::create([
            'user_id' => $amine->id,
            'slot_id' => $todaySlots[0]->id,
            'blood_request_id' => $openOPositive->id,
            'status' => AppointmentStatus::Confirmed,
            'reserved_at' => now()->subHour(),
        ]);
        Appointment::create([
            'user_id' => $youssef->id,
            'slot_id' => $todaySlots[2]->id,
            'status' => AppointmentStatus::Pending,
            'reserved_at' => now()->subMinutes(30),
        ]);
    }

    private function donor(string $name, string $email, string $city, BloodGroup $group, Sex $sex, string $birthDate): User
    {
        $user = User::factory()->create([
            'name' => $name,
            'email' => $email,
            'city' => $city,
        ]);

        DonorProfile::create([
            'user_id' => $user->id,
            'blood_group' => $group,
            'sex' => $sex,
            'birth_date' => $birthDate,
            'availability' => 'Matin en semaine',
            'alerts_enabled' => true,
        ]);

        return $user;
    }

    private function donation(User $donor, Center $center, ?User $validator, CarbonInterface $date): void
    {
        Donation::create([
            'user_id' => $donor->id,
            'center_id' => $center->id,
            'validated_by' => $validator?->id,
            'blood_group' => $donor->donorProfile->blood_group,
            'volume_ml' => 450,
            'status' => DonationStatus::Validated,
            'donated_at' => $date->toDateString(),
        ]);
    }

    /**
     * @param  array<string, array{0: int, 1: int}>  $levels  groupe => [quantité, seuil]
     */
    private function stocks(Center $center, array $levels): void
    {
        foreach ($levels as $group => [$quantity, $threshold]) {
            Stock::create([
                'center_id' => $center->id,
                'blood_group' => BloodGroup::from($group),
                'quantity' => $quantity,
                'threshold' => $threshold,
            ]);
        }
    }

    private function request(
        Center $center,
        User $manager,
        BloodGroup $group,
        int $quantity,
        Urgency $urgency,
        CarbonInterface $requestedAt,
        BloodRequestStatus $status = BloodRequestStatus::Open,
    ): BloodRequest {
        return BloodRequest::create([
            'center_id' => $center->id,
            'created_by' => $manager->id,
            'blood_group' => $group,
            'quantity' => $quantity,
            'urgency' => $urgency,
            'city' => $center->city,
            'message' => "Le centre de {$center->city} recherche {$quantity} poches {$group->value} sous {$urgency->hours()} h.",
            'status' => $status,
            'requested_at' => $requestedAt,
            'deadline_at' => $requestedAt->copy()->addHours($urgency->hours()),
        ]);
    }

    /**
     * Trois créneaux de 30 minutes le matin : 09:30, 10:00 et 10:30.
     *
     * @return list<Slot>
     */
    private function daySlots(Center $center, CarbonInterface $day, ?Campaign $campaign = null, int $capacity = 4): array
    {
        $slots = [];

        foreach ([[9, 30], [10, 0], [10, 30]] as [$hour, $minute]) {
            $startsAt = $day->copy()->setTime($hour, $minute);

            $slots[] = Slot::create([
                'center_id' => $center->id,
                'campaign_id' => $campaign?->id,
                'starts_at' => $startsAt,
                'ends_at' => $startsAt->copy()->addMinutes(30),
                'capacity' => $capacity,
            ]);
        }

        return $slots;
    }
}
