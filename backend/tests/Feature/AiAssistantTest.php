<?php

use App\Enums\AiSuggestionStatus;
use App\Enums\AiSuggestionType;
use App\Models\AiSuggestion;
use App\Models\Center;
use App\Models\User;
use Illuminate\Http\Client\Request as HttpRequest;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;

/**
 * Réponse simulée de Gemini : le JSON demandé est dans candidates[0].content.parts[].text.
 */
function geminiReply(array $json): void
{
    Http::fake(['generativelanguage.googleapis.com/*' => Http::response([
        'candidates' => [[
            'content' => ['role' => 'model', 'parts' => [['text' => json_encode($json, JSON_UNESCAPED_UNICODE)]]],
            'finishReason' => 'STOP',
        ]],
    ])]);
}

beforeEach(function () {
    Http::preventStrayRequests(); // aucun test n'appelle la vraie API Gemini
    config(['services.ai.key' => 'cle-de-test', 'services.ai.model' => 'gemini-3.5-flash-lite']);
    $this->center = Center::factory()->create(['city' => 'Casablanca']);
    $this->manager = User::factory()->manager($this->center)->create(['name' => 'Sofia Bennani', 'email' => 'sofia@bloodlink.test', 'phone' => '0600000002']);
    $this->need = ['blood_group' => 'O+', 'quantity' => 5, 'urgency' => '24h'];
});

test('l\'IA propose un message et des actions, enregistrés comme suggestion en attente', function () {
    geminiReply([
        'alert_text' => 'Casablanca a besoin de 5 poches O+ sous 24 h. Réservez votre créneau sur BloodLink !',
        'proposed_actions' => ['Publier la demande', 'Relancer les donneurs O+', 'Prévenir les associations', 'Une 4e action en trop'],
    ]);
    Sanctum::actingAs($this->manager);

    $this->postJson('/api/ai/suggestions', $this->need)
        ->assertCreated()
        ->assertJsonPath('type', 'message_alerte')
        ->assertJsonPath('status', 'en_attente')
        ->assertJsonPath('priority', 'haute')
        ->assertJsonPath('blood_group', 'O+')
        ->assertJsonPath('fallback', false)
        ->assertJsonPath('alert_text', 'Casablanca a besoin de 5 poches O+ sous 24 h. Réservez votre créneau sur BloodLink !')
        ->assertJsonPath('proposed_actions', ['Publier la demande', 'Relancer les donneurs O+', 'Prévenir les associations']);

    $suggestion = AiSuggestion::sole();
    expect($suggestion->type)->toBe(AiSuggestionType::AlertMessage)
        ->and($suggestion->status)->toBe(AiSuggestionStatus::Pending)
        ->and($suggestion->center_id)->toBe($this->center->id);
});

test('seuls le groupe, la quantité, la ville et le délai sont envoyés à Gemini', function () {
    geminiReply(['alert_text' => 'Message', 'proposed_actions' => ['Action']]);
    Sanctum::actingAs($this->manager);

    $this->postJson('/api/ai/suggestions', $this->need + ['city' => 'Mohammedia'])->assertCreated();

    Http::assertSent(function (HttpRequest $request) {
        $body = json_encode($request->data(), JSON_UNESCAPED_UNICODE);

        return $request->url() === 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent'
            && $request->hasHeader('x-goog-api-key', 'cle-de-test')
            && str_contains($body, '5 poches de sang O+ à Mohammedia, à collecter sous 24 heures')
            && $request->data()['generationConfig']['responseMimeType'] === 'application/json'
            // aucune donnée personnelle du responsable
            && ! str_contains($body, 'Sofia') && ! str_contains($body, 'sofia@') && ! str_contains($body, '0600000002');
    });
});

test('sans clé API, le texte modèle est utilisé sans appeler Gemini', function () {
    config(['services.ai.key' => null]);
    Http::fake();
    Sanctum::actingAs($this->manager);

    $this->postJson('/api/ai/suggestions', ['blood_group' => 'A-', 'quantity' => 3, 'urgency' => '48h'])
        ->assertCreated()
        ->assertJsonPath('fallback', true)
        ->assertJsonPath('priority', 'moyenne')
        ->assertJsonPath('alert_text', 'Appel urgent : le centre de Casablanca a besoin de 3 poches de sang A- dans les 48 prochaines heures. Si vous êtes éligible, réservez dès maintenant un créneau sur BloodLink. Merci pour votre générosité !')
        ->assertJsonCount(3, 'proposed_actions');

    Http::assertNothingSent();
});

test('si Gemini est en panne, lent ou répond mal, le texte modèle prend le relais', function (string $problem) {
    match ($problem) {
        'connexion impossible' => Http::fake(['*' => Http::failedConnection()]),
        'quota dépassé (429)' => Http::fake(['*' => Http::response(['error' => ['code' => 429]], 429)]),
        'texte qui n\'est pas du JSON' => Http::fake(['*' => Http::response(['candidates' => [['content' => ['parts' => [['text' => 'Bonjour !']]]]]])]),
        'aucune action proposée' => geminiReply(['alert_text' => 'Message', 'proposed_actions' => []]),
        'message trop long' => geminiReply(['alert_text' => str_repeat('a', 501), 'proposed_actions' => ['Action']]),
        'réponse bloquée' => Http::fake(['*' => Http::response(['promptFeedback' => ['blockReason' => 'OTHER']])]),
    };
    Sanctum::actingAs($this->manager);

    $this->postJson('/api/ai/suggestions', $this->need)
        ->assertCreated()
        ->assertJsonPath('fallback', true)
        ->assertJsonPath('proposed_actions.0', 'Publier la demande urgente O+ sur BloodLink');
})->with([
    'connexion impossible', 'quota dépassé (429)', 'texte qui n\'est pas du JSON',
    'aucune action proposée', 'message trop long', 'réponse bloquée',
]);

test('les données du besoin sont vérifiées comme pour une demande', function () {
    Http::fake();
    Sanctum::actingAs($this->manager);

    $this->postJson('/api/ai/suggestions', ['blood_group' => 'Z', 'quantity' => 0, 'urgency' => '12h'])
        ->assertJsonValidationErrors(['blood_group', 'quantity', 'urgency']);

    Http::assertNothingSent();
    expect(AiSuggestion::count())->toBe(0);
});

test('l\'assistant IA est réservé au responsable', function () {
    $this->postJson('/api/ai/suggestions', $this->need)->assertUnauthorized();

    Sanctum::actingAs(User::factory()->medicalStaff($this->center)->create());
    $this->postJson('/api/ai/suggestions', $this->need)->assertForbidden();
});

test('le message proposé se valide en le corrigeant, puis se filtre par type', function () {
    geminiReply(['alert_text' => 'Message proposé', 'proposed_actions' => ['Action']]);
    Sanctum::actingAs($this->manager);

    $id = $this->postJson('/api/ai/suggestions', $this->need)->json('id');

    $this->patchJson("/api/ai/suggestions/{$id}", ['status' => 'validee', 'alert_text' => 'Message relu par Sofia'])
        ->assertOk()
        ->assertJsonPath('alert_text', 'Message relu par Sofia');

    $this->getJson('/api/ai/suggestions?status=validee&type=message_alerte')->assertJsonCount(1);
    $this->getJson('/api/ai/suggestions?status=validee&type=risque_penurie')->assertJsonCount(0);
    $this->getJson('/api/ai/suggestions?type=inconnu')->assertJsonValidationErrors('type');
});

test('au-delà de 10 générations par minute, la route répond 429', function () {
    config(['services.ai.key' => null]);
    Sanctum::actingAs($this->manager);

    foreach (range(1, 10) as $attempt) {
        $this->postJson('/api/ai/suggestions', $this->need)->assertCreated();
    }

    $this->postJson('/api/ai/suggestions', $this->need)->assertTooManyRequests();
});