<?php

namespace App\Models;

use App\Enums\AiSuggestionStatus;
use App\Enums\AiSuggestionType;
use App\Enums\Urgency;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Suggestion de l'IA (message d'alerte ou risque de pénurie).
 * Elle reste « en attente » tant qu'un responsable ne l'a pas validée ou rejetée.
 */
#[Fillable([
    'center_id', 'reviewed_by', 'blood_request_id', 'demand_forecast_id',
    'type', 'alert_text', 'proposed_actions', 'priority', 'status',
    'suggested_quantity', 'suggested_urgency',
])]
class AiSuggestion extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'type' => AiSuggestionType::class,
            'status' => AiSuggestionStatus::class,
            'proposed_actions' => 'array',
            'suggested_urgency' => Urgency::class,
        ];
    }

    /**
     * @return BelongsTo<Center, $this>
     */
    public function center(): BelongsTo
    {
        return $this->belongsTo(Center::class);
    }

    /**
     * Responsable qui a validé ou rejeté la suggestion.
     *
     * @return BelongsTo<User, $this>
     */
    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    /**
     * @return BelongsTo<BloodRequest, $this>
     */
    public function bloodRequest(): BelongsTo
    {
        return $this->belongsTo(BloodRequest::class);
    }

    /**
     * @return BelongsTo<DemandForecast, $this>
     */
    public function demandForecast(): BelongsTo
    {
        return $this->belongsTo(DemandForecast::class);
    }
}
