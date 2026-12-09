<?php

namespace App\Http\Controllers\Api;

use App\Enums\BloodGroup;
use App\Http\Controllers\Controller;
use App\Models\DemandForecast;
use App\Models\Stock;
use App\Services\ForecastService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Page « Prévisions IA » du responsable (US11).
 */
class ForecastController extends Controller
{
    /** Jours d'historique affichés sur le graphique. */
    public const DISPLAY_DAYS = 30;

    /**
     * ?blood_group=O%2B (défaut O+) → historique (30 jours), prévisions enregistrées et stock du groupe.
     */
    public function index(Request $request, ForecastService $forecasts): JsonResponse
    {
        $data = $request->validate([
            'blood_group' => ['sometimes', Rule::enum(BloodGroup::class)],
        ]);
        $group = BloodGroup::from($data['blood_group'] ?? BloodGroup::OPositive->value);
        $centerId = $request->user()->center_id;

        $upcoming = self::upcoming($centerId, $group);
        $stock = Stock::where('center_id', $centerId)->where('blood_group', $group)->first();

        return response()->json([
            'blood_group' => $group,
            'generated_at' => $upcoming->max('generated_at'),
            'history' => $forecasts->dailyHistory($centerId, $group, self::DISPLAY_DAYS),
            'forecast' => self::toSeries($upcoming),
            'stock' => $stock ? ['quantity' => $stock->quantity, 'threshold' => $stock->threshold, 'level' => $stock->level()] : null,
        ]);
    }

    /**
     * Recalcule tout de suite les prévisions du centre (bouton « Actualiser », pratique pour la démo).
     */
    public function refresh(Request $request, ForecastService $forecasts): JsonResponse
    {
        $result = $forecasts->generateForCenter($request->user()->center);

        return response()->json([
            'source' => $result['source'],
            'generated_at' => now(),
            'risks' => array_keys(array_filter($result['groups'], fn (array $group) => $group['risk'])),
        ]);
    }

    /**
     * Prévisions à partir de demain, par date.
     *
     * @return \Illuminate\Support\Collection<int, DemandForecast>
     */
    public static function upcoming(int $centerId, BloodGroup $group)
    {
        return DemandForecast::where('center_id', $centerId)
            ->where('blood_group', $group)
            ->where('target_date', '>', today())
            ->orderBy('target_date')
            ->get();
    }

    /**
     * @param  \Illuminate\Support\Collection<int, DemandForecast>  $rows
     * @return list<array{date: string, predicted: float}>
     */
    public static function toSeries($rows): array
    {
        return $rows->map(fn (DemandForecast $row) => [
            'date' => $row->target_date->toDateString(),
            'predicted' => $row->predicted_quantity,
        ])->values()->all();
    }
}