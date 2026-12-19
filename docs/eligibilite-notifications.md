# US12 — Notifier les donneurs éligibles quand un besoin est publié

> **En tant que** responsable de centre, **quand je publie une demande de sang**, **je veux** que la plateforme alerte automatiquement les donneurs qui ont déjà donné, qui ont le bon groupe sanguin et dont le dernier don est assez ancien, **afin de** mobiliser vite des personnes qui peuvent réellement venir.
>
> Priorité : élevée (c'est le cœur du parcours stock → besoin → **alerte** → rendez-vous). Côté back : Aya. Côté front : Fati.

## Règle d'éligibilité

Un donneur reçoit l'alerte d'une demande `D` si **toutes** les conditions sont vraies :

| # | Condition | Donnée utilisée |
|---|---|---|
| 1 | Il a le rôle `donneur` et a activé les alertes | `users.role`, `donor_profiles.alerts_enabled` |
| 2 | Il a **déjà donné** (au moins un don enregistré) | `donations` |
| 3 | Son groupe sanguin correspond à celui demandé | `donor_profiles.blood_group` = `D.blood_group` |
| 4 | Le délai depuis son dernier don est respecté **à la date limite de la demande** | `MAX(donations.donated_at) + délai(sexe) <= D.deadline_at` |
| 5 | Il a l'âge requis | `birth_date` → entre 18 et 65 ans |
| 6 | Il habite la ville de la demande (si l'option est activée) | `users.city` = `D.city` |
| 7 | Il n'a pas déjà reçu d'alerte pour cette demande | pas de ligne `notifications` (user_id, blood_request_id) |

On calcule le délai (4) par rapport à la **date limite** et non à aujourd'hui : un donneur qui redevient éligible dans 2 jours peut répondre à une demande « sous 72 h ».

### Paramètres (dans `backend/config/bloodlink.php`, jamais en dur dans le code)

```php
return [
    'eligibility' => [
        // Valeurs de DÉMONSTRATION : à faire valider par un professionnel avant tout usage réel
        'min_days_between_donations' => ['M' => 56, 'F' => 84],
        'min_age' => 18,
        'max_age' => 65,
        'same_city_only' => true,
        // 'exact' = même groupe uniquement ; 'compatible' = utilise la table ci-dessous
        'matching' => 'exact',
        'compatible_donors' => [
            'O-' => ['O-'],                  'O+' => ['O+', 'O-'],
            'A-' => ['A-', 'O-'],            'A+' => ['A+', 'A-', 'O+', 'O-'],
            'B-' => ['B-', 'O-'],            'B+' => ['B+', 'B-', 'O+', 'O-'],
            'AB-' => ['AB-', 'A-', 'B-', 'O-'],
            'AB+' => ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
        ],
    ],
];
```

Comme le dit le cahier des charges (§ 7), **ces règles sont fixes et vivent dans Laravel. L'IA n'intervient jamais dans la décision d'éligibilité ou de compatibilité.**

## Fonctionnement côté Laravel

```
POST /api/needs  (responsable)
   └─ NeedController@store
        ├─ valide la FormRequest, crée blood_request (status = ouverte, requested_at = now)
        └─ dispatch(new NotifyEligibleDonors($request))     ← Job en file d'attente
                └─ EligibilityService::eligibleDonorsFor($request)   ← requête SQL des 7 conditions
                └─ crée 1 ligne notifications par donneur (type = alerte_besoin)
                └─ met à jour blood_requests.notified_count
```

- `app/Services/EligibilityService.php` : `eligibleDonorsFor(BloodRequest $r): Builder` et `isEligible(User $donor, Carbon $date): bool`.
- `isEligible()` est **réutilisée** au moment de la réservation (`AppointmentController@store`) : un donneur non éligible ne peut pas réserver, et reçoit un message clair (« Prochain don possible le 12/01/2027 »).
- La file d'attente utilise le driver `database` (`QUEUE_CONNECTION=database`, `php artisan queue:work`). Pour la démo, on peut mettre `sync` : tout s'exécute immédiatement.
- Les notifications sont **dans l'application** (cloche + liste). L'envoi par e-mail ou SMS reste une amélioration possible (cahier des charges § 8.3).

## API

| Méthode | Route | Rôle | Réponse |
|---|---|---|---|
| `POST` | `/api/needs` | responsable | la demande + `notified_count` |
| `GET` | `/api/needs/eligible-donors/count?blood_group=O%2B&city=Casablanca&deadline_at=…` | responsable | `{ "count": 12 }` : aperçu **avant** de publier |
| `GET` | `/api/my/notifications` | donneur | liste paginée, non lues en premier |
| `PATCH` | `/api/my/notifications/{id}/read` | donneur | marque comme lue |
| `GET` | `/api/my/eligibility` | donneur | `{ "eligible": false, "next_possible_date": "2027-01-12" }` |

## Côté React (Fati)

- Formulaire « Publier une demande » : sous le bouton, le texte « **12 donneurs éligibles seront alertés** » (appel au compteur ci-dessus), avec une animation du chiffre.
- Après publication : un toast « Demande publiée — 12 donneurs alertés ».
- Espace donneur : une cloche avec un badge du nombre de notifications non lues, et une carte d'alerte avec un bouton **Réserver un créneau** qui mène au créneau de la demande.
- Profil donneur : une carte « Prochain don possible le … » (ou « Vous pouvez donner »).

## Données de démo (seeder)

Pour que la démo montre bien le filtrage, créer des donneurs qui couvrent tous les cas :

| Donneur | Groupe | Dernier don | Ville | Alerté pour « O+ Casablanca 24 h » ? |
|---|---|---|---|---|
| amine@bloodlink.test | O+ | il y a 4 mois | Casablanca | ✅ oui |
| salma@bloodlink.test | O+ | il y a 3 semaines | Casablanca | ❌ dernier don trop récent |
| youssef@bloodlink.test | A+ | il y a 6 mois | Casablanca | ❌ mauvais groupe |
| nora@bloodlink.test | O+ | aucun don | Casablanca | ❌ n'a jamais donné |
| karim@bloodlink.test | O+ | il y a 5 mois | Rabat | ❌ autre ville |

## Tests à écrire (Pest, `tests/Feature/EligibilityTest.php`)

Un test par ligne du tableau ci-dessus, plus :
- la publication d'une demande crée exactement 1 notification pour Amine ;
- republier ou modifier la demande ne recrée pas de doublon ;
- un donneur non éligible reçoit une erreur 422 quand il essaie de réserver.


## Donneur en pause (non éligible pour une période)

- **Réservation bloquée** : `POST /api/appointments` refuse (422, champ `slot_id`) tout donneur non éligible **aujourd'hui**, pour un don comme pour une campagne, même si le créneau est lointain. Aucune tâche planifiée : l'accès revient tout seul quand `nextPossibleDate()` est atteinte.
- **Message « passez le mot »** : à la publication d'une demande, `NotifyEligibleDonors` envoie une notification `relais_besoin` aux donneurs du même groupe (et de la même ville) dont les alertes sont activées, qui ont déjà donné, ont l'âge requis et **ne sont pas éligibles aujourd'hui**. Ceux qui seront éligibles avant la date limite reçoivent l'alerte normale (`alerte_besoin`) à la place. Le relais n'est pas compté dans `notified_count`.
- `GET /api/slots` renvoie `meta.can_book` et `meta.next_possible_date` ; `GET /api/my/eligibility` renvoie `reason`.
