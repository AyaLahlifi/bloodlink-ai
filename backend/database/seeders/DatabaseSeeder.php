<?php

namespace Database\Seeders;

use App\Enums\AppointmentStatus;
use App\Enums\BloodGroup;
use App\Enums\BloodRequestStatus;
use App\Enums\DonationStatus;
use App\Enums\NotificationType;
use App\Enums\Sex;
use App\Enums\Urgency;
use App\Jobs\NotifyEligibleDonors;
use App\Models\Appointment;
use App\Models\BloodRequest;
use App\Models\Campaign;
use App\Models\Center;
use App\Models\Donation;
use App\Models\DonorProfile;
use App\Models\Notification;
use App\Models\Slot;
use App\Models\Stock;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Données de démonstration (fictives) : 6 centres, leur personnel, 40 donneurs,
 * stocks, demandes, 30 jours d'historique pour les 8 groupes, campagnes, créneaux,
 * rendez-vous, dons et notifications.
 *
 * Les données des maquettes sont gardées à l'identique (Casablanca, Rabat et les comptes
 * sofia@, hamid@, leila@, amine@, salma@, youssef@, nora@, karim@, admin@).
 * Tous les comptes ont le mot de passe « password ».
 * Les dates sont calculées par rapport à aujourd'hui : relancer
 * `php artisan migrate:fresh --seed` puis `php artisan forecasts:generate` avant une démo.
 */
class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /** Demande moyenne (poches par jour) d'un centre de référence, par groupe. */
    private const BASE_DEMAND = [
        'O+' => 5.0, 'A+' => 3.0, 'B+' => 2.0, 'O-' => 1.5,
        'A-' => 1.0, 'AB+' => 1.0, 'B-' => 0.7, 'AB-' => 0.4,
    ];

    /** Variation selon le jour de la semaine (forme du graphique). */
    private const WEEK_WAVE = [0.7, 1.0, 1.2, 0.9, 1.1, 1.4, 0.8];

    /** @var array<int, int> nombre de RDV actifs par créneau (pour ne jamais dépasser la capacité) */
    private array $booked = [];

    public function run(): void
    {
        // Une seule transaction : beaucoup plus rapide (environ 1 500 lignes), et tout ou rien en cas d'erreur
        DB::transaction(fn () => $this->seedDemo());
    }

    private function seedDemo(): void
    {
        // ------------------------------------------------------------------
        // 1. Centres : les 2 des maquettes + 4 nouveaux
        // ------------------------------------------------------------------
        $casablanca = $this->center('Centre de Casablanca', 'Casablanca', 'Boulevard Zerktouni, Casablanca');
        $rabat = $this->center('Centre de Rabat', 'Rabat', 'Avenue Hassan II, Rabat');
        $marrakech = $this->center('Centre de Marrakech', 'Marrakech', 'Avenue Mohammed VI, Marrakech');
        $fes = $this->center('Centre de Fès', 'Fès', 'Boulevard Allal El Fassi, Fès');
        $tanger = $this->center('Centre de Tanger', 'Tanger', 'Avenue Pasteur, Tanger');
        $agadir = $this->center('Centre d\'Agadir', 'Agadir', 'Avenue Hassan Ier, Agadir');

        /** @var array<string, Center> $centers */
        $centers = [
            'Casablanca' => $casablanca, 'Rabat' => $rabat, 'Marrakech' => $marrakech,
            'Fès' => $fes, 'Tanger' => $tanger, 'Agadir' => $agadir,
        ];

        // ------------------------------------------------------------------
        // 2. Personnel : un responsable et un personnel médical par centre
        // ------------------------------------------------------------------
        User::factory()->admin()->create([
            'name' => 'Admin BloodLink', 'email' => 'admin@bloodlink.test', 'phone' => '0600000001',
        ]);
        $sofia = $this->staff('manager', $casablanca, 'Sofia Bennani', 'sofia@bloodlink.test', '0600000002');
        $hamid = $this->staff('manager', $rabat, 'Hamid Tazi', 'hamid@bloodlink.test', '0600000003');
        $leila = $this->staff('medicalStaff', $casablanca, 'Leila Idrissi', 'leila@bloodlink.test', '0600000004');

        $managers = [
            'Casablanca' => $sofia,
            'Rabat' => $hamid,
            'Marrakech' => $this->staff('manager', $marrakech, 'Omar Berrada', 'omar@bloodlink.test', '0600000005'),
            'Fès' => $this->staff('manager', $fes, 'Khadija Benjelloun', 'khadija@bloodlink.test', '0600000006'),
            'Tanger' => $this->staff('manager', $tanger, 'Rachid Amrani', 'rachid@bloodlink.test', '0600000007'),
            'Agadir' => $this->staff('manager', $agadir, 'Hajar Idrissi', 'hajar@bloodlink.test', '0600000008'),
        ];
        $medicalStaff = [
            'Casablanca' => $leila,
            'Rabat' => $this->staff('medicalStaff', $rabat, 'Samir Kabbaj', 'samir@bloodlink.test', '0600000009'),
            'Marrakech' => $this->staff('medicalStaff', $marrakech, 'Imane Kettani', 'imane@bloodlink.test', '0600000010'),
            'Fès' => $this->staff('medicalStaff', $fes, 'Mehdi Sqalli', 'mehdi@bloodlink.test', '0600000011'),
            'Tanger' => $this->staff('medicalStaff', $tanger, 'Zineb Tahiri', 'zineb@bloodlink.test', '0600000012'),
            'Agadir' => $this->staff('medicalStaff', $agadir, 'Ayoub Lahlou', 'ayoub@bloodlink.test', '0600000013'),
        ];

        // ------------------------------------------------------------------
        // 3. Donneurs des maquettes : un cas par ligne du tableau d'éligibilité (US12)
        // ------------------------------------------------------------------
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

        // ------------------------------------------------------------------
        // 4. 35 nouveaux donneurs, avec 4 profils de dons :
        //    ancien (éligible) · recent (pas encore éligible) · jamais (1er don) · fidele (3 dons)
        // ------------------------------------------------------------------
        $newDonors = [
            // [prénom, nom, ville, groupe, sexe, naissance, profil]
            ['Hiba', 'Ziani', 'Casablanca', 'O-', 'F', '1996-04-11', 'ancien'],
            ['Anas', 'Cherkaoui', 'Casablanca', 'O+', 'M', '1992-09-03', 'fidele'],
            ['Meryem', 'Lazrak', 'Casablanca', 'A-', 'F', '1999-12-19', 'recent'],
            ['Hamza', 'Bouzid', 'Casablanca', 'B+', 'M', '1987-06-25', 'ancien'],
            ['Kenza', 'Raji', 'Casablanca', 'AB-', 'F', '2002-02-08', 'jamais'],
            ['Ilyas', 'Naciri', 'Casablanca', 'O-', 'M', '1994-10-30', 'fidele'],
            ['Sara', 'Mouline', 'Casablanca', 'A+', 'F', '1991-01-17', 'ancien'],
            ['Reda', 'Filali', 'Casablanca', 'B-', 'M', '1985-08-05', 'recent'],
            ['Yasmine', 'Hajji', 'Rabat', 'O+', 'F', '1997-03-22', 'ancien'],
            ['Othmane', 'Alami', 'Rabat', 'A-', 'M', '1989-11-14', 'fidele'],
            ['Salim', 'Rhazi', 'Rabat', 'O+', 'M', '1993-05-28', 'recent'],
            ['Ghita', 'Sbai', 'Rabat', 'B+', 'F', '2000-07-09', 'jamais'],
            ['Driss', 'Mekouar', 'Rabat', 'O-', 'M', '1984-12-02', 'ancien'],
            ['Lina', 'Benkirane', 'Rabat', 'AB+', 'F', '1998-09-16', 'ancien'],
            ['Mohamed', 'Ait Ali', 'Marrakech', 'O-', 'M', '1990-02-27', 'fidele'],
            ['Fatima', 'Ouahbi', 'Marrakech', 'O+', 'F', '1995-06-13', 'ancien'],
            ['Adil', 'Boukili', 'Marrakech', 'A+', 'M', '1986-04-04', 'recent'],
            ['Salma', 'Ezzahi', 'Marrakech', 'O-', 'F', '2001-10-21', 'ancien'],
            ['Hicham', 'Lamrani', 'Marrakech', 'B+', 'M', '1992-01-07', 'jamais'],
            ['Asmae', 'Toumi', 'Marrakech', 'AB+', 'F', '1997-08-29', 'ancien'],
            ['Badr', 'Squalli', 'Fès', 'A+', 'M', '1991-03-15', 'ancien'],
            ['Houda', 'Fassi Fihri', 'Fès', 'AB-', 'F', '1994-07-24', 'fidele'],
            ['Nabil', 'Tazi', 'Fès', 'O+', 'M', '1988-12-11', 'recent'],
            ['Chaimae', 'Kadiri', 'Fès', 'B-', 'F', '2002-05-02', 'jamais'],
            ['Walid', 'Berrada', 'Fès', 'AB-', 'M', '1996-11-26', 'ancien'],
            ['Soukaina', 'Amrani', 'Tanger', 'A+', 'F', '1993-09-08', 'ancien'],
            ['Tarik', 'Bennis', 'Tanger', 'O+', 'M', '1990-04-19', 'fidele'],
            ['Rim', 'Bakkali', 'Tanger', 'A-', 'F', '1999-01-31', 'recent'],
            ['Ismail', 'Ghazi', 'Tanger', 'A+', 'M', '1987-10-12', 'ancien'],
            ['Najat', 'Haddad', 'Tanger', 'O-', 'F', '1985-06-06', 'jamais'],
            ['Zakaria', 'Oufkir', 'Agadir', 'O+', 'M', '1994-02-18', 'ancien'],
            ['Malak', 'Idrissi', 'Agadir', 'O+', 'F', '2000-12-23', 'fidele'],
            ['Younes', 'Akhannouch', 'Agadir', 'O-', 'M', '1989-07-01', 'ancien'],
            ['Btissam', 'Chakir', 'Agadir', 'B+', 'F', '1997-05-10', 'recent'],
            ['Ayman', 'Belhaj', 'Agadir', 'O-', 'M', '1992-08-27', 'jamais'],
        ];

        /** @var list<array{user: User, center: Center, profile: string}> $donors */
        $donors = [];
        foreach ($newDonors as $index => [$first, $last, $city, $group, $sex, $birth, $profile]) {
            $email = strtolower(str_replace(' ', '', $first)).'.'.strtolower(str_replace(' ', '', $last)).'@bloodlink.test';
            $user = $this->donor("{$first} {$last}", $email, $city, BloodGroup::from($group), Sex::from($sex), $birth, sprintf('06%08d', 20000000 + $index));
            $center = $centers[$city];
            $validator = $medicalStaff[$city];

            match ($profile) {
                'ancien' => $this->honoredDonation($user, $center, $validator, now()->subMonths(4 + $index % 5)),
                'recent' => $this->honoredDonation($user, $center, $validator, now()->subWeeks(2 + $index % 3)),
                'fidele' => [
                    $this->donation($user, $center, $validator, now()->subMonths(14)),
                    $this->donation($user, $center, $validator, now()->subMonths(9)),
                    $this->honoredDonation($user, $center, $validator, now()->subMonths(4)),
                ],
                'jamais' => null,
            };

            $donors[] = ['user' => $user, 'center' => $center, 'profile' => $profile];
        }

        // ------------------------------------------------------------------
        // 5. Stocks : [quantité, seuil] (Casablanca et Rabat identiques aux maquettes)
        // ------------------------------------------------------------------
        $this->stocks($casablanca, [
            'O+' => [24, 20], 'O-' => [6, 10], 'A+' => [18, 15], 'A-' => [9, 10],
            'B+' => [21, 12], 'B-' => [18, 10], 'AB+' => [50, 20], 'AB-' => [36, 15],
        ]);
        $this->stocks($rabat, [
            'O+' => [30, 20], 'O-' => [12, 10], 'A+' => [22, 15], 'A-' => [4, 10],
            'B+' => [16, 12], 'B-' => [11, 10], 'AB+' => [14, 8], 'AB-' => [9, 8],
        ]);
        $this->stocks($marrakech, [
            'O+' => [28, 20], 'O-' => [5, 10], 'A+' => [17, 15], 'A-' => [8, 10],
            'B+' => [14, 12], 'B-' => [9, 8], 'AB+' => [12, 8], 'AB-' => [6, 6],
        ]);
        $this->stocks($fes, [
            'O+' => [15, 20], 'O-' => [11, 10], 'A+' => [20, 15], 'A-' => [10, 8],
            'B+' => [8, 12], 'B-' => [7, 6], 'AB+' => [10, 8], 'AB-' => [3, 5],
        ]);
        $this->stocks($tanger, [
            'O+' => [35, 20], 'O-' => [9, 10], 'A+' => [12, 15], 'A-' => [8, 8],
            'B+' => [18, 12], 'B-' => [5, 6], 'AB+' => [9, 8], 'AB-' => [7, 5],
        ]);
        $this->stocks($agadir, [
            'O+' => [10, 20], 'O-' => [4, 10], 'A+' => [16, 15], 'A-' => [7, 8],
            'B+' => [13, 12], 'B-' => [6, 6], 'AB+' => [8, 8], 'AB-' => [4, 5],
        ]);

        // ------------------------------------------------------------------
        // 6. Demandes ouvertes : les 3 des maquettes + 7 dans les autres villes
        // ------------------------------------------------------------------
        $openOPositive = $this->request($casablanca, $sofia, BloodGroup::OPositive, 5, Urgency::Hours24, now()->subHours(2));
        $openNeeds = [
            $openOPositive,
            $this->request($rabat, $hamid, BloodGroup::ANegative, 3, Urgency::Hours48, now()->subHours(5)),
            $this->request($casablanca, $sofia, BloodGroup::BPositive, 4, Urgency::Hours72, now()->subHours(8)),
            $this->request($casablanca, $sofia, BloodGroup::ONegative, 3, Urgency::Hours24, now()->subHour()),
            $this->request($rabat, $hamid, BloodGroup::OPositive, 6, Urgency::Hours48, now()->subHours(10)),
            $this->request($marrakech, $managers['Marrakech'], BloodGroup::ONegative, 4, Urgency::Hours24, now()->subHours(3)),
            $this->request($fes, $managers['Fès'], BloodGroup::AbNegative, 2, Urgency::Hours72, now()->subHours(20)),
            $this->request($tanger, $managers['Tanger'], BloodGroup::APositive, 5, Urgency::Hours48, now()->subHours(6)),
            $this->request($agadir, $managers['Agadir'], BloodGroup::OPositive, 8, Urgency::Hours24, now()->subHours(4)),
            $this->request($agadir, $managers['Agadir'], BloodGroup::ONegative, 3, Urgency::Hours48, now()->subHours(12)),
        ];

        // ------------------------------------------------------------------
        // 7. 30 jours de demandes clôturées : historique des graphiques et des prévisions
        //    (Casablanca O+ garde la série des maquettes ; les autres sont calculées)
        // ------------------------------------------------------------------
        $dailyQuantities = [4, 6, 5, 7, 6, 8, 5, 4, 6, 7, 5, 6, 8, 7, 5, 6, 4, 7, 6, 8, 7, 5, 6, 7, 8, 5, 7, 6, 9, 8];
        foreach ($dailyQuantities as $index => $quantity) {
            $this->closedRequest($casablanca, $sofia, BloodGroup::OPositive, $quantity, count($dailyQuantities) - $index);
        }

        $centerFactor = ['Casablanca' => 1.0, 'Rabat' => 0.8, 'Marrakech' => 0.7, 'Fès' => 0.6, 'Tanger' => 0.6, 'Agadir' => 0.5];
        $centerIndex = 0;
        foreach ($centers as $city => $center) {
            $groupIndex = 0;
            foreach (self::BASE_DEMAND as $group => $base) {
                if ($city === 'Casablanca' && $group === 'O+') {
                    $groupIndex++;

                    continue; // déjà créé ci-dessus
                }
                for ($daysAgo = 30; $daysAgo >= 1; $daysAgo--) {
                    $mean = $base * $centerFactor[$city] * self::WEEK_WAVE[($daysAgo + $groupIndex + $centerIndex) % 7];
                    // Arrondi « en escalier » déterministe : la moyenne est respectée, même pour les petits groupes
                    $quantity = (int) floor($mean + (($daysAgo * 7 + $groupIndex * 3 + $centerIndex) % 10) / 10);
                    if ($quantity > 0) {
                        $this->closedRequest($center, $managers[$city], BloodGroup::from($group), $quantity, $daysAgo);
                    }
                }
                $groupIndex++;
            }
            $centerIndex++;
        }

        // ------------------------------------------------------------------
        // 8. Campagnes : en cours, à venir et passées
        // ------------------------------------------------------------------
        $campaigns = [
            // Maquettes : à venir à Casablanca (6 créneaux) et en cours à Rabat (sans créneau : écran « Pas encore de créneau »)
            [$casablanca, 'Collecte solidaire à l\'université', 'Campus UM6SS, Casablanca', 5, 6, true],
            [$rabat, 'Semaine du don au centre-ville', 'Place Bab El Had, Rabat', -1, 2, false],
            [$marrakech, 'Collecte au campus Cadi Ayyad', 'Université Cadi Ayyad, Marrakech', 8, 9, true],
            [$fes, 'Journée du don à la médina', 'Place Batha, Fès', -1, 2, true],
            [$agadir, 'Don de sang sur la corniche', 'Corniche d\'Agadir', 12, 13, true],
            // Passées : visibles seulement dans l'espace du responsable
            [$tanger, 'Collecte du port de Tanger', 'Port de Tanger Ville', -25, -24, false],
            [$casablanca, 'Collecte de la rentrée', 'Faculté de médecine, Casablanca', -40, -38, false],
        ];

        /** @var array<int, array<string, Campaign>> $campaignDays centre => [date => campagne] */
        $campaignDays = [];
        foreach ($campaigns as [$center, $title, $location, $from, $to, $withSlots]) {
            $campaign = Campaign::create([
                'center_id' => $center->id,
                'title' => $title,
                'location' => $location,
                'starts_on' => now()->addDays($from)->toDateString(),
                'ends_on' => now()->addDays($to)->toDateString(),
            ]);
            if ($withSlots) {
                for ($day = max($from, 0); $day <= $to; $day++) {
                    $campaignDays[$center->id][now()->addDays($day)->toDateString()] = $campaign;
                }
            }
        }

        // ------------------------------------------------------------------
        // 9. Créneaux des 14 prochains jours dans chaque centre :
        //    matin (9h30, 10h, 10h30) et après-midi (14h30, 15h, 15h30).
        //    Les jours de campagne : seulement les 3 créneaux du matin de la campagne (10 places).
        // ------------------------------------------------------------------
        /** @var array<int, list<Slot>> $openSlots créneaux à venir (demain et après), par centre */
        $openSlots = [];
        $todaySlots = [];
        foreach ($centers as $center) {
            $openSlots[$center->id] = [];
            for ($day = 0; $day < 14; $day++) {
                $date = now()->addDays($day);
                $campaign = $campaignDays[$center->id][$date->toDateString()] ?? null;

                $slots = $campaign !== null
                    ? $this->daySlots($center, $date, [[9, 30], [10, 0], [10, 30]], 10, $campaign)
                    : $this->daySlots($center, $date, [[9, 30], [10, 0], [10, 30], [14, 30], [15, 0], [15, 30]]);

                if ($day === 0) {
                    $todaySlots[$center->id] = $slots;
                } else {
                    array_push($openSlots[$center->id], ...$slots);
                }
            }
        }

        // ------------------------------------------------------------------
        // 10. Rendez-vous
        // ------------------------------------------------------------------
        // Maquettes : RDV du jour d'Amine (lié à la demande O+) et de Youssef
        $this->appointment($amine, $todaySlots[$casablanca->id][0], AppointmentStatus::Confirmed, $openOPositive, now()->subHour());
        $this->appointment($youssef, $todaySlots[$casablanca->id][2], AppointmentStatus::Pending, null, now()->subMinutes(30));

        // Donneurs éligibles des nouveaux profils : un RDV actif chacun (jamais deux)
        $cursor = [];
        foreach ($donors as $index => ['user' => $user, 'center' => $center, 'profile' => $profile]) {
            if ($profile === 'recent') {
                continue; // pas encore éligibles : c'est le cas « non éligible » de la démo
            }

            // Lien avec une demande ouverte de la même ville et du même groupe (compte dans « réservations », N3)
            $need = collect($openNeeds)->first(fn (BloodRequest $need) => $need->center_id === $center->id
                && $need->blood_group === $user->donorProfile->blood_group);

            // 1 donneur sur 3 vient aujourd'hui (tableau de bord), les autres dans les jours suivants
            if ($index % 3 === 0) {
                $slot = $this->freeSlot($todaySlots[$center->id], 0);
            } else {
                $cursor[$center->id] = ($cursor[$center->id] ?? 0) + 2;
                $slot = $this->freeSlot($openSlots[$center->id], $cursor[$center->id]);
            }

            $status = $index % 4 === 1 ? AppointmentStatus::Pending : AppointmentStatus::Confirmed;
            $this->appointment($user, $slot, $status, $need, now()->subHours(1 + $index));
        }

        // Quelques RDV annulés (ne comptent ni dans les places ni dans les réservations)
        foreach ([$donors[2], $donors[10], $donors[16], $donors[27]] as ['user' => $user, 'center' => $center]) {
            $slot = $this->freeSlot($openSlots[$center->id], 6);
            Appointment::create([
                'user_id' => $user->id,
                'slot_id' => $slot->id,
                'status' => AppointmentStatus::Cancelled,
                'reserved_at' => now()->subDays(2),
            ]);
        }

        // ------------------------------------------------------------------
        // 11. Notifications : alertes envoyées aux donneurs éligibles (US12),
        //     confirmations de RDV, et une partie déjà lue
        // ------------------------------------------------------------------
        foreach ($openNeeds as $need) {
            NotifyEligibleDonors::dispatchSync($need);
        }

        Appointment::with('slot.center')
            ->where('status', AppointmentStatus::Confirmed)
            ->whereHas('slot', fn ($query) => $query->where('starts_at', '>=', today()))
            ->get()
            ->each(fn (Appointment $appointment) => Notification::create([
                'user_id' => $appointment->user_id,
                'appointment_id' => $appointment->id,
                'type' => NotificationType::AppointmentConfirmation,
                'message' => sprintf(
                    'Votre rendez-vous du %s au %s est confirmé.',
                    $appointment->slot->starts_at->format('d/m/Y à H:i'),
                    $appointment->slot->center->name,
                ),
            ]));

        // Une notification sur deux est déjà lue (sauf pour Amine : la cloche de la démo reste « non lue »)
        Notification::where('user_id', '!=', $amine->id)
            ->whereRaw('id % 2 = 0')
            ->update(['read_at' => now()->subHours(3)]);
    }

    private function center(string $name, string $city, string $address): Center
    {
        return Center::create(['name' => $name, 'city' => $city, 'address' => $address]);
    }

    /**
     * @param  'manager'|'medicalStaff'  $role
     */
    private function staff(string $role, Center $center, string $name, string $email, string $phone): User
    {
        return User::factory()->{$role}($center)->create([
            'name' => $name,
            'email' => $email,
            'phone' => $phone,
            'city' => $center->city,
        ]);
    }

    private function donor(string $name, string $email, string $city, BloodGroup $group, Sex $sex, string $birthDate, ?string $phone = null): User
    {
        $user = User::factory()->create(array_filter([
            'name' => $name,
            'email' => $email,
            'city' => $city,
            'phone' => $phone,
        ]));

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

    private function donation(User $donor, Center $center, ?User $validator, CarbonInterface $date, ?Appointment $appointment = null): Donation
    {
        return Donation::create([
            'user_id' => $donor->id,
            'center_id' => $center->id,
            'appointment_id' => $appointment?->id,
            'validated_by' => $validator?->id,
            'blood_group' => $donor->donorProfile->blood_group,
            'volume_ml' => 450,
            'status' => DonationStatus::Validated,
            'donated_at' => $date->toDateString(),
        ]);
    }

    /**
     * Don passé avec son rendez-vous « honoré » : il apparaît dans « Mes rendez-vous » et « Mes dons ».
     */
    private function honoredDonation(User $donor, Center $center, User $validator, CarbonInterface $date): Donation
    {
        [$slot] = $this->daySlots($center, $date, [[10, 0]]);
        $appointment = Appointment::create([
            'user_id' => $donor->id,
            'slot_id' => $slot->id,
            'status' => AppointmentStatus::Honored,
            'reserved_at' => $date->copy()->subDays(3),
        ]);

        return $this->donation($donor, $center, $validator, $date, $appointment);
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

    /** Demande passée et clôturée (une sur sept a expiré sans être satisfaite). */
    private function closedRequest(Center $center, User $manager, BloodGroup $group, int $quantity, int $daysAgo): void
    {
        $this->request(
            $center, $manager, $group, $quantity, Urgency::Hours24,
            now()->subDays($daysAgo)->setTime(9, 0),
            $daysAgo % 7 === 0 ? BloodRequestStatus::Expired : BloodRequestStatus::Fulfilled,
        );
    }

    /**
     * Créneaux de 30 minutes aux heures données.
     *
     * @param  list<array{0: int, 1: int}>  $times  [[heure, minute], ...]
     * @return list<Slot>
     */
    private function daySlots(Center $center, CarbonInterface $day, array $times, int $capacity = 4, ?Campaign $campaign = null): array
    {
        $slots = [];

        foreach ($times as [$hour, $minute]) {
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

    /**
     * Premier créneau qui a encore de la place, à partir de la position $from.
     *
     * @param  list<Slot>  $slots
     */
    private function freeSlot(array $slots, int $from): Slot
    {
        $count = count($slots);
        for ($i = 0; $i < $count; $i++) {
            $slot = $slots[($from + $i) % $count];
            if (($this->booked[$slot->id] ?? 0) < $slot->capacity) {
                return $slot;
            }
        }

        return $slots[$from % $count];
    }

    private function appointment(User $donor, Slot $slot, AppointmentStatus $status, ?BloodRequest $need, CarbonInterface $reservedAt): Appointment
    {
        $this->booked[$slot->id] = ($this->booked[$slot->id] ?? 0) + 1;

        return Appointment::create([
            'user_id' => $donor->id,
            'slot_id' => $slot->id,
            'blood_request_id' => $need?->id,
            'status' => $status,
            'reserved_at' => $reservedAt,
        ]);
    }
}
