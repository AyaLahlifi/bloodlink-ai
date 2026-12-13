<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use App\Models\Center;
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