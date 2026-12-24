<?php

namespace App\Services;

use App\Enums\BloodGroup;
use App\Enums\Urgency;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use UnexpectedValueException;

/**
 * Assistant IA de rédaction (US8) : propose un message d'alerte et des actions de mobilisation.
 *
 * - Appelé UNIQUEMENT depuis Laravel : la clé API ne va jamais dans React ni sur GitHub.
 * - N'envoie que 4 informations : groupe, quantité, ville, délai. Jamais de nom, téléphone ou e-mail.
 * - Sans clé, si l'API échoue, est trop lente ou répond mal : texte modèle de repli ($fallback = true).
 * - Le responsable relit, corrige, puis valide ou rejette : l'IA ne publie rien elle-même.
 */
class AiService
{
    /** Longueur maximale du message : il doit rentrer dans le champ « message » d'une demande (500). */
    public const MAX_MESSAGE_LENGTH = 500;

    public const MAX_ACTIONS = 3;

    private const INSTRUCTIONS = <<<'TXT'
Tu aides le responsable d'un centre de transfusion sanguine au Maroc à rédiger un appel aux donneurs.
Règles :
- Écris en français, sur un ton chaleureux, clair et rassurant, sans dramatiser.
- Le message fait au plus 300 caractères. Il cite le groupe sanguin, le nombre de poches, la ville et le délai.
- Il invite les donneurs éligibles à réserver un créneau sur BloodLink.
- N'invente aucun chiffre, aucun nom, aucune adresse, aucun numéro de téléphone.
- Ne donne aucun conseil médical et ne parle pas de compatibilité entre groupes sanguins.
- Propose exactement 3 actions de mobilisation concrètes et courtes (moins de 80 caractères chacune) pour le centre.
Réponds uniquement avec le JSON demandé.
TXT;

    /**
     * @return array{alert_text: string, proposed_actions: list<string>, fallback: bool}
     */
    public function draftAlert(BloodGroup $group, int $quantity, Urgency $urgency, string $city): array
    {
        $key = config('services.ai.key');

        if (blank($key)) {
            return $this->fallback($group, $quantity, $urgency, $city);
        }

        try {
            $response = Http::baseUrl(config('services.ai.url'))
                ->withHeaders(['x-goog-api-key' => $key])
                ->connectTimeout(3)
                ->timeout((int) config('services.ai.timeout'))
                ->post('/models/'.config('services.ai.model').':generateContent', $this->payload($group, $quantity, $urgency, $city))
                ->throw();

            return $this->parse($response->json('candidates.0.content.parts', [])) + ['fallback' => false];
        } catch (ConnectionException|RequestException|UnexpectedValueException $exception) {
            // On n'écrit jamais la clé dans les logs : seulement la raison de l'échec
            Log::warning("Assistant IA indisponible, texte de repli utilisé : {$exception->getMessage()}");

            return $this->fallback($group, $quantity, $urgency, $city);
        }
    }

    /**
     * Requête Gemini (generateContent) : réponse JSON imposée par un schéma.
     *
     * @return array<string, mixed>
     */
    private function payload(BloodGroup $group, int $quantity, Urgency $urgency, string $city): array
    {
        return [
            'systemInstruction' => ['parts' => [['text' => self::INSTRUCTIONS]]],
            'contents' => [[
                'role' => 'user',
                'parts' => [['text' => "Besoin : {$quantity} poches de sang {$group->value} à {$city}, à collecter sous {$urgency->hours()} heures."]],
            ]],
            'generationConfig' => [
                'responseMimeType' => 'application/json',
                'responseJsonSchema' => [
                    'type' => 'object',
                    'properties' => [
                        'alert_text' => ['type' => 'string'],
                        'proposed_actions' => ['type' => 'array', 'items' => ['type' => 'string']],
                    ],
                    'required' => ['alert_text', 'proposed_actions'],
                ],
                'temperature' => 0.7,
                'maxOutputTokens' => 1024,
            ],
        ];
    }

    /**
     * Vérifie la réponse du modèle : on ne fait pas confiance aveuglément à l'IA.
     *
     * @param  array<int, array<string, mixed>>  $parts
     * @return array{alert_text: string, proposed_actions: list<string>}
     */
    private function parse(mixed $parts): array
    {
        $text = collect(is_array($parts) ? $parts : [])
            ->reject(fn ($part) => ! is_array($part) || ($part['thought'] ?? false))
            ->pluck('text')
            ->implode('');

        $data = json_decode($text, true);
        $message = is_array($data) && is_string($data['alert_text'] ?? null) ? trim($data['alert_text']) : '';
        $actions = collect(is_array($data['proposed_actions'] ?? null) ? $data['proposed_actions'] : [])
            ->filter(fn ($action) => is_string($action) && trim($action) !== '')
            ->map(fn (string $action) => trim($action))
            ->take(self::MAX_ACTIONS)
            ->values()
            ->all();

        if ($message === '' || mb_strlen($message) > self::MAX_MESSAGE_LENGTH || $actions === []) {
            throw new UnexpectedValueException('Réponse de l\'IA vide, trop longue ou mal formée.');
        }

        return ['alert_text' => $message, 'proposed_actions' => $actions];
    }

    /**
     * Texte modèle : le site fonctionne même sans IA.
     *
     * @return array{alert_text: string, proposed_actions: list<string>, fallback: bool}
     */
    private function fallback(BloodGroup $group, int $quantity, Urgency $urgency, string $city): array
    {
        return [
            'alert_text' => "Appel urgent : le centre de {$city} a besoin de {$quantity} poches de sang {$group->value} "
                ."dans les {$urgency->hours()} prochaines heures. Si vous êtes éligible, réservez dès maintenant un créneau sur BloodLink. Merci pour votre générosité !",
            'proposed_actions' => [
                "Publier la demande urgente {$group->value} sur BloodLink",
                "Relancer les donneurs {$group->value} éligibles de {$city}",
                "Partager l'appel avec les associations et universités de {$city}",
            ],
            'fallback' => true,
        ];
    }
}