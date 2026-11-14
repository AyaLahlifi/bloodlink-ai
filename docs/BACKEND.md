# Backend — feuille de route d'Aya (Laravel 13 + MySQL)

Le backend est une **API JSON pure** : pas de vues Blade, React affiche tout. L'authentification se fait par jetons **Sanctum** (Bearer).

## Étape 0 — Squelette (`chore/setup-backend`)

À la racine du dépôt :

```bash
laravel new backend
```

Répondre : *Starter kit* → **None**, *Testing* → **Pest**, *Database* → **MySQL**, *Run migrations* → **No**.

```bash
cd backend
```

```bash
php artisan install:api
```

```bash
php artisan config:publish cors
```

Dans `backend/.env` (copier ensuite les mêmes clés **sans valeurs secrètes** dans `.env.example`) :

```dotenv
APP_NAME="BloodLink AI"
APP_URL=http://localhost:8000
APP_LOCALE=fr
FRONTEND_URL=http://localhost:5173

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=bloodlink
DB_USERNAME=bloodlink
DB_PASSWORD=bloodlink_dev

QUEUE_CONNECTION=sync          # "database" + php artisan queue:work plus tard

# IA : jamais côté React
AI_API_KEY=
AI_MODEL=
FORECAST_SERVICE_URL=http://127.0.0.1:8001
```

Dans `config/cors.php` : `'allowed_origins' => [env('FRONTEND_URL')]`.

```bash
php artisan migrate
```

```bash
php artisan serve
```

http://localhost:8000/up doit répondre. → **PR vers `develop`.**

## Organisation du code

```
app/
├── Models/                 un modèle par classe du diagramme
├── Http/
│   ├── Controllers/Api/    un contrôleur par ressource
│   ├── Requests/           une FormRequest par création / modification (validation)
│   ├── Resources/          format JSON renvoyé à React
│   └── Middleware/EnsureRole.php   alias "role" dans bootstrap/app.php
├── Services/
│   ├── EligibilityService.php      règles d'éligibilité (US12)
│   ├── AiService.php               appel à l'API d'IA + texte de repli si indisponible
│   └── ForecastService.php         appel au service Python + repli (moyenne mobile)
├── Jobs/NotifyEligibleDonors.php
└── Policies/                       ex. un responsable ne modifie que les stocks de SON centre
config/bloodlink.php                paramètres d'éligibilité (voir eligibilite-notifications.md)
```

## Étape 1 — Base de données (`feature/bdd-migrations`)

Ordre des migrations (à cause des clés étrangères) — un modèle + migration + factory + seeder par commande :

```bash
php artisan make:model Center -mfs
```

Puis de la même façon : `DonorProfile`, `Stock`, `BloodRequest`, `Campaign`, `Slot`, `Appointment`, `Donation`, `Notification`, `DemandForecast`, `AiSuggestion`.

Les colonnes sont dans [diagramme-classes.md](diagramme-classes.md#correspondance-avec-les-tables-mysql). Points d'attention :
- `users` : ajouter `role` (enum), `phone`, `city`, `center_id` (nullable, FK `centers`) via une **nouvelle** migration.
- Groupes sanguins, statuts et urgences : utiliser des **Enums PHP** (`app/Enums/BloodGroup.php`, etc.) castés dans les modèles, pas des chaînes libres.
- `stocks` : contrainte unique (`center_id`, `blood_group`).
- `notifications` : contrainte unique (`user_id`, `blood_request_id`), ce qui évite les doublons d'alerte.
- `donations.donated_at` indexé (requête d'éligibilité).

**Seeders** = les données des maquettes : centres Casablanca et Rabat ; stocks Casablanca O+ 24/20, O− 6/10, A+ 18/15, A− 9/10, B+ 21/12, B− 18/10 ; 3 demandes ouvertes ; 30 jours de demandes O+ clôturées (historique pour le graphique) ; les donneurs du tableau de [eligibilite-notifications.md](eligibilite-notifications.md#données-de-démo-seeder).

```bash
php artisan migrate:fresh --seed
```

Vérifier dans Workbench.

## Étape 2 — Comptes et rôles : US1, US9

- `AuthController` : `register` (crée toujours un **donneur** + son `donor_profile`), `login` (renvoie `token` + `user`), `me`, `logout`.
- `EnsureRole` : `role:responsable`, `role:admin,responsable`…
- `UserController` (admin) : liste, changement de rôle, suppression.
- `ProfileController` : `PUT /api/me` (profil donneur, préférences d'alertes).

## Étape 3 — Parcours principal : US2, US3, US4, US12, US5, US6

`StockController` → `NeedController` (publication + Job d'alerte) → `NotificationController` → `SlotController` → `AppointmentController` (vérifie places restantes + éligibilité dans une **transaction**).

## Étape 4 — Tableau de bord + IA : US7, US8

- `DashboardController` : les 4 chiffres des StatCards, les stocks par groupe, les RDV du jour, la série O+.
- `AiSuggestionController` : `AiService` envoie **uniquement** groupe, quantité, ville, délai (jamais de nom, téléphone ou e-mail). Si l'API échoue ou n'a pas de clé : texte modèle de repli, et la publication fonctionne quand même.

## Étape 5 — Historique + prévisions : US10, US11

- `GET /api/my/donations`, `GET /api/my/appointments`.
- `forecast-service/` (FastAPI + TimesFM) ; Laravel agrège `blood_requests` par jour et par groupe, appelle `POST /forecast`, enregistre `demand_forecasts`, crée une `ai_suggestion` de type `risque_penurie` si prévision > stock.

## Règles qualité

- Chaque route ajoutée → une ligne dans [API.md](API.md) **dans la même PR** (c'est ce que Fati utilise).
- Un test Pest par règle métier (`php artisan test`). Tester les routes à la main avec Thunder Client.
- Erreurs toujours en JSON : `{ "message": "...", "errors": { "champ": ["..."] } }` (c'est le format par défaut de Laravel pour les requêtes `Accept: application/json`).
