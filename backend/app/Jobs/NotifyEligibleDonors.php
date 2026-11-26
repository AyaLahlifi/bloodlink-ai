<?php

namespace App\Jobs;

use App\Enums\NotificationType;
use App\Models\BloodRequest;
use App\Models\Notification;
use App\Services\EligibilityService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

/**
 * Crée une alerte « alerte_besoin » pour chaque donneur éligible à une demande (US12),
 * puis met à jour notified_count. Relancer le job ne crée pas de doublon.
 */
class NotifyEligibleDonors implements ShouldQueue
{
    use Queueable;

    public function __construct(public BloodRequest $need) {}

    public function handle(EligibilityService $eligibility): void
    {
        $need = $this->need->loadMissing('center');

        $message = sprintf(
            'Besoin urgent de sang %s au %s (%s) avant le %s. Vous êtes éligible : réservez un créneau.',
            $need->blood_group->value,
            $need->center->name,
            $need->city,
            $need->deadline_at->format('d/m/Y à H:i'),
        );

        $eligibility->eligibleDonorsFor($need)
            ->select('users.id')
            ->chunkById(200, function ($donors) use ($need, $message) {
                foreach ($donors as $donor) {
                    Notification::firstOrCreate(
                        ['user_id' => $donor->id, 'blood_request_id' => $need->id],
                        ['type' => NotificationType::NeedAlert, 'message' => $message],
                    );
                }
            });

        $need->update([
            'notified_count' => $need->notifications()->where('type', NotificationType::NeedAlert)->count(),
        ]);
    }
}