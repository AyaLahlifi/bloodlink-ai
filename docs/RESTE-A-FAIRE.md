# Reste à faire avant le gel du 21 décembre

> Liste unique des tâches restantes, vérifiée sur le code de `develop` le **11/12/2026**.
> Chaque tâche a un identifiant (T1, T2…), une propriétaire, les fichiers concernés, ce qui est attendu et une phrase à donner à Claude Code.
> Quand une tâche est finie : cocher la case, et noter le numéro de la PR.

## Le problème commun

Plusieurs tables existent dans la base (`slots`, `campaigns`, `centers`) mais **aucune route ni aucun écran ne permet de les remplir depuis l'appli**. Aujourd'hui elles ne sont remplies que par `DatabaseSeeder`. La démo marche donc seulement avec les données de démo.

## Ordre de travail

Pour chaque tâche : **Aya fait le backend et met à jour `docs/API.md`**, puis **Fati fait l'écran** à partir de la route documentée (règle de [SETUP.md](SETUP.md#qui-touche-quoi-pour-éviter-les-conflits)).
Aya peut enchaîner T1 → T3 → T5 → T7 pendant que Fati fait l'écran de la tâche précédente.

| Priorité | Tâche                                                               | Qui        | Dépend de | Fait                         |
| -------- | ------------------------------------------------------------------- | ---------- | --------- | ---------------------------- |
| P1       | T1 · `GET /centers`                                                 | Aya        | —         | [x] #41                      |
| P1       | T2 · Choisir le centre d'un responsable / personnel médical (admin) | Fati       | T1        | [ ]                          |
| P1       | T3 · Créneaux côté responsable (API)                                | Aya        | —         | [x] #44 (inclus avec T5)     |
| P1       | T4 · Page « Créneaux » du responsable                               | Fati       | T3        | [ ]                          |
| P1       | T5 · Campagnes côté responsable (API)                               | Aya        | —         | [x] #44                      |
| P1       | T6 · Page « Campagnes » du responsable                              | Fati       | T5        | [ ]                          |
| P1       | T7 · « Participer » à une campagne → vraie réservation (US6)        | Aya + Fati | T3, T5    | [ ] back fait (#45), front à faire |
| P1       | N3 · Réponses aux alertes (nombre de réservations par demande)      | Aya + Fati | —         | [ ] back fait (PR #46), front à faire |
| P2       | T8 · Ajouter un centre (admin)                                      | Aya + Fati | T1        | [ ] back fait (PR #47), front à faire |
| P2       | N4 · Valider une suggestion IA → demande pré-remplie                | Aya + Fati | —         | [ ] back fait (PR #…), front à faire |
| P3       | T9 · Règles d'éligibilité modifiables                               | —          | —         | évolution                    |
| P3       | T10 · Groupe sanguin vérifié lors du don                            | —          | —         | évolution                    |

**Si le temps manque : T1 à T4 en priorité** (sans eux, on ne peut ni créer un responsable rattaché à un centre, ni ouvrir de créneaux). T9 et T10 restent dans le seeder et sont présentées à la soutenance comme des évolutions prévues.

---

## Déjà fait (vérifié dans le code)

- **Seuil de stock modifiable** : `PUT /stocks/{stock}` accepte `threshold` (`StockController::update`) et `EditStockModal.jsx` a le champ. Rien à faire.
- **Rattacher un compte du personnel à un centre** côté backend : `PATCH /users/{user}` accepte `center_id` et l'exige pour `responsable` et `personnel_medical` (`UserController::update`). Il ne manque que l'écran : voir T1 + T2.

## Correction de la note précédente

Les colonnes des campagnes s'appellent **`starts_on` / `ends_on`** (pas `start_date` / `end_date`). Commande correcte pour créer une campagne de démo dans `backend/` avec `php artisan tinker` (vérifier d'abord l'id du centre avec `App\Models\Center::all()`) :

```php
App\Models\Campaign::create(['center_id' => 1, 'title' => "Collecte de fin d'année", 'location' => 'Faculté de médecine, Casablanca', 'starts_on' => '2026-12-18', 'ends_on' => '2026-12-20']);
```

---

## P1 — Bloquant pour la démo

### T1 · `GET /centers` — Aya

**Pourquoi** : l'admin ne peut pas donner le rôle `responsable` ou `personnel_medical`, car il faut choisir un centre et aucune route ne liste les centres. `EditRoleModal.jsx` désactive ces deux rôles en attendant.

- Route dans le groupe `auth:sanctum` (tout utilisateur connecté) : `GET /centers` → `[{ id, name, city }]`, trié par ville puis nom, non paginé.
- Fichiers : `routes/api.php`, nouveau `CenterController`, test `tests/Feature/CenterTest.php`, `docs/API.md`.
- Tests : 401 sans jeton ; format exact de la réponse.

> **Claude Code** : « Fais T1 de docs/RESTE-A-FAIRE.md : ajoute GET /centers avec son contrôleur, son test Pest et la doc dans docs/API.md. »

### T2 · Choisir le centre dans « Modifier le rôle » — Fati

- Fichiers : `frontend/src/api/` (nouveau `centers.js` avec `getCenters`), `components/admin/EditRoleModal.jsx`.
- Réactiver `responsable` et `personnel_medical`. Quand l'un des deux est choisi, afficher un `Select` « Centre » (obligatoire) et envoyer `{ role, center_id }`. Pour `donneur` et `admin`, ne pas envoyer de `center_id`.
- Afficher l'erreur `center_id` renvoyée par Laravel sous le champ.

> **Claude Code** : « Fais T2 de docs/RESTE-A-FAIRE.md : dans EditRoleModal, réactive responsable et personnel médical avec un choix de centre basé sur GET /centers. »

### T3 · Créneaux côté responsable (API) — Aya

**Pourquoi** : `GET /slots` (donneur) existe, mais personne ne peut créer de créneau. Sans ça, la réservation (US6) ne marche qu'avec les créneaux du seeder.

Table `slots` : `center_id`, `campaign_id` (nullable), `starts_at`, `ends_at`, `capacity`.

Routes dans le groupe `role:responsable` :

| Méthode | Route           | Rôle                                                        |
| ------- | --------------- | ----------------------------------------------------------- |
| GET     | `/center/slots` | créneaux à venir du centre, avec le nombre de places prises |
| POST    | `/slots`        | créer un créneau                                            |
| PATCH   | `/slots/{slot}` | modifier                                                    |
| DELETE  | `/slots/{slot}` | supprimer (refusé en 422 s'il a des RDV actifs)             |

- `center_id` = `auth()->user()->center_id`, **jamais pris dans la requête**.
- Validation : `starts_at` dans le futur ; `ends_at` > `starts_at`, le même jour ; `capacity` entre 1 et 50 ; `campaign_id` facultatif, doit être une campagne **du même centre**, et le créneau doit tomber entre `starts_on` et `ends_on`.
- Modifier ou supprimer le créneau d'un autre centre → **403**.
- Tests : création OK ; 403 pour un autre centre ; 403 pour un donneur ; refus si la capacité devient plus petite que le nombre de RDV déjà pris ; suppression refusée s'il y a des RDV actifs.
- Mettre à jour `docs/API.md`.

> **Claude Code** : « Fais T3 de docs/RESTE-A-FAIRE.md : gestion des créneaux par le responsable, avec contrôleur, routes, tests Pest et doc API. »

### T4 · Page « Créneaux » du responsable — Fati

- Fichiers : `pages/manager/Slots.jsx`, `api/slots.js`, route `/responsable/creneaux` dans `AppRouter.jsx`, lien dans `lib/navigation.js`.
- Liste des créneaux à venir groupés par jour (heure, places prises / capacité, campagne éventuelle).
- Formulaire : date, heure de début, heure de fin, nombre de places, campagne (facultatif, liste issue de T5). Toast « Créneau ajouté ».
- Supprimer avec une `Modal` de confirmation ; afficher le message 422 si le créneau a des RDV.

> **Claude Code** : « Fais T4 de docs/RESTE-A-FAIRE.md : page Créneaux du responsable avec liste, formulaire et suppression, en réutilisant les composants ui/. »

### T5 · Campagnes côté responsable (API) — Aya

C'est le **responsable de centre** (Sofia, Hamid) qui crée les campagnes, seulement pour son centre, comme pour les demandes urgentes (US4). L'admin ne gère que les comptes ; le donneur et le visiteur consultent seulement.

Routes dans le groupe `role:responsable` :

| Méthode | Route                   | Rôle                                                               |
| ------- | ----------------------- | ------------------------------------------------------------------ |
| GET     | `/center/campaigns`     | campagnes du centre (passées comprises), les plus récentes d'abord |
| POST    | `/campaigns`            | créer                                                              |
| PATCH   | `/campaigns/{campaign}` | modifier                                                           |
| DELETE  | `/campaigns/{campaign}` | supprimer                                                          |

- `center_id` = `auth()->user()->center_id`, jamais dans la requête.
- Validation : `title` et `location` obligatoires ; `starts_on` ≥ aujourd'hui ; `ends_on` ≥ `starts_on`.
- Campagne d'un autre centre → **403** (avec un test).
- Supprimer une campagne garde ses créneaux (la clé étrangère met `campaign_id` à `null`) : le dire dans `docs/API.md`.

> **Claude Code** : « Fais T5 de docs/RESTE-A-FAIRE.md : gestion des campagnes par le responsable, avec contrôleur, routes, tests Pest (dont le 403 entre centres) et doc API. »

### T6 · Page « Campagnes » du responsable — Fati

- Fichiers : `pages/manager/Campaigns.jsx`, fonctions ajoutées dans `api/campaigns.js`, route `/responsable/campagnes`, lien dans `lib/navigation.js`.
- Liste des campagnes du centre (réutiliser `components/campaigns/CampaignCard.jsx` **sans** `onParticipate`).
- Formulaire Titre / Lieu / Date de début / Date de fin, toast « Campagne publiée ». Modifier et supprimer (confirmation).

> **Claude Code** : « Fais T6 de docs/RESTE-A-FAIRE.md : page Campagnes du responsable en réutilisant CampaignCard. »

### T7 · « Participer » mène à une vraie réservation — Aya + Fati

- **Back (Aya)** : ✅ fait (#45). `GET /slots` accepte un filtre `campaign_id` (comme `blood_request_id` aujourd'hui) et ne renvoie que les créneaux de cette campagne, jusqu'à son dernier jour (même au-delà de 14 jours). Liste vide si la campagne n'a pas de créneau ; 422 si elle n'existe pas. Tests dans `CampaignSlotsTest.php`, doc dans `docs/API.md`.
- **Front (Fati)** : ⏳ à faire. Sur `/campagnes`, « Participer » envoie le donneur connecté vers `/donneur/reserver?campagne=ID` ; `BookAppointment.jsx` lit ce paramètre et appelle `GET /slots?campaign_id=ID`. Si aucun créneau : `EmptyState` « Pas encore de créneau pour cette campagne ».

> **Claude Code** : « Fais la partie front de T7 de docs/RESTE-A-FAIRE.md. »

### N3 · Réponses aux alertes — Aya + Fati

- **Back (Aya)** : ✅ fait (PR #46). Chaque demande de `GET /needs` (et les réponses de `POST` / `PATCH /needs`) a `bookings_count` : réservations reçues pour la demande (RDV en attente, confirmés ou honorés ; les annulés ne comptent pas). Comptage en une seule requête SQL (`withCount`). Tests dans `NeedBookingsTest.php`, doc dans `docs/API.md`.
- **Front (Fati)** : ⏳ à faire. Sur la page « Demandes » du responsable (`Requests.jsx`, `NeedRequestCard`), afficher à côté de « 12 donneurs alertés » : « 3 réservations » (« Aucune réservation » si 0, « 1 réservation » au singulier).

> **Claude Code** : « Fais la partie front de N3 de docs/RESTE-A-FAIRE.md. »

---

## P2 — Si le temps le permet

### T8 · Ajouter un centre — Aya + Fati

- **Back (Aya)** : ✅ fait (PR #47). `POST /centers` (admin) : `name` et `city` obligatoires (ville dans `config('bloodlink.cities')`), `address` facultatif ; 422 si un centre porte déjà ce nom dans la même ville. Crée aussi les 8 lignes de stock du centre (une par groupe, quantité 0, seuil 10) dans la même transaction. Tests dans `CenterTest.php`, doc dans `docs/API.md`.
- **Front (Fati)** : ⏳ à faire. Bouton « Ajouter un centre » dans l'espace admin, avec une `Modal` (Nom, Ville en liste issue de `GET /cities`, Adresse facultative). Toast « Centre ajouté » ; le nouveau centre apparaît aussitôt dans le choix du centre de « Modifier le rôle » (T2).

> **Claude Code** : « Fais la partie front de T8 de docs/RESTE-A-FAIRE.md. »

### N4 · Valider une suggestion IA → demande pré-remplie — Aya + Fati

But : quand le responsable **valide** une suggestion « risque de pénurie » du tableau de bord, il arrive sur le formulaire « Publier un besoin » déjà rempli, avec un message rédigé par l'IA. Il relit, modifie s'il veut, puis publie (ou ne publie pas). L'IA propose, le responsable décide.

- **Back (Aya)** : ✅ fait (PR #…).
  - `GET /ai/suggestions` (et la réponse de `PATCH /ai/suggestions/{id}`) renvoie `suggested_need: {blood_group, quantity, urgency}` pour un risque de pénurie (`null` pour un message d'alerte) : `quantity` = poches qui manqueront, `urgency` = `24h` (risque demain), `48h` (dans 2 jours) ou `72h` (plus tard).
  - `POST /needs` accepte `ai_suggestion_id` (facultatif) : la suggestion validée est reliée à la demande publiée (`blood_request_id`). 422 si elle n'est pas validée, vient d'un autre centre ou a déjà servi.
  - Tests dans `ForecastTest.php`, doc dans `docs/API.md`.
- **Front (Fati)** : ⏳ à faire.
  1. `AiSuggestions.jsx` : après un « Valider » réussi d'une suggestion qui a `suggested_need`, aller sur `/responsable/stocks#publier-demande` avec `navigate(..., { state: { fromSuggestion: { id, ...suggested_need } } })`. Pour « Rejeter », rien ne change.
  2. `Stocks.jsx` : lire `location.state?.fromSuggestion` et le passer à `<PublishNeedForm initialNeed={...} />`. Le défilement vers `#publier-demande` existe déjà. Vider le `state` après lecture (`navigate(location.pathname + location.hash, { replace: true, state: null })`) pour qu'un rafraîchissement de la page ne re-remplisse pas le formulaire.
  3. `PublishNeedForm.jsx` : nouvelle prop facultative `initialNeed`. Si elle est présente : remplir `blood_group`, `quantity`, `urgency` ; lancer **une fois** la génération du message IA (la même fonction que le bouton IA) ; afficher un bandeau « Pré-rempli depuis la suggestion de l'IA : vérifiez avant de publier » avec un bouton « Annuler » qui vide le formulaire. À la publication, envoyer `ai_suggestion_id: initialNeed.id` dans `createNeed`. Le responsable peut tout modifier avant de publier.
  4. Si Gemini ne répond pas, le texte de secours s'affiche comme aujourd'hui (rien de spécial à faire).

> **Claude Code** : « Fais la partie front de N4 de docs/RESTE-A-FAIRE.md. »

---

## P3 — Évolutions à présenter à la soutenance (ne pas coder avant le gel)

### T9 · Règles d'éligibilité modifiables

Il **n'existe pas** de table `eligibility_rules` dans le code. Les délais sont fixés dans `backend/config/bloodlink.php` : `min_days_between_donations` = 56 jours (homme) et 84 jours (femme), utilisés par `EligibilityService` (US12). Évolution : une table avec `validated_by`, et un écran pour le personnel médical.

### T10 · Groupe sanguin vérifié lors du don

Il **n'existe pas** de colonnes `blood_group_verified` ni `observed_blood_group`. `POST /donations` reprend le groupe déclaré dans `donor_profiles`. Évolution : migration, puis un champ « groupe observé » dans l'enregistrement du don, qui corrige le profil du donneur.

---

## Après le gel (22 → 30 déc)

- [ ] Tous les tests passent : `php artisan test` dans `backend/`, `npm run build` dans `frontend/`.
- [ ] `develop` fusionnée dans `main`.
- [ ] Parcours de démo répété du début à la fin avec les comptes de test.