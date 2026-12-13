<?php

use App\Enums\AiSuggestionStatus;
use App\Enums\AiSuggestionType;
use App\Enums\BloodGroup;
use App\Models\AiSuggestion;
use App\Models\BloodRequest;
use App\Models\Center;
use App\Models\DemandForecast;
use App\Models\Stock;
use App\Models\User;
use App\Services\ForecastService;
use Illuminate\Http\Client\Request as HttpRequest;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;

/**
 * Demandes passées : $quantities[0] = il y a N jours ... dernier élément = aujourd'hui.
 */
function demandHistory(Center $center, BloodGroup $group, array $quantities): void
{
    foreach (array_values($quantities) as $index => $quantity) {
        if ($quantity > 0) {
            BloodRequest::factory()->fulfilled()->create([
                'center_id' => $center->id,
                'blood_group' => $group,
                'quantity' => $quantity,
                'requested_at' => today()->subDays(count($quantities) - 1 - $index)->setTime(9, 0),
            ]);
        }
    }
}

/**
 * Réponse simulée du service Python (même format que forecast-service/main.py).
 */
function timesfmReply(array $forecast, array $upper): void
{
    Http::fake(['*/forecast' => Http::response([
        'model' => 'google/timesfm-2.5-200m-pytorch',
        'horizon' => 3,
        'forecast' => $forecast,
        'upper' => $upper,
    ])]);
}

beforeEach(function () {
    Http::preventStrayRequests(); // aucun test n'appelle le vrai service Python
    $this->travelTo(today()->setTime(10, 0));
    $this->center = Center::factory()->create(['city' => 'Casablanca']);
    $this->manager = User::factory()->manager($this->center)->create();
});

// --- ForecastService ---

test('les prévisions TimesFM sont enregistrées et un risque de pénurie est signalé', function () {
    demandHistory($this->center, BloodGroup::OPositive, [6, 6, 6, 6, 6, 6, 6]);
    Stock::factory()->create(['center_id' => $this->center->id, 'blood_group' => BloodGroup::OPositive, 'quantity' => 10]);
    timesfmReply(['O+' => [6, 6.5, 7]], ['O+' => [8, 9, 9.5]]);

    $result = app(ForecastService::class)->generateForCenter($this->center);

    expect($result['source'])->toBe('timesfm')
        ->and($result['groups']['O+'])->toBe(['forecast' => [6.0, 6.5, 7.0], 'risk' => true])
        ->and($result['groups']['A-']['risk'])->toBeFalse()
        ->and(DemandForecast::count())->toBe(24); // 8 groupes x 3 jours

    $oPositive = DemandForecast::where('blood_group', 'O+')->orderBy('target_date')->get();
    expect($oPositive->pluck('predicted_quantity')->all())->toBe([6.0, 6.5, 7.0])
        ->and($oPositive->first()->target_date->toDateString())->toBe(today()->addDay()->toDateString());

    // 8 (jour 1) <= 10 en stock ; 8 + 9 = 17 > 10 au jour 2
    $suggestion = AiSuggestion::sole();
    expect($suggestion->type)->toBe(AiSuggestionType::ShortageRisk)
        ->and($suggestion->status)->toBe(AiSuggestionStatus::Pending)
        ->and($suggestion->priority)->toBe('moyenne')
        ->and($suggestion->demand_forecast_id)->toBe($oPositive[1]->id)
        ->and($suggestion->alert_text)->toContain('Risque de pénurie O+ dans 2 jours')
        ->and($suggestion->alert_text)->toContain('stock actuel (10 poches)')
        ->and($suggestion->proposed_actions)->toHaveCount(3);
});

test('seules des séries de nombres sont envoyées au service, pour les groupes qui ont des demandes', function () {
    demandHistory($this->center, BloodGroup::OPositive, [3, 0, 4]);
    demandHistory($this->center, BloodGroup::ANegative, [1]);
    timesfmReply(['O+' => [1, 1, 1], 'A-' => [0, 0, 0]], ['O+' => [2, 2, 2], 'A-' => [1, 1, 1]]);

    app(ForecastService::class)->generateForCenter($this->center);

    Http::assertSent(function (HttpRequest $request) {
        $series = $request->data()['series'];

        return str_ends_with($request->url(), '/forecast')
            && array_keys($request->data()) === ['series', 'horizon']
            && $request->data()['horizon'] === 3
            && array_keys($series) === ['O+', 'A-']
            && count($series['O+']) === ForecastService::HISTORY_DAYS
            && array_slice($series['O+'], -3) === [3, 0, 4]
            && collect($series)->flatten()->every(fn ($value) => is_int($value));
    });
});

test('recalculer remplace les prévisions et met à jour la même suggestion', function () {
    demandHistory($this->center, BloodGroup::OPositive, [6, 6, 6, 6, 6, 6, 6]);
    timesfmReply(['O+' => [6, 6, 6]], ['O+' => [8, 8, 8]]);

    app(ForecastService::class)->generateForCenter($this->center);
    app(ForecastService::class)->generateForCenter($this->center);

    expect(DemandForecast::count())->toBe(24)
        ->and(AiSuggestion::count())->toBe(1)
        ->and(AiSuggestion::sole()->alert_text)->toContain('demain') // stock 0 : pénurie dès le 1er jour
        ->and(AiSuggestion::sole()->priority)->toBe('haute');
});

test('si le service Python est éteint, la moyenne mobile prend le relais', function () {
    // 7 derniers jours : 2, 4, 6, 8, 4, 2, 2 → moyenne 4, pire jour 8
    demandHistory($this->center, BloodGroup::OPositive, [50, 2, 4, 6, 8, 4, 2, 2]);
    Stock::factory()->create(['center_id' => $this->center->id, 'blood_group' => BloodGroup::OPositive, 'quantity' => 100]);
    Http::fake(['*' => Http::failedConnection()]);

    $result = app(ForecastService::class)->generateForCenter($this->center);

    expect($result['source'])->toBe('moyenne_mobile')
        ->and($result['groups']['O+'])->toBe(['forecast' => [4.0, 4.0, 4.0], 'risk' => false])
        ->and(AiSuggestion::count())->toBe(0);
});

test('une erreur ou une réponse incomplète du service déclenche aussi le repli', function () {
    demandHistory($this->center, BloodGroup::OPositive, [5, 5, 5, 5, 5, 5, 5]);

    Http::fake(['*' => Http::response('erreur', 500)]);
    expect(app(ForecastService::class)->generateForCenter($this->center)['source'])->toBe('moyenne_mobile');

    Http::fake(['*' => Http::response(['forecast' => ['O+' => [1]], 'upper' => []])]);
    expect(app(ForecastService::class)->generateForCenter($this->center)['source'])->toBe('moyenne_mobile');
});

test('sans aucune demande, le service n\'est pas appelé et les prévisions valent 0', function () {
    Http::fake();

    $result = app(ForecastService::class)->generateForCenter($this->center);

    Http::assertNothingSent();
    expect($result['groups']['O+']['forecast'])->toBe([0.0, 0.0, 0.0])
        ->and(DemandForecast::count())->toBe(24)
        ->and(AiSuggestion::count())->toBe(0);
});

test('la commande forecasts:generate calcule les prévisions de chaque centre', function () {
    Center::factory()->create(['name' => 'Centre de Rabat']);
    Http::fake();

    $this->artisan('forecasts:generate')
        ->expectsOutputToContain('risques de pénurie : aucun')
        ->assertSuccessful();

    expect(DemandForecast::count())->toBe(48);
});

// --- GET /forecasts et POST /forecasts/refresh ---

test('le responsable voit l\'historique, les prévisions et le stock d\'un groupe', function () {
    demandHistory($this->center, BloodGroup::OPositive, [4, 6, 5]);
    Stock::factory()->create(['center_id' => $this->center->id, 'blood_group' => BloodGroup::OPositive, 'quantity' => 30, 'threshold' => 20]);
    timesfmReply(['O+' => [5, 5.5, 6]], ['O+' => [7, 7, 8]]);
    app(ForecastService::class)->generateForCenter($this->center);
    Sanctum::actingAs($this->manager);

    $this->getJson('/api/forecasts')
        ->assertOk()
        ->assertJsonPath('blood_group', 'O+')
        ->assertJsonCount(30, 'history')
        ->assertJsonPath('history.29', ['date' => today()->toDateString(), 'quantity' => 5])
        ->assertJsonPath('forecast', [
            ['date' => today()->addDay()->toDateString(), 'predicted' => 5],
            ['date' => today()->addDays(2)->toDateString(), 'predicted' => 5.5],
            ['date' => today()->addDays(3)->toDateString(), 'predicted' => 6],
        ])
        ->assertJsonPath('stock', ['quantity' => 30, 'threshold' => 20, 'level' => 'suffisant'])
        ->assertJsonStructure(['generated_at']);

    $this->getJson('/api/forecasts?blood_group=A-')->assertOk()->assertJsonPath('stock', null);
    $this->getJson('/api/forecasts?blood_group=Z')->assertJsonValidationErrors('blood_group');
});

test('le bouton Actualiser recalcule et renvoie les groupes à risque', function () {
    demandHistory($this->center, BloodGroup::OPositive, [6, 6, 6, 6, 6, 6, 6]);
    timesfmReply(['O+' => [6, 6, 6]], ['O+' => [8, 8, 8]]);
    Sanctum::actingAs($this->manager);

    $this->postJson('/api/forecasts/refresh')
        ->assertOk()
        ->assertJsonPath('source', 'timesfm')
        ->assertJsonPath('risks', ['O+']);
});

test('le tableau de bord affiche maintenant les prévisions', function () {
    demandHistory($this->center, BloodGroup::OPositive, [6, 6, 6]);
    timesfmReply(['O+' => [6, 7, 8]], ['O+' => [8, 9, 10]]);
    app(ForecastService::class)->generateForCenter($this->center);
    Sanctum::actingAs($this->manager);

    $this->getJson('/api/dashboard')
        ->assertOk()
        ->assertJsonCount(5, 'demand_series.history')
        ->assertJsonCount(3, 'demand_series.forecast')
        ->assertJsonPath('demand_series.forecast.2', ['date' => today()->addDays(3)->toDateString(), 'predicted' => 8]);
});

test('les prévisions sont réservées au responsable', function () {
    $this->getJson('/api/forecasts')->assertUnauthorized();

    Sanctum::actingAs(User::factory()->medicalStaff($this->center)->create());
    $this->getJson('/api/forecasts')->assertForbidden();
    $this->postJson('/api/forecasts/refresh')->assertForbidden();
    $this->getJson('/api/ai/suggestions')->assertForbidden();
});

// --- GET /ai/suggestions et PATCH /ai/suggestions/{id} ---

/**
 * Suggestion « risque de pénurie » liée à une prévision du groupe donné.
 */
function shortageSuggestion(Center $center, BloodGroup $group = BloodGroup::OPositive, array $attributes = []): AiSuggestion
{
    $forecast = DemandForecast::create([
        'center_id' => $center->id,
        'blood_group' => $group,
        'target_date' => today()->addDays(3),
        'predicted_quantity' => 9,
        'generated_at' => now(),
    ]);

    return AiSuggestion::create($attributes + [
        'center_id' => $center->id,
        'demand_forecast_id' => $forecast->id,
        'type' => AiSuggestionType::ShortageRisk,
        'alert_text' => "Risque de pénurie {$group->value} dans 3 jours.",
        'proposed_actions' => ['Publier une demande urgente'],
        'status' => AiSuggestionStatus::Pending,
    ]);
}

test('le responsable voit les suggestions en attente de son centre', function () {
    $mine = shortageSuggestion($this->center);
    shortageSuggestion($this->center, BloodGroup::ANegative, ['status' => AiSuggestionStatus::Rejected]);
    shortageSuggestion(Center::factory()->create());
    Sanctum::actingAs($this->manager);

    $this->getJson('/api/ai/suggestions')
        ->assertOk()
        ->assertJsonCount(1)
        ->assertJsonPath('0.id', $mine->id)
        ->assertJsonPath('0.type', 'risque_penurie')
        ->assertJsonPath('0.blood_group', 'O+')
        ->assertJsonPath('0.proposed_actions', ['Publier une demande urgente'])
        ->assertJsonStructure([['id', 'type', 'blood_group', 'alert_text', 'proposed_actions', 'priority', 'status', 'reviewed_by', 'created_at']]);

    $this->getJson('/api/ai/suggestions?status=rejetee')->assertOk()->assertJsonCount(1)->assertJsonPath('0.blood_group', 'A-');
});

test('le responsable valide une suggestion en corrigeant le texte, ou la rejette', function () {
    $toValidate = shortageSuggestion($this->center);
    $toReject = shortageSuggestion($this->center, BloodGroup::ANegative);
    Sanctum::actingAs($this->manager);

    $this->patchJson("/api/ai/suggestions/{$toValidate->id}", ['status' => 'validee', 'alert_text' => 'Texte relu par Sofia.'])
        ->assertOk()
        ->assertJsonPath('status', 'validee')
        ->assertJsonPath('alert_text', 'Texte relu par Sofia.')
        ->assertJsonPath('reviewed_by', $this->manager->id);

    $this->patchJson("/api/ai/suggestions/{$toReject->id}", ['status' => 'rejetee'])
        ->assertOk()
        ->assertJsonPath('status', 'rejetee');

    // Déjà traitée, ou statut inconnu
    $this->patchJson("/api/ai/suggestions/{$toValidate->id}", ['status' => 'rejetee'])->assertJsonValidationErrors('status');
    $this->patchJson("/api/ai/suggestions/{$toReject->id}", ['status' => 'en_attente'])->assertJsonValidationErrors('status');
});

test('un responsable ne peut pas traiter la suggestion d\'un autre centre', function () {
    $other = shortageSuggestion(Center::factory()->create());
    Sanctum::actingAs($this->manager);

    $this->patchJson("/api/ai/suggestions/{$other->id}", ['status' => 'validee'])->assertNotFound();
    expect($other->refresh()->status)->toBe(AiSuggestionStatus::Pending);
});
// --- Suggestion « risque de pénurie » → formulaire « Publier un besoin » pré-rempli ---

test('le risque de pénurie propose les poches manquantes et une urgence selon le jour du risque', function (int $stock, array $upper, int $quantity, string $urgency) {
    demandHistory($this->center, BloodGroup::OPositive, [6, 6, 6, 6, 6, 6, 6]);
    Stock::factory()->create(['center_id' => $this->center->id, 'blood_group' => BloodGroup::OPositive, 'quantity' => $stock]);
    timesfmReply(['O+' => [6, 6, 6]], ['O+' => $upper]);

    app(ForecastService::class)->generateForCenter($this->center);

    $suggestion = AiSuggestion::sole();
    expect($suggestion->suggested_quantity)->toBe($quantity)
        ->and($suggestion->suggested_urgency->value)->toBe($urgency);
})->with([
    'demain' => [0, [8, 8, 8], 8, '24h'],                // 8 > 0 dès le 1er jour
    'dans 2 jours' => [10, [8, 9, 9.5], 7, '48h'],        // 8 + 9 = 17 → 7 de plus que le stock
    'dans 3 jours' => [20, [8, 8, 8.4], 5, '72h'],        // 24,4 → arrondi au-dessus : 5
]);

test('l\'API renvoie la demande proposée pour un risque de pénurie, et rien pour un message d\'alerte', function () {
    shortageSuggestion($this->center, BloodGroup::ONegative, ['suggested_quantity' => 3, 'suggested_urgency' => '48h']);
    AiSuggestion::create([
        'center_id' => $this->center->id,
        'type' => AiSuggestionType::AlertMessage,
        'alert_text' => 'Brouillon de message.',
        'status' => AiSuggestionStatus::Pending,
    ]);
    Sanctum::actingAs($this->manager);

    $this->getJson('/api/ai/suggestions?type=risque_penurie')
        ->assertOk()
        ->assertJsonPath('0.suggested_need', ['blood_group' => 'O-', 'quantity' => 3, 'urgency' => '48h'])
        ->assertJsonPath('0.blood_request_id', null);

    $this->getJson('/api/ai/suggestions?type=message_alerte')
        ->assertOk()
        ->assertJsonPath('0.suggested_need', null);
});

test('une demande publiée depuis une suggestion validée est reliée à cette suggestion', function () {
    $suggestion = shortageSuggestion($this->center, BloodGroup::ONegative, [
        'status' => AiSuggestionStatus::Validated, 'suggested_quantity' => 3, 'suggested_urgency' => '48h',
    ]);
    Sanctum::actingAs($this->manager);

    $needId = $this->postJson('/api/needs', [
        'blood_group' => 'O-', 'quantity' => 3, 'urgency' => '48h', 'ai_suggestion_id' => $suggestion->id,
    ])->assertCreated()->json('id');

    expect($suggestion->refresh()->blood_request_id)->toBe($needId);

    // La même suggestion ne peut pas servir deux fois
    $this->postJson('/api/needs', ['blood_group' => 'O-', 'quantity' => 3, 'urgency' => '48h', 'ai_suggestion_id' => $suggestion->id])
        ->assertJsonValidationErrors('ai_suggestion_id');

    // Sans suggestion, la publication marche comme avant
    $this->postJson('/api/needs', ['blood_group' => 'O-', 'quantity' => 2, 'urgency' => '24h'])->assertCreated();
});

test('une suggestion en attente, d\'un autre centre ou de type message ne peut pas être reliée', function () {
    $pending = shortageSuggestion($this->center);
    $otherCenter = shortageSuggestion(Center::factory()->create(), BloodGroup::OPositive, ['status' => AiSuggestionStatus::Validated]);
    $message = AiSuggestion::create([
        'center_id' => $this->center->id,
        'type' => AiSuggestionType::AlertMessage,
        'alert_text' => 'Brouillon de message.',
        'status' => AiSuggestionStatus::Validated,
    ]);
    Sanctum::actingAs($this->manager);

    foreach ([$pending, $otherCenter, $message] as $suggestion) {
        $this->postJson('/api/needs', ['blood_group' => 'O+', 'quantity' => 2, 'urgency' => '24h', 'ai_suggestion_id' => $suggestion->id])
            ->assertJsonValidationErrors(['ai_suggestion_id' => 'pas validée ou a déjà servi']);
    }

    expect(BloodRequest::count())->toBe(0);
});
