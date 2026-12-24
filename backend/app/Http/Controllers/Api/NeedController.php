<?php

namespace App\Http\Controllers\Api;

use App\Jobs\NotifyEligibleDonors;
use App\Services\EligibilityService;
use Illuminate\Support\Carbon;

use App\Enums\AiSuggestionStatus;
use App\Enums\AiSuggestionType;
use App\Enums\BloodGroup;
use App\Enums\BloodRequestStatus;
use App\Enums\Urgency;
use App\Http\Controllers\Controller;
use App\Http\Resources\BloodRequestResource;
use App\Models\AiSuggestion;
use App\Models\BloodRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Besoins en sang : consultation publique (US2) et publication par un responsable (US4).
 */
class NeedController extends Controller
{
    /**
     * Liste publique des demandes ouvertes et non dépassées, les plus urgentes d'abord.
     * Filtres optionnels : ?city=Casablanca&blood_group=O%2B&center_id=1
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'city' => ['sometimes', 'string', 'max:100'],
            'blood_group' => ['sometimes', Rule::enum(BloodGroup::class)],
            'center_id' => ['sometimes', 'integer'],
        ]);

            $needs = BloodRequest::with('center')
            ->withCount('bookings')
            ->where('status', BloodRequestStatus::Open)
            ->where('deadline_at', '>', now())
            ->when($filters['city'] ?? null, fn ($query, $city) => $query->where('city', $city))
            ->when($filters['blood_group'] ?? null, fn ($query, $group) => $query->where('blood_group', $group))
            ->when($filters['center_id'] ?? null, fn ($query, $id) => $query->where('center_id', $id))
            ->orderBy('deadline_at')
            ->get();

        return BloodRequestResource::collection($needs);
    }

    /**
     * Publie une demande pour le centre du responsable connecté.
     * Sans date limite, elle est calculée à partir de l'urgence (24h → maintenant + 24 heures).
     */
    public function store(Request $request): JsonResponse
    {
        $center = $request->user()->center;
        abort_unless($center !== null, 403, "Votre compte n'est rattaché à aucun centre.");

        $data = $request->validate([
            'blood_group' => ['required', Rule::enum(BloodGroup::class)],
            'quantity' => ['required', 'integer', 'min:1', 'max:1000'],
            'urgency' => ['required', Rule::enum(Urgency::class)],
            'deadline_at' => ['sometimes', 'nullable', 'date', 'after:now'],
            'city' => ['sometimes', 'nullable', 'string', 'max:100'],
            'message' => ['sometimes', 'nullable', 'string', 'max:500'],
            // Facultatif : demande publiée depuis une suggestion « risque de pénurie » validée de ce centre, pas encore utilisée
            'ai_suggestion_id' => ['sometimes', 'nullable', 'integer', Rule::exists('ai_suggestions', 'id')
                ->where('center_id', $center->id)
                ->where('type', AiSuggestionType::ShortageRisk->value)
                ->where('status', AiSuggestionStatus::Validated->value)
                ->whereNull('blood_request_id')],
        ], [
            'ai_suggestion_id.exists' => 'Cette suggestion de l\'IA n\'est pas validée ou a déjà servi pour une demande.',
        ]);

        $need = BloodRequest::create([
            'center_id' => $center->id,
            'created_by' => $request->user()->id,
            'blood_group' => $data['blood_group'],
            'quantity' => $data['quantity'],
            'urgency' => $data['urgency'],
            'city' => $data['city'] ?? $center->city,
            'message' => $data['message'] ?? null,
            'status' => BloodRequestStatus::Open,
            'requested_at' => now(),
            'deadline_at' => $data['deadline_at'] ?? now()->addHours(Urgency::from($data['urgency'])->hours()),
            'notified_count' => 0,
        ]);

        // Traçabilité : la suggestion de l'IA garde la demande qu'elle a fait publier
        if (isset($data['ai_suggestion_id'])) {
            AiSuggestion::whereKey($data['ai_suggestion_id'])->whereNull('blood_request_id')->update(['blood_request_id' => $need->id]);
        }

        // US12 : alerte les donneurs éligibles (immédiat avec QUEUE_CONNECTION=sync)
        NotifyEligibleDonors::dispatch($need);

            return (new BloodRequestResource($need->refresh()->load('center')->loadCount('bookings')))->response()->setStatusCode(201);
    }

        /**
     * Aperçu avant publication : combien de donneurs seraient alertés.
     * ?blood_group=O%2B&city=Casablanca&deadline_at=… (ou &urgency=48h)
     */
    public function eligibleDonorsCount(Request $request, EligibilityService $eligibility): JsonResponse
    {
        $center = $request->user()->center;
        abort_unless($center !== null, 403, "Votre compte n'est rattaché à aucun centre.");

        $data = $request->validate([
            'blood_group' => ['required', Rule::enum(BloodGroup::class)],
            'city' => ['sometimes', 'nullable', 'string', 'max:100'],
            'deadline_at' => ['sometimes', 'nullable', 'date', 'after:now'],
            'urgency' => ['sometimes', Rule::enum(Urgency::class)],
        ]);

        $deadline = isset($data['deadline_at'])
            ? Carbon::parse($data['deadline_at'])
            : now()->addHours(Urgency::from($data['urgency'] ?? '24h')->hours());

        $count = $eligibility
            ->eligibleDonors($data['blood_group'], $data['city'] ?? $center->city, $deadline)
            ->count();

        return response()->json(['count' => $count]);
    }

    /**
     * Clôture une demande ouverte de son centre : « satisfaite » ou « annulee ».
     */
    public function update(Request $request, BloodRequest $bloodRequest): BloodRequestResource
    {
        abort_unless($bloodRequest->center_id === $request->user()->center_id, 403, 'Cette demande appartient à un autre centre.');

        $data = $request->validate([
            'status' => ['required', Rule::in([BloodRequestStatus::Fulfilled->value, BloodRequestStatus::Cancelled->value])],
        ]);

        if ($bloodRequest->status !== BloodRequestStatus::Open) {
            throw ValidationException::withMessages([
                'status' => ['Cette demande est déjà clôturée.'],
            ]);
        }

        $bloodRequest->update($data);

        return new BloodRequestResource($bloodRequest->load('center')->loadCount('bookings'));
    }
}
