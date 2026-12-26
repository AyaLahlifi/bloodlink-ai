<div align="center">

<img src="docs/logo.png" alt="Logo BloodLink AI" width="140" />

# BloodLink AI

### Le bon donneur, au bon centre, au bon moment.

Plateforme web qui relie les centres de transfusion aux donneurs de sang,<br/>
avec une IA qui aide à **rédiger les alertes** et à **prévoir la demande**.

![Laravel](https://img.shields.io/badge/Laravel-13-FF2D20?logo=laravel&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![MySQL](https://img.shields.io/badge/MySQL-8-4479A1?logo=mysql&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Gemini](https://img.shields.io/badge/IA-Gemini-8E75B2?logo=googlegemini&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-TimesFM-009688?logo=fastapi&logoColor=white)

[Le problème](#-le-problème) · [Fonctionnalités](#-fonctionnalités) · [Démarrage rapide](#-démarrage-rapide) · [Comptes de démo](#-comptes-de-démo) · [Architecture](#-architecture) · [Équipe](#-équipe)

</div>

---

## 🩸 Le problème

Un centre de transfusion manque de sang **O−** ce matin. Aujourd'hui, il faut appeler les donneurs un par un, sans savoir lesquels sont compatibles, disponibles ou **autorisés à donner** (délai depuis leur dernier don).

**BloodLink AI** règle ça en quelques clics :

```
 Stock bas ──► Le centre publie un besoin ──► Seuls les donneurs éligibles sont notifiés
                                                   │
 Stock mis à jour ◄── Le don est enregistré ◄── Le donneur réserve un créneau
```

> ⚠️ **Projet académique (prototype).** Toutes les données sont fictives. Les règles d'éligibilité sont simplifiées et l'IA ne prend **aucune décision médicale**.

---

## ✨ Fonctionnalités

| | Fonctionnalité | En bref |
|:-:|---|---|
| 📦 | **Stocks** | Quantités par groupe sanguin (8 groupes) et seuils d'alerte par centre |
| 🚨 | **Besoins urgents** | Le responsable publie une demande, les donneurs compatibles sont notifiés |
| ✅ | **Éligibilité** | Le donneur voit son statut ; s'il est en pause, il ne peut pas réserver mais peut **partager l'appel** à ses proches |
| 📅 | **Rendez-vous** | Créneaux disponibles, réservation par le donneur, suivi par le personnel médical |
| 💉 | **Dons** | Enregistrement du don et mise à jour automatique du stock |
| 📣 | **Campagnes** | Publication et consultation des campagnes de collecte |
| 📊 | **Tableaux de bord** | Indicateurs et graphiques pour suivre l'activité |
| ✍️ | **IA : rédaction** | Gemini propose un message d'alerte clair à partir du besoin |
| 📈 | **IA : prévision** | TimesFM estime la demande des 3 prochains jours (avec repli si le service est arrêté) |

### 👥 Qui fait quoi ?

| Rôle | Ce qu'il peut faire |
|---|---|
| 🌍 **Visiteur** | Consulter les campagnes et créer un compte donneur |
| 🧑 **Donneur** | Voir son éligibilité, ses notifications, réserver un créneau, consulter son historique |
| 🏥 **Responsable de centre** | Gérer les stocks, publier les besoins (avec l'aide de l'IA), enregistrer les dons, voir les prévisions |
| 🩺 **Personnel médical** | Gérer les rendez-vous et enregistrer les dons |
| 🛡️ **Administrateur** | Gérer les centres et les utilisateurs |

---

## 🚀 Démarrage rapide

### Prérequis

- **PHP 8.3+** et **Composer** (par exemple avec [Laravel Herd](https://herd.laravel.com))
- **MySQL 8**
- **Node.js** et **npm**
- *(Optionnel)* **Python 3.10+** pour le service de prévision
- *(Optionnel)* une **clé API Gemini** pour la rédaction des alertes

### 1. Cloner le projet

```bash
git clone https://github.com/AyaLahlifi/bloodlink-ai.git
cd bloodlink-ai
```

### 2. Créer la base de données

```sql
CREATE DATABASE bloodlink CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 3. Lancer le backend (Laravel)

```bash
cd backend
composer install
cp .env.example .env        # puis remplir DB_USERNAME, DB_PASSWORD, AI_API_KEY
php artisan key:generate
php artisan migrate:fresh --seed
php artisan serve           # ➜ http://localhost:8000
```

<details>
<summary>📄 Variables importantes du fichier <code>backend/.env</code></summary>

```env
APP_URL=http://localhost:8000
FRONTEND_URL=http://localhost:5173

DB_DATABASE=bloodlink
DB_USERNAME=VOTRE_UTILISATEUR
DB_PASSWORD=VOTRE_MOT_DE_PASSE

AI_API_KEY=VOTRE_CLE_GEMINI
FORECAST_SERVICE_URL=http://127.0.0.1:8001
```

</details>

### 4. Lancer le frontend (React)

Dans un **deuxième terminal** :

```bash
cd frontend
cp .env.example .env        # VITE_API_URL=http://localhost:8000/api
npm install
npm run dev                 # ➜ http://localhost:5173
```

### 5. *(Optionnel)* Lancer le service de prévision

```bash
cd forecast-service
python -m venv .venv
.venv\Scripts\activate      # Windows  (macOS/Linux : source .venv/bin/activate)
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8001
```

Au premier lancement, TimesFM télécharge son modèle (environ 0,9 Go). Pour vérifier qu'il tourne : `http://127.0.0.1:8001/health`. Ensuite, générez les prévisions avec `php artisan forecasts:generate`.

> 💡 **Sous Windows**, `setup-project.bat` fait les étapes 3 et 4 (installation et base de données) en un double-clic.

---

## 🔑 Comptes de démo

Après `migrate:fresh --seed`, tous les comptes ont le mot de passe **`password`**.

| Rôle | Email |
|---|---|
| 🛡️ Administrateur | `admin@bloodlink.test` |
| 🏥 Responsable (Casablanca) | `sofia@bloodlink.test` |
| 🏥 Responsable (Rabat) | `hamid@bloodlink.test` |
| 🩺 Personnel médical (Casablanca) | `leila@bloodlink.test` |
| 🧑 Donneur | `amine@bloodlink.test` · `salma@bloodlink.test` · `youssef@bloodlink.test` |

Les données de démo comprennent 6 centres, 40 donneurs et 30 jours d'historique de stock. Les dates dépendent du jour du seed : relancez-le avant chaque démo.

---

## 🖼️ Aperçu

<div align="center">

| Accueil | Tableau de bord | Stocks |
|:-:|:-:|:-:|
| <img src="docs/maquettes/1-accueil-desktop.jpg" width="260" /> | <img src="docs/maquettes/3-dashboard-desktop.jpg" width="260" /> | <img src="docs/maquettes/5-stocks-desktop.jpg" width="260" /> |

</div>

---

## 🏗️ Architecture

```mermaid
flowchart LR
    U["👤 Utilisateurs"] --> FE["⚛️ React + Vite<br/>Interface web"]
    FE <-->|"JSON + jeton Sanctum"| API["🐘 Laravel<br/>API REST"]
    API <-->|Eloquent| DB[("🗄️ MySQL")]
    API -->|"Texte d'alerte"| GEM["✍️ Gemini"]
    API -->|"Prévision"| TS["📈 FastAPI + TimesFM"]
```

**Laravel est le chef d'orchestre :** il vérifie qui est connecté et ce qu'il a le droit de faire, applique les règles métier, puis parle à MySQL et aux services d'IA. Le frontend n'appelle jamais l'IA directement, donc les clés API restent sur le serveur.

### 🧰 Technologies

| Couche | Outils |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS 4, React Router, Axios, Recharts |
| Backend | PHP, Laravel 13, Sanctum, Eloquent |
| Base de données | MySQL 8 |
| IA | API Gemini (rédaction), TimesFM 2.5 avec FastAPI et PyTorch (prévision) |
| Outils | Git, GitHub, VS Code, Figma, Laravel Herd, MySQL Workbench |

### 📁 Structure du dépôt

```
bloodlink-ai/
├── backend/            # API Laravel : modèles, contrôleurs, règles métier, seeders
├── frontend/           # Application React : pages par rôle (donor, manager, admin…)
├── forecast-service/   # Microservice Python FastAPI + TimesFM
├── docs/               # Contrat d'API, diagrammes, maquettes, livrables
└── setup-project.bat   # Installation en un clic (Windows)
```

📚 Le contrat d'API est dans [`docs/API.md`](docs/API.md).

---

## 🔒 Sécurité

- 🔐 Authentification par jeton **Laravel Sanctum** (jetons avec date d'expiration)
- 🧂 Mots de passe hachés avec **bcrypt**
- 🚦 Accès contrôlé **côté serveur** selon le rôle de l'utilisateur
- 🧹 Validation de toutes les données reçues par l'API
- 🌐 CORS limité au frontend autorisé et en-têtes de sécurité HTTP
- 🙈 Secrets dans les fichiers `.env`, jamais publiés sur GitHub
- 🕶️ Le service de prévision ne reçoit que des quantités, **aucune donnée personnelle**

---

## 🧪 Tests

```bash
cd backend  && php artisan test
cd frontend && npm run lint && npm run build
```

---

## 👩‍💻 Équipe

<div align="center">

| <img src="https://github.com/AyaLahlifi.png" width="80" style="border-radius:50%" /> | 👩‍🎨 |
|:-:|:-:|
| **Aya Lahlifi** | **Fatimazahra Belhaiba** |
| Backend Laravel, base de données, API, sécurité, IA | Frontend React, composants et interfaces |

**Encadrement :** Mme Meriem Mahdaoui<br/>

</div>

---

<div align="center">

Projet réalisé à des fins pédagogiques. Les données ne représentent aucun patient réel.

**Un don de sang peut sauver jusqu'à trois vies.** ❤️

</div>
