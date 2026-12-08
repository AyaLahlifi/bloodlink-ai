# Contrat d'API (backend ↔ frontend)

Base : `http://localhost:8000/api` · En-têtes : `Accept: application/json` et `Authorization: Bearer <token>` (sauf routes publiques).
Statut de chaque route : ⏳ prévue · 🚧 en cours · ✅ disponible sur `develop`. **Aya met ce fichier à jour dans chaque PR backend.**

## Auth et profil

| Statut | Méthode | Route       | Rôle     | Corps → Réponse                                                                                               |
| ------ | ------- | ----------- | -------- | ------------------------------------------------------------------------------------------------------------- |
| ✅     | POST    | `/register` | public   | `{name, email, password, password_confirmation, phone, city, blood_group, sex, birth_date}` → `{token, user}` |
| ✅     | POST    | `/login`    | public   | `{email, password}` → `{token, user}`                                                                         |
| ✅     | GET     | `/me`       | connecté | → `user` (avec `donor_profile` si donneur)                                                                    |
| ✅     | PUT     | `/me`       | connecté | `{name?, phone?, city?, blood_group?, sex?, birth_date?, availability?, alerts_enabled?}` → `user`            |
| ✅     | POST    | `/logout`   | connecté | → 204                                                                                                         |

## Besoins et stocks

| Statut | Méthode | Route                          | Rôle        | Corps → Réponse                                                                                                                                                                                                                                                                                |
| ------ | ------- | ------------------------------ | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ✅     | GET     | `/needs?city=&blood_group=`    | public      | → liste des demandes `ouverte` non dépassées, les plus urgentes d'abord `[{id, blood_group, quantity, urgency, city, message, status, requested_at, deadline_at, notified_count, center:{id, name, city}}]` (filtre `center_id` aussi accepté)                                                 |
| ✅     | POST    | `/needs`                       | responsable | `{blood_group, quantity, urgency: "24h" \| "48h" \| "72h", deadline_at?, city?, message?}` → demande (201). Sans `deadline_at` : maintenant + urgence. La publication alerte automatiquement les donneurs éligibles (US12) ; la réponse contient `notified_count` (nombre de donneurs alertés) |
| ✅     | PATCH   | `/needs/{id}`                  | responsable | `{status: "satisfaite" \| "annulee"}` → demande (422 si déjà clôturée)                                                                                                                                                                                                                         |
| ✅     | GET     | `/needs/eligible-donors/count` | responsable | `?blood_group&city&deadline_at` → `{count}`                                                                                                                                                                                                                                                    |
| ✅     | GET     | `/stocks`                      | responsable | → stocks du centre `[{id, blood_group, quantity, threshold, level: "suffisant" \| "faible" \| "critique", updated_at}]`                                                                                                                                                                        |
| ✅     | PUT     | `/stocks/{id}`                 | responsable | `{quantity, threshold?}` → stock                                                                                                                                                                                                                                                               |

## Donneur

| Statut | Méthode | Route                                 | Rôle    | Corps → Réponse                                                                                                                                                                                                                                                                                                 |
| ------ | ------- | ------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ✅     | GET     | `/my/notifications?page=`             | donneur | → liste paginée, non lues d'abord puis les plus récentes : `{ data: [{id, type, message, blood_request, appointment, read_at, created_at}], meta: {current_page, last_page, total, unread_count} }`. `blood_request` a le même format que dans `/needs` (avec `center`) ; `appointment` vaut `null` jusqu'à US6 |
| ✅     | PATCH   | `/my/notifications/{id}/read`         | donneur | → 204 (404 si la notification appartient à un autre donneur ; une 2ᵉ lecture garde la date de la 1ʳᵉ)                                                                                                                                                                                                           |
| ✅     | PATCH   | `/my/notifications/read-all`          | donneur | → 204 (marque toutes ses notifications non lues comme lues)                                                                                                                                                                                                                                                     |
| ✅     | GET     | `/my/eligibility`                     | donneur | → `{eligible, next_possible_date, last_donation_at}`                                                                                                                                                                                                                                                            |
| ✅     | GET     | `/slots?center_id=&blood_request_id=` | donneur | → créneaux avec `remaining`                                                                                                                                                                                                                                                                                     |
| ✅     | POST    | `/appointments`                       | donneur | `{slot_id, blood_request_id?}` → RDV (422 si non éligible ou complet)                                                                                                                                                                                                                                           |
| ✅     | PATCH   | `/appointments/{id}/cancel`           | donneur | → RDV h                                                                                                                                                                                                                                                                                                         |
| ✅     | GET     | `/my/appointments`                    | donneur | → RDV à venir et passés                                                                                                                                                                                                                                                                                         |
| ⏳     | GET     | `/my/donations`                       | donneur | → historique des dons                                                                                                                                                                                                                                                                                           |

## Responsable : tableau de bord et IA

| Statut | Méthode | Route                     | Rôle                   | Corps → Réponse                                                                                                          |
| ------ | ------- | ------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| ✅     | GET     | `/dashboard`              | responsable            | → `{stats:{total_stock, open_requests, today_appointments, alerts}, stocks_by_group, demand_series, today_appointments}` |
| ✅     | GET     | `/appointments?date=`     | responsable            | → RDV du centre                                                                                                          |
| ✅     | PATCH   | `/appointments/{id}`      | responsable, personnel | `{status}`                                                                                                               |
| ⏳     | POST    | `/donations`              | personnel              | `{appointment_id, volume_ml}` → don                                                                                      |
| ⏳     | POST    | `/ai/suggestions`         | responsable            | `{blood_group, quantity, urgency, city}` → `{id, alert_text, proposed_actions[], fallback: bool}`                        |
| ⏳     | PATCH   | `/ai/suggestions/{id}`    | responsable            | `{status: "validee" \| "rejetee", alert_text?}`                                                                          |
| ⏳     | GET     | `/forecasts?blood_group=` | responsable            | → `{history:[{date, quantity}], forecast:[{date, predicted}]}`                                                           |

## Admin

| Statut | Méthode | Route          | Rôle  | Corps → Réponse                                                                                   |
| ------ | ------- | -------------- | ----- | ------------------------------------------------------------------------------------------------- |
| ✅     | GET     | `/users?role=` | admin | → liste paginée                                                                                   |
| ✅     | PATCH   | `/users/{id}`  | admin | `{role, center_id?}` → `user` (`center_id` obligatoire pour `responsable` et `personnel_medical`) |
| ✅     | DELETE  | `/users/{id}`  | admin | → 204                                                                                             |

## Formats communs

- Dates : ISO 8601 (`2026-11-20T09:30:00+01:00`). C'est React qui les formate en français.
- Erreur de validation (422) : `{ "message": "…", "errors": { "champ": ["…"] } }`
- 401 : non connecté → React redirige vers `/login`. 403 : mauvais rôle.
- Listes paginées : `{ data: [...], meta: { current_page, last_page, total } }`

- Listes paginées : `{ data: [...], meta: { current_page, last_page, total } }` (certaines listes ajoutent un champ dans `meta`, ex. `unread_count` pour `/my/notifications`)
