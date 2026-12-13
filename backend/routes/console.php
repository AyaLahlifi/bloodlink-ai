<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use App\Enums\AppointmentStatus;
use App\Enums\BloodRequestStatus;
use App\Enums\NotificationType;
use App\Models\Appointment;
use App\Models\BloodRequest;
use App\Models\Center;
use App\Models\Notification;
use App\Services\ForecastService;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');


// Prévisions TimesFM et risques de pénurie (US11) : php artisan forecasts:generate
Artisan::command('forecasts:generate {--center= : id d\'un seul centre}', function (ForecastService $forecasts) {
    $centers = Center::query()
        ->when($this->option('center'), fn ($query, $id) => $query->whereKey($id))
        ->get();

    foreach ($centers as $center) {
        $result = $forecasts->generateForCenter($center);
        $risks = array_keys(array_filter($result['groups'], fn (array $group) => $group['risk']));
        $this->info("{$center->name} : prévisions {$result['source']}, risques de pénurie : ".($risks ? implode(', ', $risks) : 'aucun'));
    }
})->purpose('Calcule les prévisions de demande (TimesFM) et les risques de pénurie');

// Chaque matin à 6 h (nécessite « php artisan schedule:work » ou une tâche planifiée)
Schedule::command('forecasts:generate')->dailyAt('06:00');

// Chaque nuit : supprime de la base les jetons de connexion expirés depuis plus de 24 h
Schedule::command('sanctum:prune-expired --hours=24')->daily();


// Demandes dont la date limite est passée : « ouverte » → « expiree » (php artisan needs:expire)
// Elles étaient déjà cachées des listes ; le statut en base devient exact (historique, statistiques).
Artisan::command('needs:expire', function () {
    $expired = BloodRequest::where('status', BloodRequestStatus::Open)
        ->where('deadline_at', '<=', now())
        ->update(['status' => BloodRequestStatus::Expired]);

    $this->info("{$expired} demande(s) passée(s) au statut « expirée ».");
})->purpose('Passe en « expirée » les demandes ouvertes dont la date limite est passée');

// Rappel la veille aux donneurs qui ont un rendez-vous demain (php artisan appointments:remind)
Artisan::command('appointments:remind', function () {
    $appointments = Appointment::with('slot.center')
        ->whereIn('status', [AppointmentStatus::Pending, AppointmentStatus::Confirmed])
        ->whereHas('slot', fn ($query) => $query->whereBetween('starts_at', [today()->addDay(), today()->addDay()->endOfDay()]))
        // Un seul rappel par rendez-vous, même si la commande est relancée
        ->whereDoesntHave('notifications', fn ($query) => $query->where('type', NotificationType::AppointmentReminder))
        ->get();

    foreach ($appointments as $appointment) {
        $pending = $appointment->status === AppointmentStatus::Pending ? ' (en attente de confirmation par le centre)' : '';

        Notification::create([
            'user_id' => $appointment->user_id,
            'appointment_id' => $appointment->id,
            'type' => NotificationType::AppointmentReminder,
            'message' => sprintf(
                'Rappel : votre rendez-vous de demain à %s au %s%s. Pensez à bien manger et à vous hydrater avant le don.',
                $appointment->slot->starts_at->format('H:i'),
                $appointment->slot->center->name,
                $pending,
            ),
        ]);
    }

    $this->info(count($appointments).' rappel(s) de rendez-vous envoyé(s).');
})->purpose('Envoie un rappel aux donneurs qui ont un rendez-vous demain');

// Toutes les heures : expiration des demandes ; chaque jour à 18 h : rappels pour le lendemain
Schedule::command('needs:expire')->hourly();
Schedule::command('appointments:remind')->dailyAt('18:00');
