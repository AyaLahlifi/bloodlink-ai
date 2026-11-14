# Frontend — feuille de route de Fati (React 19 + Vite + Tailwind v4)

Objectif : reproduire fidèlement les maquettes Figma ([docs/maquettes](maquettes/)), mais avec une interface **plus fluide** : transitions, micro-animations et retours visuels immédiats.

## Étape 0 — Squelette (`chore/setup-frontend`)

À la racine du dépôt :

```bash
npm create vite@latest frontend -- --template react
```

```bash
cd frontend
```

```bash
npm install react-router-dom axios recharts lucide-react motion sonner
```

```bash
npm install tailwindcss @tailwindcss/vite
```

- `motion` : animations (anciennement Framer Motion), import depuis `motion/react`.
- `sonner` : notifications toast (« Demande publiée — 12 donneurs alertés »).

`vite.config.js` : ajouter `tailwindcss()` à côté de `react()`.
`frontend/.env` **et** `.env.example` : `VITE_API_URL=http://localhost:8000/api`

## Design system (`src/index.css`)

Toutes les couleurs sont définies **une seule fois** ici ; aucune couleur en dur dans les pages. Vérifier chaque code dans Figma (*Dev Mode*).

```css
@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap");
@import "tailwindcss";

@theme {
  --font-sans: "Inter", system-ui, sans-serif;
  --color-blood-600: #C62828;  --color-blood-800: #8B1A1A;  --color-blood-50: #FDECEC;
  --color-ink-900: #1F2937;    --color-ink-500: #6B7280;    --color-line: #E5E7EB;
  --color-sky-50: #EAF4FB;     --color-page: #FAFAFA;
  --color-ok-50: #E8F5E9;      --color-ok-700: #2E7D32;
  --color-warn-50: #FEF3C7;    --color-warn-700: #92400E;
  --color-chart-gray: #9CA3AF;
  --radius-card: 14px;
  --ease-out-soft: cubic-bezier(0.22, 1, 0.36, 1);
}
```

## Arborescence

```
src/
├── api/          client.js (axios + Bearer token), needs.js, stocks.js, appointments.js, notifications.js, ai.js
├── components/
│   ├── ui/       Button, Card, Input, Select, BloodGroupPill, StatusChip, UrgencyBadge, StatCard,
│   │             NeedCard, AiSuggestionBanner, Skeleton, EmptyState, Modal, NotificationBell
│   ├── motion/   PageTransition, FadeIn, Stagger, CountUp
│   └── layout/   PublicNavbar, Footer, Sidebar, Topbar, MobileTabBar
├── layouts/      PublicLayout, ManagerLayout, DonorLayout, AdminLayout
├── pages/
│   ├── public/   Home, Needs, Login, Register
│   ├── manager/  Dashboard, Stocks, Requests, Appointments, Forecasts, Settings
│   ├── donor/    DonorHome, Notifications, Book, History, Profile
│   └── admin/    Users
├── context/      AuthContext (utilisateur + rôle + token)
├── routes/       AppRouter, ProtectedRoute (vérifie le rôle)
├── mocks/        données JSON identiques aux maquettes (pour avancer avant que l'API soit prête)
└── assets/       logo
```

## Fluidité et animations (règles communes)

| Où | Effet | Durée |
|---|---|---|
| Changement de page | fondu + légère montée (`opacity 0→1`, `y 8→0`) avec `AnimatePresence` | 250 ms |
| Listes (cartes besoins, lignes de tableau) | apparition **en cascade** (`staggerChildren: 0.05`) | 300 ms |
| StatCards | chiffres qui **comptent** de 0 à la valeur (`CountUp`) | 800 ms |
| Graphiques Recharts | animation des barres à l'affichage (`isAnimationActive`) | 600 ms |
| Cartes, boutons | survol : légère élévation (`y: -2`, ombre) ; clic : `scale: 0.97` | 150 ms |
| Sidebar | indicateur actif qui **glisse** d'un lien à l'autre (`layoutId`) | spring |
| Chargement | **skeletons** gris animés à la place des spinners | — |
| Actions | toast de succès ou d'erreur, bouton en état « chargement » | — |
| Alerte IA / pénurie | pulsation douce de l'icône (une fois, pas en boucle) | 1,2 s |

- Respecter `prefers-reduced-motion` : utiliser `useReducedMotion()` de `motion/react` et désactiver les mouvements si l'utilisateur l'a demandé.
- N'animer que `transform` et `opacity` (fluide, sans saccade).
- Une animation accompagne l'utilisateur : elle ne doit jamais le faire attendre.

## Interface simple à utiliser

- Formulaires : validation en direct, messages d'erreur sous le champ (repris de `errors` renvoyé par Laravel), bouton désactivé tant que le formulaire n'est pas valide.
- États vides illustrés (« Aucune demande pour le moment ») au lieu d'une page blanche.
- Mobile d'abord : coder la version 390 px, puis `md:` / `lg:` pour 1440 px. Sur mobile, l'espace gestionnaire utilise la `MobileTabBar` (Accueil, Stocks, Demandes, RDV, Prévisions).
- Accessibilité : contrastes de la charte, `focus-visible` visible, libellés sur tous les champs, navigation au clavier.

## Ordre de travail (aligné sur le backend)

| Bloc | Pages | API utilisée (voir [API.md](API.md)) |
|---|---|---|
| 0 | Squelette, tokens, composants `ui/` + `motion/` | — (Storybook non nécessaire : une page `/dev/ui` qui affiche tous les composants suffit) |
| 1 | Home, Login, Register, AuthContext, ProtectedRoute | `/login`, `/register`, `/me`, `/needs` |
| 2 | Manager : Stocks, Requests (formulaire + compteur de donneurs éligibles) | `/stocks`, `/needs`, `/needs/eligible-donors/count` |
| 3 | Donneur : Notifications, Book, Profile (carte « prochain don possible ») | `/my/notifications`, `/slots`, `/appointments`, `/my/eligibility` |
| 4 | Dashboard + AiSuggestionBanner, Admin Users | `/dashboard`, `/ai/suggestions`, `/users` |
| 5 | History, Forecasts | `/my/donations`, `/forecasts` |

**Tant qu'une route n'est pas prête**, utiliser les données de `src/mocks/`, puis remplacer l'appel quand la PR backend est fusionnée.

Avant chaque PR d'écran : capture côte à côte Figma / réalisé (desktop + mobile) dans la description.
