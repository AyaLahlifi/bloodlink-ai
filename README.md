# BloodLink AI

**Plateforme web de gestion et de coordination des dons de sang, assistée par l'intelligence artificielle.**

BloodLink AI met en relation les centres de transfusion et les donneurs. La plateforme permet de suivre les stocks de sang, publier des besoins urgents, notifier les donneurs éligibles et organiser les rendez-vous de don. Elle intègre également des fonctions d'assistance par IA pour la rédaction des alertes et la prévision de la demande.

> **Projet académique — prototype de démonstration.** Les données utilisées sont fictives. Les règles d'éligibilité sont des règles de démonstration : l'aptitude réelle au don doit être confirmée par le centre. L'IA n'effectue aucune décision médicale.

## Fonctionnalités principales

- **Gestion des stocks :** suivi des quantités par groupe sanguin et seuils d'alerte.
- **Besoins urgents :** publication de demandes par les responsables des centres.
- **Mobilisation des donneurs :** recherche et notification des donneurs répondant aux critères de la demande.
- **Rendez-vous :** consultation des créneaux disponibles et réservation par les donneurs.
- **Suivi des dons :** gestion des rendez-vous par le personnel du centre, enregistrement des dons et mise à jour des stocks.
- **Campagnes :** publication et consultation des campagnes de don.
- **Tableaux de bord :** indicateurs pour le suivi de l'activité des centres.
- **Assistance IA :** proposition de textes d'alerte via l'API Gemini.
- **Prévisions :** estimation de la demande de sang pour les trois prochains jours avec TimesFM, via un service Python. Un mécanisme de repli est prévu si le service de prévision est indisponible.
- **Gestion des accès :** espaces adaptés aux visiteurs, donneurs, responsables, personnels médicaux et administrateurs.

## Technologies

| Couche | Technologies |
|---|---|
| Backend | PHP 8.4, Laravel 13, Laravel Sanctum, Eloquent |
| Base de données | MySQL 8 |
| Frontend | React 19, Vite, Tailwind CSS 4, React Router, Axios, Recharts |
| IA — rédaction | API Gemini |
| IA — prévision | Python, FastAPI, TimesFM 2.5, PyTorch |
| Outils | Git, GitHub, VS Code, Figma |

## Architecture et fonctionnement

BloodLink AI suit une architecture client-serveur. Les utilisateurs interagissent avec l'interface React ; le backend Laravel traite les demandes, applique les règles métier et communique avec la base de données ainsi qu'avec les services d'IA.

### Schéma global de l'application

```mermaid
flowchart TD
    U["Utilisateurs<br/>Donneurs · Centres de transfusion · Administrateurs"]
    FE["Frontend React<br/>Interface web"]
    API["Backend Laravel<br/>API REST"]
    AUTH["Laravel Sanctum<br/>Authentification et protection des routes"]
    LOGIC["Logique métier<br/>Besoins · Stocks · Donneurs · Rendez-vous · Dons"]
    DB[("Base de données MySQL<br/>Utilisateurs · Stocks · Besoins · Rendez-vous · Dons")]
    GEM["API Gemini<br/>Aide à la rédaction des alertes"]
    TS["Service Python FastAPI<br/>TimesFM — prévision de la demande"]
    OUT["Résultats affichés dans React<br/>Tableaux de bord · Alertes · Prévisions · Suivi"]

    U --> FE
    FE <-->|"Requêtes et réponses HTTP / JSON"| API
    API --> AUTH
    AUTH --> LOGIC
    LOGIC <-->|"Lecture / écriture via Eloquent"| DB
    LOGIC -->|"Génération de texte"| GEM
    LOGIC -->|"Demande de prévision"| TS
    GEM --> API
    TS --> API
    API --> OUT
    OUT --> FE
    FE --> U
```

### Déroulement d'un scénario

1. **Connexion :** l'utilisateur ouvre l'application React et s'authentifie. Laravel Sanctum protège les routes réservées aux utilisateurs connectés.
2. **Envoi d'une demande :** le frontend transmet les informations à l'API Laravel au format JSON.
3. **Traitement :** Laravel vérifie les données et les autorisations, puis exécute les règles métier liées aux stocks, aux besoins, aux donneurs ou aux rendez-vous.
4. **Accès aux données :** Eloquent effectue les opérations nécessaires dans MySQL.
5. **Assistance IA :** lorsque la fonctionnalité est sollicitée, Laravel communique avec Gemini pour proposer un texte d'alerte ou avec le service Python/TimesFM pour obtenir une prévision de la demande.
6. **Retour :** Laravel renvoie une réponse à React, qui actualise l'interface et les tableaux de bord.

### Exemple : traitement d'un besoin urgent en sang

```mermaid
flowchart TD
    A["Un centre signale un besoin urgent"] --> B["Le backend Laravel reçoit la demande"]
    B --> C["Validation des informations et des autorisations"]
    C --> D["Consultation des stocks dans MySQL"]
    D --> E["Recherche des donneurs correspondant aux critères"]
    E --> F["Création et envoi des notifications"]
    F --> G["Le donneur consulte l'alerte"]
    G --> H["Il peut consulter les créneaux et demander un rendez-vous"]
    H --> I["Le centre suit le rendez-vous et enregistre le don"]
    I --> J["Mise à jour des données et des stocks"]
```

Le backend Laravel est le point central de traitement : il contrôle les accès, applique les règles métier et coordonne les échanges avec MySQL et les services d'IA. Eloquent est utilisé pour les opérations sur la base de données. Les clés secrètes des services externes doivent rester côté serveur et ne jamais être placées dans le code frontend.

## Prérequis

- PHP **8.3 ou supérieur** et Composer
- MySQL **8**
- Node.js et npm
- Python **3.10 ou supérieur** et pip — uniquement pour le service de prévision
- Une clé API Gemini — pour activer la génération des messages d'alerte

Le projet a été développé notamment avec Laravel Herd sous Windows, MySQL Server et MySQL Workbench. XAMPP n'est pas nécessaire.

## Installation et lancement

Les commandes suivantes sont à exécuter depuis la racine du dépôt. Adaptez les identifiants MySQL à votre installation.

### 1. Cloner le dépôt

```bash
git clone <URL_DU_DEPOT>
cd bloodlink-ai
```

### 2. Configurer la base de données

Créez une base de données MySQL, par exemple :

```sql
CREATE DATABASE bloodlink CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Créez un utilisateur MySQL et accordez-lui les droits sur cette base, ou utilisez un compte existant.

### 3. Installer et configurer le backend Laravel

```bash
cd backend
composer install
```

Copiez `backend/.env.example` vers `backend/.env`, puis configurez au minimum les variables suivantes selon votre environnement :

```env
APP_URL=http://localhost:8000
FRONTEND_URL=http://localhost:5173

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=bloodlink
DB_USERNAME=VOTRE_UTILISATEUR
DB_PASSWORD=VOTRE_MOT_DE_PASSE

AI_API_KEY=VOTRE_CLE_GEMINI
FORECAST_SERVICE_URL=http://127.0.0.1:8001
```

Générez la clé Laravel et préparez la base :

```bash
php artisan key:generate
php artisan migrate --seed
```

Lancez ensuite l'API :

```bash
php artisan serve
```

Par défaut, l'API est disponible à l'adresse `http://localhost:8000`.

### 4. Installer et lancer le frontend React

Dans un autre terminal :

```bash
cd frontend
npm install
```

Vérifiez que `frontend/.env` contient :

```env
VITE_API_URL=http://localhost:8000/api
```

Lancez Vite :

```bash
npm run dev
```

Le frontend est généralement accessible à l'adresse `http://localhost:5173`.

### 5. (Optionnel) Lancer le service de prévision TimesFM

Le service de prévision est indépendant du backend Laravel. Pour l'activer :

```bash
cd forecast-service
python -m venv .venv
```

Activez l'environnement virtuel :

```powershell
# Windows PowerShell
.venv\Scripts\Activate.ps1
```

```bash
# macOS / Linux
source .venv/bin/activate
```

Installez les dépendances et démarrez le service :

```bash
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8001
```

Au premier lancement, TimesFM télécharge les poids du modèle (environ 0,9 Go). Le chargement peut prendre du temps. L'endpoint de vérification est `http://127.0.0.1:8001/health`.

Si ce service n'est pas lancé, Laravel utilise le mécanisme de prévision de repli prévu par l'application.

## Tests et vérifications

Backend :

```bash
cd backend
php artisan test
```

Frontend :

```bash
cd frontend
npm run lint
npm run build
```

## Documentation de l'API

Le contrat d'API utilisé pour coordonner le backend et le frontend est disponible dans [`docs/API.md`](docs/API.md).

Les principales routes couvrent l'authentification, les profils, les besoins, les stocks, les créneaux, les rendez-vous, les dons, les campagnes, les notifications, les tableaux de bord et les prévisions.

## Sécurité et confidentialité

- Authentification API avec Laravel Sanctum.
- Autorisations contrôlées côté serveur selon le rôle de l'utilisateur.
- Mots de passe hachés.
- Validation des données reçues par l'API.
- Configuration CORS limitée au frontend autorisé.
- Secrets et clés API stockés dans les fichiers `.env`, qui ne doivent pas être publiés.
- Le service de prévision reçoit des séries de quantités par groupe sanguin, sans données personnelles.

Pour un déploiement réel, il faudra notamment configurer HTTPS, désactiver le mode debug, protéger les secrets et faire valider les règles métier et médicales par les professionnels compétents.

## Équipe du projet

Projet réalisé en binôme dans le cadre du module **Développement Web — GDS2**, année universitaire **2026–2027**, à l'Université Mohammed VI des Sciences et de la Santé.

| Membre | Contribution principale |
|---|---|
| **Aya Lahlifi** | Backend Laravel, base de données, API REST, règles métier, sécurité et services IA |
| **Fatimazahra Belhaiba** | Frontend React, composants et interfaces utilisateur |

**Encadrement :** Mme Meriem Mahdaoui.

## Licence et utilisation

Projet académique réalisé à des fins pédagogiques et de démonstration. Les données de démonstration ne représentent pas des données médicales réelles.
