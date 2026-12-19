# Contrat d'API (backend ↔ frontend)

Base : `http://localhost:8000/api` · En-têtes : `Accept: application/json` et `Authorization: Bearer <token>` (sauf routes publiques).
Statut de chaque route : ⏳ prévue · 🚧 en cours · ✅ disponible sur `develop`. **Aya met ce fichier à jour dans chaque PR backend.**

## Auth et profil

| Statut | Méthode | Route | Rôle | Corps → Réponse |
| ------ | ------- | ----- | ---- | --------------- |
| ✅ | POST | `/register` | public | `{name, email, password, password_confirmation, phone, city, blood_group, sex, birth_date}` → `{token, expires_at, user}`. Règles : `password` 8 à 64 caractères avec minuscule, majuscule, chiffre et symbole (+ `password_confirmation` identique) ; `email` au format `nom@domaine.ext`, enregistré en minuscules ; `phone` marocain (05/06/07 + 8 chiffres, `+212` et espaces acceptés), renvoyé au format `06XXXXXXXX` ; `city` dans la liste `GET /cities` ; `name` : lettres, espaces, `'` et `-`. Messages d'erreur en français dans `errors` |
| ✅ | POST | `/forgot-password` | public | `{email}` → `{message}`. **Toujours la même réponse 200**, que le compte existe ou non (on ne révèle pas quels e-mails sont inscrits). Si le compte existe : e-mail avec un lien vers `FRONTEND_URL/reinitialiser-mot-de-passe?token=…&email=…`, valable 60 min. Limité à 5 demandes par minute |
| ✅ | POST | `/reset-password` | public | `{token, email, password, password_confirmation}` → `{message}`. Mêmes règles que `/register` pour `password`. Lien invalide, déjà utilisé ou expiré → 422 sur `token`. Toutes les sessions du compte sont déconnectées. Limité à 10 essais par minute |
| ✅ | POST | `/login` | public | `{email, password}` → `{token, expires_at, user}`. E-mail insensible aux majuscules. Limité à 10 essais par minute. Le jeton dure **7 jours pour un donneur** et **8 h pour le personnel médical, les responsables et l'admin** (`config/bloodlink.php`, `token_lifetime_hours`) |
| ✅ | GET | `/cities` | public | → `["Agadir", "Al Hoceïma", …]` : villes du Maroc acceptées à l'inscription et dans le profil |
| ✅ | GET | `/me` | connecté | → `user` (avec `donor_profile` si donneur) |
| ✅ | PUT | `/me/password` | connecté | `{current_password, password, password_confirmation}` → `{message}`. Mêmes règles que `/register` pour `password` ; doit être différent de l'ancien ; `current_password` faux → 422. Les **autres** sessions sont déconnectées, la session actuelle reste ouverte. Limité à 5 essais par minute |
| ✅ | PUT | `/me` | connecté | `{name?, phone?, city?, blood_group?, sex?, birth_date?, availability?, alerts_enabled?}` → `user`. Mêmes règles que `/register` pour `name`, `phone` et `city` |
| ✅ | POST | `/logout` | connecté | → 204 |

## Besoins et stocks

| Statut | Méthode | Route | Rôle | Corps → Réponse |
| ------ | ------- | ----- | ---- | --------------- |
| ✅ | GET | `/needs?city=&blood_group=` | public | → liste des demandes `ouverte` non dépassées, les plus urgentes d'abord `[{id, blood_group, quantity, urgency, city, message, status, requested_at, deadline_at, notified_count, bookings_count, center:{id, name, city}}]` (filtre `center_id` aussi accepté). `bookings_count` (N3) = réservations reçues pour la demande : RDV liés à la demande, sauf les annulés (en attente, confirmés et honorés comptent) |
| ✅ | GET | `/campaigns?city=` | public | US2 : → campagnes en cours ou à venir (fin ≥ aujourd'hui), triées par date de début, tableau non paginé : `[{id, title, location, starts_on: "AAAA-MM-JJ", ends_on: "AAAA-MM-JJ", center: {id, name, city}}]`. `city` facultatif (ville du centre) |
| ✅ | POST | `/needs` | responsable | `{blood_group, quantity, urgency: "24h" \| "48h" \| "72h", deadline_at?, city?, message?, ai_suggestion_id?}` → demande (201). Sans `deadline_at` : maintenant + urgence. `ai_suggestion_id` (N4, facultatif) : suggestion « risque de pénurie » **validée** de ce centre et pas encore utilisée ; elle est reliée à la demande (`blood_request_id`). Sinon 422 sur `ai_suggestion_id`. La publication alerte automatiquement les donneurs éligibles (US12) ; la réponse contient `notified_count` (nombre de donneurs alertés) et `bookings_count` (0 à la création) |
| ✅ | PATCH | `/needs/{id}` | responsable | `{status: "satisfaite" \| "annulee"}` → demande, avec `bookings_count` (422 si déjà clôturée) |
| ✅ | GET | `/needs/eligible-donors/count` | responsable | `?blood_group&city&deadline_at` → `{count}` |
| ✅ | GET | `/stocks` | responsable | → stocks du centre `[{id, blood_group, quantity, threshold, level: "suffisant" \| "faible" \| "critique", updated_at}]` |
| ✅ | PUT | `/stocks/{id}` | responsable | `{quantity, threshold?}` → stock |

## Créneaux (responsable)

Le centre est toujours celui du responsable connecté (jamais envoyé dans la requête). Créneau d'un autre centre → 403.

| Statut | Méthode | Route | Rôle | Corps → Réponse |
| ------ | ------- | ----- | ---- | --------------- |
| ✅ | GET | `/center/slots` | responsable | → créneaux à venir du centre, triés par date : `[{id, starts_at, ends_at, capacity, remaining, campaign:{id, title, location} \| null}]`. `remaining` = places encore libres |
| ✅ | POST | `/slots` | responsable | `{starts_at, ends_at, capacity, campaign_id?}` → 201 + créneau. Règles : `starts_at` dans le futur ; `ends_at` après `starts_at`, le même jour ; `capacity` de 1 à 50 ; `campaign_id` facultatif, campagne du même centre, et le créneau doit tomber entre `starts_on` et `ends_on` |
| ✅ | PATCH | `/slots/{id}` | responsable | mêmes champs, tous facultatifs → créneau. 422 si `capacity` devient plus petite que le nombre de RDV déjà pris ; 403 si autre centre |
| ✅ | DELETE | `/slots/{id}` | responsable | → 204. 422 si le créneau a des RDV actifs (en attente ou confirmés) ; 403 si autre centre |

## Campagnes (responsable)

| Statut | Méthode | Route | Rôle | Corps → Réponse |
| ------ | ------- | ----- | ---- | --------------- |
| ✅ | GET | `/center/campaigns` | responsable | → toutes les campagnes du centre (passées comprises), les plus récentes d'abord : `[{id, title, location, starts_on, ends_on, slots_count}]` |
| ✅ | POST | `/campaigns` | responsable | `{title, location, starts_on, ends_on}` → campagne (201). `starts_on` ≥ aujourd'hui, `ends_on` ≥ `starts_on`. Le centre vient du compte connecté |
| ✅ | PATCH | `/campaigns/{id}` | responsable | mêmes champs → campagne. 403 si autre centre ; 422 si des créneaux de la campagne sortiraient des nouvelles dates |
| ✅ | DELETE | `/campaigns/{id}` | responsable | → 204. 403 si autre centre. Les créneaux restent, sans campagne (`campaign: null`) |

## Donneur

| Statut | Méthode | Route | Rôle | Corps → Réponse |
| ------ | ------- | ----- | ---- | --------------- |
| ✅ | GET | `/my/notifications?page=` | donneur | → liste paginée, non lues d'abord puis les plus récentes : `{ data: [{id, type, message, blood_request, appointment, read_at, created_at}], meta: {current_page, last_page, total, unread_count} }`. `blood_request` a le même format que dans `/needs` (avec `center`, sans `bookings_count`) ; `appointment` vaut `{id, status, reserved_at}` pour les confirmations et annulations de RDV, sinon `null`. Types : `alerte_besoin`, `relais_besoin` (donneur du même groupe momentanément non éligible : « prévenez vos proches », pas de réservation possible), `confirmation_rdv`, `rappel_rdv`, `annulation_rdv` |
| ✅ | PATCH | `/my/notifications/{id}/read` | donneur | → 204 (404 si la notification appartient à un autre donneur ; une 2ᵉ lecture garde la date de la 1ʳᵉ) |
| ✅ | PATCH | `/my/notifications/read-all` | donneur | → 204 (marque toutes ses notifications non lues comme lues) |
| ✅ | GET | `/my/eligibility` | donneur | → `{eligible, reason, next_possible_date, last_donation_at}`. `reason` : `null` si éligible, sinon `delai` (dernier don trop récent), `age` ou `profil` |
| ✅ | GET | `/slots?center_id=&blood_request_id=&campaign_id=` | donneur | → créneaux à venir triés par date : `[{id, starts_at, ends_at, capacity, remaining, center:{id, name, city, address}, campaign:{id, title, location} \| null}]`. Sans filtre : 14 prochains jours. Avec `blood_request_id` : centre de la demande, jusqu'à sa date limite. Avec `campaign_id` (T7, bouton « Participer ») : seulement les créneaux de la campagne, jusqu'à son dernier jour ; liste vide si elle n'a pas encore de créneau ; 422 si la campagne n'existe pas. Créneau complet = `remaining: 0`. `meta: {can_book, next_possible_date}` : `can_book` vaut `false` tant que le donneur n'est pas éligible (la réservation d'un don **ou** d'une campagne est alors refusée en 422, même pour un créneau lointain) ; `next_possible_date` = date à partir de laquelle il pourra réserver (`null` sinon) |
| ✅ | POST | `/appointments` | donneur | `{slot_id, blood_request_id?}` → 201 + RDV `{id, status, reserved_at, can_cancel, slot, blood_request}`. 422 sur `slot_id` si passé, complet, non éligible (« Prochain don possible le jj/mm/aaaa ») ou RDV déjà à venir ; 422 sur `blood_request_id` si demande close |
| ✅ | PATCH | `/appointments/{id}/cancel` | donneur | → RDV avec `status: "annule"`. 404 si ce n'est pas le sien, 422 s'il est passé ou déjà annulé |
| ✅ | GET | `/my/appointments` | donneur | → `[RDV]` du plus récent au plus ancien. Le front sépare « à venir » / « passés » avec `slot.starts_at` et affiche « Annuler » si `can_cancel`. Statuts : `en_attente`, `confirme`, `annule`, `honore` |
| ✅ | GET | `/my/donations` | donneur | US10 : → `[{id, blood_group, volume_ml, status: "valide", donated_at: "AAAA-MM-JJ", appointment_id, center: {id, name, city}}]` du plus récent au plus ancien. Le nombre de dons = la longueur de la liste |

## Responsable : tableau de bord et IA

| Statut | Méthode | Route | Rôle | Corps → Réponse |
| ------ | ------- | ----- | ---- | --------------- |
| ✅ | GET | `/dashboard?blood_group=` | responsable | → `{stats:{total_stock, open_requests, today_appointments, alerts}, stocks_by_group:[stock], demand_series:{blood_group, history:[{date, quantity}], forecast:[{date, predicted}]}, today_appointments:[RDV centre]}`. `blood_group` par défaut `O+` ; `history` = 5 derniers jours ; `forecast` = 3 prochains jours (vide tant que `forecasts:generate` n'a pas tourné) ; `today_appointments` sans les annulés |
| ✅ | GET | `/appointments?date=` | responsable, personnel | → RDV du centre ce jour-là (défaut : aujourd'hui), triés par heure : `[{id, status, starts_at, ends_at, donor:{id, name, phone, blood_group}, blood_request:{id, blood_group, urgency} \| null, can_record_donation}]`. Annulés inclus. `can_record_donation` vaut `true` le jour du RDV (ou après) s'il n'est ni annulé ni honoré : le front affiche alors le bouton « Enregistrer le don » (`POST /donations`) |
| ✅ | PATCH | `/appointments/{id}` | responsable, personnel | `{status: "confirme" \| "annule"}` → RDV centre. Notifie le donneur. 422 si transition impossible ou RDV passé ; 404 si autre centre |
| ✅ | POST | `/donations` | responsable, personnel | US10 : `{appointment_id, volume_ml?}` (100 à 500, défaut 450) → 201 + `{donation, stock: {id, blood_group, quantity, threshold, level}}`. Le RDV passe à `honore` et le stock du groupe du donneur gagne 1 poche. 422 (`errors.appointment_id`) si le RDV est annulé, déjà honoré, d'un jour futur, ou si le donneur n'est pas encore éligible (le message donne la date possible). 404 si le RDV est d'un autre centre |
| ✅ | GET | `/forecasts?blood_group=` | responsable | → `{blood_group, generated_at, history:[{date, quantity}], forecast:[{date, predicted}], stock:{quantity, threshold, level} \| null}`. `blood_group` par défaut `O+` ; `history` = 30 derniers jours ; `forecast` = 3 prochains jours (vide tant que `forecasts:generate` n'a pas tourné) |
| ✅ | POST | `/forecasts/refresh` | responsable | Recalcule les prévisions du centre → `{source: "timesfm" \| "moyenne_mobile", generated_at, risks: ["O+", ...]}` |
| ✅ | GET | `/ai/suggestions?status=&type=` | responsable | → `[{id, type, blood_group, alert_text, proposed_actions[], priority, suggested_need, blood_request_id, status, reviewed_by, created_at, updated_at}]`. Par défaut `status=en_attente` ; type `risque_penurie` (US11) ou `message_alerte` (US8). `suggested_need` (N4) : `{blood_group, quantity, urgency}` pour pré-remplir « Publier un besoin » (poches manquantes ; urgence 24h / 48h / 72h selon le jour du risque), `null` pour un message d'alerte. `blood_request_id` : demande publiée depuis cette suggestion, ou `null` |
| ✅ | POST | `/ai/suggestions` | responsable | `{blood_group, quantity, urgency, city}` → `{id, alert_text, proposed_actions[], fallback: bool}` (US8) |
| ✅ | PATCH | `/ai/suggestions/{id}` | responsable | `{status: "validee" \| "rejetee", alert_text?}` → suggestion. 422 si déjà traitée, 404 si autre centre |

## Admin

| Statut | Méthode | Route | Rôle | Corps → Réponse |
| ------ | ------- | ----- | ---- | --------------- |
| ✅ | GET | `/users?role=` | admin | → liste paginée |
| ✅ | PATCH | `/users/{id}` | admin | `{role, center_id?}` → `user` (`center_id` obligatoire pour `responsable` et `personnel_medical`). Si le rôle change, les jetons du compte sont supprimés : la personne doit se reconnecter et reçoit un jeton de la durée de son nouveau rôle |
| ✅ | DELETE | `/users/{id}` | admin | → 204 |
| ✅ | GET | `/centers` | connecté | → `[{id, name, city}]` trié par ville puis par nom, non paginé (listes déroulantes, ex. rattacher un responsable à un centre) |
| ✅ | POST | `/centers` | admin | T8 : `{name, city, address?}` → 201 + `{id, name, city, address, stocks_count: 8}`. Crée aussi les 8 stocks du centre (un par groupe, 0 poche, seuil 10) dans la même transaction. `city` dans la liste `GET /cities` ; 422 si un centre porte déjà ce nom dans la même ville (`errors.name`). Messages d'erreur en français |

## Formats communs

- Dates : ISO 8601 (`2026-11-20T09:30:00+01:00`). C'est React qui les formate en français.
- Erreur de validation (422) : `{ "message": "…", "errors": { "champ": ["…"] } }`
- 401 : non connecté, ou jeton expiré (7 jours pour un donneur, 8 h pour les autres rôles), ou supprimé parce que l'admin a changé le rôle du compte → React redirige vers `/login`. 403 : mauvais rôle.
- 429 : trop d'essais (`/login` : 10 par minute ; `/register` : 5 par minute ; `POST /ai/suggestions` : 10 par minute) → `{ "message": "Trop de tentatives. Réessayez dans une minute." }`
- Toutes les réponses ont les en-têtes de sécurité `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` et `Referrer-Policy: no-referrer`.
- Listes paginées : `{ data: [...], meta: { current_page, last_page, total } }` (certaines listes ajoutent un champ dans `meta`, ex. `unread_count` pour `/my/notifications`)