<?php

namespace App\Http\Controllers\Api;

use App\Enums\AppointmentStatus;
use App\Enums\BloodGroup;
use App\Enums\BloodRequestStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\CenterAppointmentResource;
use App\Http\Resources\StockResource;
use App\Models\Appointment;
use App\Models\BloodRequest;
use App\Models\Stock;
use App\Services\ForecastService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Tableau de bord du responsable (US7) : tout l'écran en un seul appel.
 */
class DashboardController extends Controller
{
    /** Nombre de jours d'historique dans le graphique « Demande ». */
    public const HISTORY_DAYS = 5;

    /**
     * ?blood_group=O%2B (par défaut O+) choisit le groupe du graphique « Demande ».
     */
    public function show(Request $request, ForecastService $forecasts): JsonResponse
    {
        $data = $request->validate([
            'blood_group' => ['sometimes', Rule::enum(BloodGroup::class)],
        ]);
        $group = BloodGroup::from($data['blood_group'] ?? BloodGroup::OPositive->value);
        $centerId = $request->user()->center_id;

        $order = array_column(BloodGroup::cases(), 'value');
        $stocks = Stock::where('center_id', $centerId)->get()
            ->sortBy(fn (Stock $stock) => array_search($stock->blood_group->value, $order))
            ->values();

        $todayAppointments = Appointment::forCenterOn($centerId, today())
            ->where('status', '!=', AppointmentStatus::Cancelled)
            ->with(CenterAppointmentController::RELATIONS)
            ->get()
            ->sortBy(fn (Appointment $appointment) => $appointment->slot->starts_at)
            ->values();

        $openRequests = BloodRequest::where('center_id', $centerId)
            ->where('status', BloodRequestStatus::Open)
            ->where('deadline_at', '>', now())
            ->count();

        return response()->json([
            'stats' => [
                'total_stock' => $stocks->sum('quantity'),
                'open_requests' => $openRequests,
                'today_appointments' => $todayAppointments->count(),
                'alerts' => $stocks->filter(fn (Stock $stock) => $stock->level() !== 'suffisant')->count(),
            ],
            'stocks_by_group' => StockResource::collection($stocks),
            'demand_series' => [
                'blood_group' => $group,
                'history' => $forecasts->dailyHistory($centerId, $group, self::HISTORY_DAYS),
                // Prévisions TimesFM enregistrées (US11) : [] tant que « forecasts:generate » n'a pas tourné
                'forecast' => ForecastController::toSeries(ForecastController::upcoming($centerId, $group)),
            ],
            'today_appointments' => CenterAppointmentResource::collection($todayAppointments),
        ]);
    }

    
}