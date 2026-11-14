<p align="center"><img src="docs/logo.png" alt="BloodLink AI" width="140"></p>

# BloodLink AI

Plateforme de gestion et de coordination des dons de sang : stocks, besoins urgents, alertes aux donneurs éligibles et rendez-vous, avec un assistant IA pour la rédaction des alertes et un module de prévision de la demande.

Projet de Développement Web — GDS2, UM6SS · Aya Lahlifi (backend) & Fatimazahra Belhaiba (frontend) · Remise le 31/12/2026.

> Prototype de démonstration : toutes les données sont fictives. L'IA ne prend aucune décision médicale.

## Stack

| Couche | Technologie | Dossier |
|---|---|---|
| Frontend | React 19, Vite, Tailwind CSS v4, Motion, Recharts | [`frontend/`](frontend/) |
| Backend | Laravel 13 (PHP 8.4), Sanctum, API REST JSON | [`backend/`](backend/) |
| Base de données | MySQL 8 (administrée avec MySQL Workbench) | — |
| IA rédaction | API d'IA externe, appelée **depuis Laravel uniquement** | `backend/app/Services/AiService.php` |
| IA prévision | FastAPI + TimesFM | [`forecast-service/`](forecast-service/) |

## Documentation

| Document | Contenu |
|---|---|
| [docs/SETUP.md](docs/SETUP.md) | **À lire en premier** : installation (sans XAMPP), GitHub, workflow |
| [docs/BACKEND.md](docs/BACKEND.md) | Feuille de route backend (Aya) |
| [docs/FRONTEND.md](docs/FRONTEND.md) | Feuille de route frontend + règles d'animation (Fati) |
| [docs/API.md](docs/API.md) | Contrat d'API entre les deux parties |
| [docs/diagramme-classes.md](docs/diagramme-classes.md) | Diagramme de classes corrigé (v2) |
| [docs/eligibilite-notifications.md](docs/eligibilite-notifications.md) | US12 : alerte des donneurs éligibles |
| [docs/maquettes/](docs/maquettes/) | Les 6 maquettes Figma |

## Démarrage rapide

```bash
cd backend && composer install && cp .env.example .env && php artisan key:generate && php artisan migrate:fresh --seed && php artisan serve
```

```bash
cd frontend && npm install && cp .env.example .env && npm run dev
```

Puis ouvrir http://localhost:5173 (comptes de test dans [SETUP.md](docs/SETUP.md#5-lancer-le-projet-deux-terminaux)).

## User stories

| ID | Story | Priorité | Back | Front |
|---|---|---|---|---|
| US1 | Donneur : créer un compte et gérer son profil | élevée | Aya | Fati |
| US2 | Donneur : consulter les besoins et campagnes | élevée | Aya | Fati |
| US3 | Responsable : gérer les stocks par groupe | élevée | Aya | Fati |
| US4 | Responsable : publier une demande urgente | élevée | Aya | Fati |
| US5 | Donneur : recevoir les alertes | élevée | Aya | Fati |
| US6 | Donneur : réserver un créneau | moyenne | Aya | Fati |
| US7 | Responsable : tableau de bord | moyenne | Aya | Fati |
| US8 | Responsable : assistant IA (message d'alerte) | moyenne | Aya | Fati |
| US9 | Admin : gérer comptes et rôles | élevée | Aya | Fati |
| US10 | Donneur : historique des RDV et dons | faible | Aya | Fati |
| US11 | Responsable : prévisions de la demande (TimesFM) | moyenne | Aya | Fati |
| **US12** | **Alerter automatiquement les donneurs éligibles (déjà donneurs, bon groupe, délai respecté)** | élevée | Aya | Fati |

## Planning

| Période | Bloc |
|---|---|
| 14 → 16 nov | Mise en place : outils, dépôt, squelettes back et front |
| 17 → 30 nov | Socle : BDD + seeders, comptes et rôles, accueil (US1, US2, US9) |
| 1 → 10 déc | Parcours stock → besoin → alerte → RDV (US3, US4, US12, US5, US6) |
| 8 → 16 déc | Tableau de bord + assistant IA (US7, US8) |
| 10 → 20 déc | Historique + prévisions TimesFM (US10, US11) |
| **21 déc** | **Gel des fonctionnalités** |
| 22 → 30 déc | Tests, rapport, répétition de la démo |
| 31 déc | Remise et soutenance |
