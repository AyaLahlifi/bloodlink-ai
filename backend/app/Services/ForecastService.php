<?php

namespace App\Services;

use App\Enums\AiSuggestionStatus;
use App\Enums\AiSuggestionType;
use App\Enums\BloodGroup;
use App\Enums\Urgency;
use App\Models\AiSuggestion;
use App\Models\BloodRequest;
use App\Models\Center;
use App\Models\DemandForecast;
use App\Models\Stock;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use UnexpectedValueException;

/**
 * Prévisions de la demande en sang (US11).
 *
 * 1. Calcule, pour chaque groupe, les poches demandées par jour (table blood_requests).
 * 2. Envoie ces séries au service Python TimesFM (forecast-service) : uniquement des nombres.
 * 3. Si le service ne répond pas, se replie sur une moyenne mobile : le site continue de marcher.
 * 4. Enregistre les prévisions (demand_forecasts) et crée une suggestion « risque de pénurie »
 *    quand la demande prévue dépasse le stock. Le responsable valide ou rejette.
 */
class ForecastService
{
    /** Jours d'historique envoyés au modèle. */
    public const HISTORY_DAYS = 60;

    /** Jours prévus. */
    public const HORIZON = 3;

    /** Jours utilisés par la moyenne mobile de repli. */
    public const FALLBACK_WINDOW = 7;

    public const SOURCE_TIMESFM = 'timesfm';

    public const SOURCE_FALLBACK = 'moyenne_mobile';

    /**
     * Poches demandées par jour (date de la demande) sur les $days derniers jours, aujourd'hui compris.
     * Les jours sans demande valent 0. Regroupement en PHP : même résultat sur MySQL et SQLite.
     *
     * @return list<array{date: string, quantity: int}>
     */
    public function dailyHistory(int $centerId, BloodGroup $group, int $days): array
    {
        $from = today()->subDays($days - 1);

        $perDay = BloodRequest::where('center_id', $centerId)
            ->where('blood_group', $group)
            ->where('requested_at', '>=', $from)
            ->get(['quantity', 'requested_at'])
            ->groupBy(fn (BloodRequest $need) => $need->requested_at->toDateString())
            ->map->sum('quantity');

        return collect(range(0, $days - 1))
            ->map(function (int $offset) use ($from, $perDay) {
                $date = $from->copy()->addDays($offset)->toDateString();

                return ['date' => $date, 'quantity' => (int) ($perDay[$date] ?? 0)];
            })
            ->all();
    }

    /**
     * Calcule et enregistre les prévisions des 8 groupes d'un centre, puis signale les risques de pénurie.
     *
     * @return array{source: string, groups: array<string, array{forecast: list<float>, risk: bool}>}
     */
    public function generateForCenter(Center $center): array
    {
        // Seuls les groupes qui ont eu des demandes sont envoyés au modèle
        $series = [];
        foreach (BloodGroup::cases() as $group) {
            $quantities = array_column($this->dailyHistory($center->id, $group, self::HISTORY_DAYS), 'quantity');
            if (array_sum($quantities) > 0) {
                $series[$group->value] = $quantities;
            }
        }

        [$source, $predictions] = $this->predict($series);

        $stocks = Stock::where('center_id', $center->id)->get()->keyBy(fn (Stock $stock) => $stock->blood_group->value);
        $zeros = array_fill(0, self::HORIZON, 0.0);
        $generatedAt = now();
        $summary = [];

        foreach (BloodGroup::cases() as $group) {
            $prediction = $predictions[$group->value] ?? ['forecast' => $zeros, 'upper' => $zeros];

            $rows = [];
            foreach ($prediction['forecast'] as $offset => $value) {
                // Une ligne par centre, groupe et jour : recalculer remplace l'ancienne prévision
                $rows[] = DemandForecast::updateOrCreate(
                    ['center_id' => $center->id, 'blood_group' => $group, 'target_date' => today()->addDays($offset + 1)],
                    ['predicted_quantity' => $value, 'generated_at' => $generatedAt],
                );
            }

            $risk = $this->flagShortage($center, $group, $stocks->get($group->value), $prediction['upper'], $rows);
            $summary[$group->value] = ['forecast' => $prediction['forecast'], 'risk' => $risk];
        }

        return ['source' => $source, 'groups' => $summary];
    }

    /**
     * Appelle TimesFM. En cas d'échec (service éteint, trop lent, réponse invalide) : moyenne mobile.
     *
     * @param  array<string, list<int>>  $series
     * @return array{0: string, 1: array<string, array{forecast: list<float>, upper: list<float>}>}
     */
    private function predict(array $series): array
    {
        if ($series === []) {
            return [self::SOURCE_FALLBACK, []];
        }

        try {
            $response = Http::baseUrl(config('services.forecast.url'))
                ->connectTimeout(3)
                ->timeout((int) config('services.forecast.timeout'))
                ->post('/forecast', ['series' => $series, 'horizon' => self::HORIZON])
                ->throw();

            $predictions = [];
            foreach (array_keys($series) as $group) {
                $predictions[$group] = [
                    'forecast' => $this->cleanValues($response->json("forecast.{$group}"), $group),
                    'upper' => $this->cleanValues($response->json("upper.{$group}"), $group),
                ];
            }

            return [self::SOURCE_TIMESFM, $predictions];
        } catch (ConnectionException|RequestException|UnexpectedValueException $exception) {
            Log::warning('Service de prévision indisponible, repli sur la moyenne mobile : '.$exception->getMessage());

            return [self::SOURCE_FALLBACK, array_map(fn (array $quantities) => $this->movingAverage($quantities), $series)];
        }
    }

    /**
     * @return list<float>
     */
    private function cleanValues(mixed $values, string $group): array
    {
        if (! is_array($values) || count($values) < self::HORIZON) {
            throw new UnexpectedValueException("Réponse incomplète pour le groupe {$group}.");
        }

        return array_map(fn ($value) => round(max(0.0, (float) $value), 2), array_slice(array_values($values), 0, self::HORIZON));
    }

    /**
     * Repli : moyenne des 7 derniers jours ; scénario haut = le pire jour de ces 7 jours.
     *
     * @param  list<int>  $quantities
     * @return array{forecast: list<float>, upper: list<float>}
     */
    private function movingAverage(array $quantities): array
    {
        $recent = array_slice($quantities, -self::FALLBACK_WINDOW);

        return [
            'forecast' => array_fill(0, self::HORIZON, round(array_sum($recent) / count($recent), 2)),
            'upper' => array_fill(0, self::HORIZON, (float) max($recent)),
        ];
    }

    /**
     * Risque de pénurie : le cumul de la demande haute (scénario prudent) dépasse le stock actuel.
     * Une seule suggestion « en attente » par centre et par groupe : on la met à jour au lieu d'en créer une autre.
     *
     * @param  list<float>  $upper
     * @param  list<DemandForecast>  $rows
     */
    private function flagShortage(Center $center, BloodGroup $group, ?Stock $stock, array $upper, array $rows): bool
    {
        $available = $stock?->quantity ?? 0;

        $cumulative = 0.0;
        $dayIndex = null;
        foreach ($upper as $index => $value) {
            $cumulative += $value;
            if ($cumulative > $available) {
                $dayIndex = $index;
                break;
            }
        }

        if ($dayIndex === null) {
            return false;
        }

        $days = $dayIndex + 1;
        $when = $days === 1 ? 'demain' : "dans {$days} jours";

        $attributes = [
            'center_id' => $center->id,
            'demand_forecast_id' => $rows[$dayIndex]->id,
            'type' => AiSuggestionType::ShortageRisk,
            'alert_text' => "Risque de pénurie {$group->value} {$when} : la demande prévue (jusqu'à ".round($cumulative)
                ." poches) dépasse le stock actuel ({$available} poches). Alertez les donneurs {$group->value} de {$center->city} pour anticiper.",
            'proposed_actions' => [
                "Publier une demande urgente {$group->value}",
                "Relancer les donneurs {$group->value} de {$center->city}",
                'Vérifier les stocks des centres voisins',
            ],
            'priority' => $days === 1 ? 'haute' : 'moyenne',
            // Demande proposée au responsable : les poches qui manqueront, avant le jour du risque
            'suggested_quantity' => max(1, (int) ceil($cumulative - $available)),
            'suggested_urgency' => match (true) {
                $days === 1 => Urgency::Hours24,
                $days === 2 => Urgency::Hours48,
                default => Urgency::Hours72,
            },
            'status' => AiSuggestionStatus::Pending,
        ];

        $existing = AiSuggestion::where('center_id', $center->id)
            ->where('type', AiSuggestionType::ShortageRisk)
            ->where('status', AiSuggestionStatus::Pending)
            ->whereHas('demandForecast', fn ($query) => $query->where('blood_group', $group))
            ->first();

        $existing ? $existing->update($attributes) : AiSuggestion::create($attributes);

        return true;
    }
}