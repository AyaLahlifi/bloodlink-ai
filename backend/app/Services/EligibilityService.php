<?php

namespace App\Services;

use App\Enums\Role;
use App\Models\BloodRequest;
use App\Models\User;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;

/**
 * Règles d'éligibilité au don (US12). Les valeurs viennent de config/bloodlink.php.
 * Ces règles sont fixes : l'IA n'intervient jamais ici.
 */
class EligibilityService
{
    /**
     * Donneurs à alerter pour une demande publiée : les 7 conditions de
     * docs/eligibilite-notifications.md, dont « pas encore alerté pour cette demande ».
     *
     * @return Builder<User>
     */
    public function eligibleDonorsFor(BloodRequest $need): Builder
    {
        return $this->eligibleDonors($need->blood_group->value, $need->city, $need->deadline_at)
            ->whereDoesntHave('notifications', fn (Builder $query) => $query->where('blood_request_id', $need->id)); // 7
    }

    /**
     * Même règle pour une demande pas encore publiée (compteur « X donneurs seront alertés »).
     *
     * @return Builder<User>
     */
    public function eligibleDonors(string $bloodGroup, ?string $city, CarbonInterface $deadline): Builder
    {
        $rules = config('bloodlink.eligibility');
        $deadline = CarbonImmutable::instance($deadline);

        $groups = $this->matchingGroups($bloodGroup);

        return User::query()
            ->where('role', Role::Donor)                                                       // 1
            ->whereHas('donorProfile', fn (Builder $profile) => $profile
                ->where('alerts_enabled', true)                                                // 1
                ->whereIn('blood_group', $groups)                                              // 3
                ->where('birth_date', '<=', $deadline->subYears($rules['min_age'])->toDateString())       // 5
                ->where('birth_date', '>', $deadline->subYears($rules['max_age'] + 1)->toDateString()))
            ->whereHas('donations')                                                            // 2
            ->where(function (Builder $query) use ($rules, $deadline) {                        // 4
                // Aucun don plus récent que (date limite - délai), délai selon le sexe
                foreach ($rules['min_days_between_donations'] as $sex => $days) {
                    $limit = $deadline->subDays($days)->toDateString();
                    $query->orWhere(fn (Builder $bySex) => $bySex
                        ->whereHas('donorProfile', fn (Builder $profile) => $profile->where('sex', $sex))
                        ->whereDoesntHave('donations', fn (Builder $donation) => $donation->where('donated_at', '>', $limit)));
                }
            })
            ->when($rules['same_city_only'] && $city, fn (Builder $query) => $query->where('city', $city)); // 6
    }

    /**
     * Donneurs à qui demander de « passer le mot » pour une demande publiée : même groupe (et même
     * ville si l'option est activée), alertes activées, âge requis, déjà donnés, mais PAS encore
     * éligibles aujourd'hui (délai depuis le dernier don). Ceux qui seront éligibles avant la date
     * limite reçoivent déjà l'alerte normale (eligibleDonorsFor) : on les exclut ici, et on exclut
     * aussi quiconque a déjà une notification pour cette demande.
     *
     * @return Builder<User>
     */
    public function relayDonorsFor(BloodRequest $need): Builder
    {
        $rules = config('bloodlink.eligibility');
        $today = CarbonImmutable::now();

        return User::query()
            ->where('role', Role::Donor)
            ->whereHas('donorProfile', fn (Builder $profile) => $profile
                ->where('alerts_enabled', true)
                ->whereIn('blood_group', $this->matchingGroups($need->blood_group->value))
                ->where('birth_date', '<=', $today->subYears($rules['min_age'])->toDateString())
                ->where('birth_date', '>', $today->subYears($rules['max_age'] + 1)->toDateString()))
            ->whereHas('donations')
            ->where(function (Builder $query) use ($rules, $today) {
                // Non éligible aujourd'hui : un don plus récent que (aujourd'hui - délai), délai selon le sexe
                foreach ($rules['min_days_between_donations'] as $sex => $days) {
                    $limit = $today->subDays($days)->toDateString();
                    $query->orWhere(fn (Builder $bySex) => $bySex
                        ->whereHas('donorProfile', fn (Builder $profile) => $profile->where('sex', $sex))
                        ->whereHas('donations', fn (Builder $donation) => $donation->where('donated_at', '>', $limit)));
                }
            })
            ->when($rules['same_city_only'] && $need->city, fn (Builder $query) => $query->where('city', $need->city))
            ->whereDoesntHave('notifications', fn (Builder $query) => $query->where('blood_request_id', $need->id));
    }

    /**
     * Groupes sanguins des donneurs qui peuvent répondre à une demande de ce groupe
     * (même groupe, ou table de compatibilité selon config).
     *
     * @return array<int, string>
     */
    private function matchingGroups(string $bloodGroup): array
    {
        $rules = config('bloodlink.eligibility');

        return $rules['matching'] === 'compatible'
            ? $rules['compatible_donors'][$bloodGroup]
            : [$bloodGroup];
    }

    /**
     * Date à partir de laquelle le donneur peut redonner (null s'il n'a jamais donné).
     */
    public function nextPossibleDate(User $donor): ?CarbonImmutable
    {
        $lastDonation = $donor->donations()->max('donated_at');
        $sex = $donor->donorProfile?->sex;

        if ($lastDonation === null || $sex === null) {
            return null;
        }

        $days = config('bloodlink.eligibility.min_days_between_donations')[$sex->value];

        return CarbonImmutable::parse($lastDonation)->startOfDay()->addDays($days);
    }

    /**
     * Le donneur peut-il donner à cette date ? (âge + délai depuis le dernier don)
     * Réutilisé par la réservation de créneau (US6). Un premier don est autorisé.
     */
    public function isEligible(User $donor, CarbonInterface $date): bool
    {
        return $this->ineligibilityReason($donor, $date) === null;
    }

    /**
     * Pourquoi le donneur ne peut pas donner à cette date : null s'il le peut,
     * 'delai' (dernier don trop récent : voir nextPossibleDate), 'age' ou 'profil' (pas de profil donneur).
     */
    public function ineligibilityReason(User $donor, CarbonInterface $date): ?string
    {
        $profile = $donor->donorProfile;

        if ($donor->role !== Role::Donor || $profile === null) {
            return 'profil';
        }

        $age = (int) $profile->birth_date->diffInYears($date);
        if ($age < config('bloodlink.eligibility.min_age') || $age > config('bloodlink.eligibility.max_age')) {
            return 'age';
        }

        $next = $this->nextPossibleDate($donor);

        return $next === null || $next->lessThanOrEqualTo($date) ? null : 'delai';
    }
}
