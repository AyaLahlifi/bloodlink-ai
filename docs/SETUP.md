# Mise en place — à faire sur les deux PC

## Sans XAMPP ni phpMyAdmin ? Oui.

XAMPP regroupe trois outils (Apache, PHP, MySQL) avec phpMyAdmin. Avec Laravel, on n'a besoin d'aucun des deux premiers :

| Rôle | Avec XAMPP | Ce qu'on utilise |
|---|---|---|
| Serveur web | Apache | **`php artisan serve`** (serveur intégré à Laravel), http://localhost:8000 |
| PHP | PHP de XAMPP (8.2, trop ancien pour Laravel 13) | **Laravel Herd** : PHP 8.4 + Composer + installateur Laravel en un seul installeur |
| Base de données | MySQL/MariaDB de XAMPP | **MySQL Server 8** (service Windows) |
| Interface BDD | phpMyAdmin | **MySQL Workbench** (comme demandé par le prof) |
| Serveur front | — | **`npm run dev`** (Vite), http://localhost:5173 |

> L'extension VS Code « PHP Server » n'est pas utile : elle sert à des fichiers `.php` isolés. Laravel a son propre serveur.

## 1. Installer les outils

Ouvrir **PowerShell** et lancer les commandes une par une (ignorer celles déjà installées) :

```bash
winget install --id Git.Git -e
```

```bash
winget install --id BeyondCode.Herd -e
```

```bash
winget install --id OpenJS.NodeJS.LTS -e
```

```bash
winget install --id Oracle.MySQL -e
```

```bash
winget install --id Oracle.MySQLWorkbench -e
```

```bash
winget install --id GitHub.cli -e
```

```bash
winget install --id Microsoft.VisualStudioCode -e
```

À partir de décembre (prévisions TimesFM) :

```bash
winget install --id Python.Python.3.12 -e
```

**Aya :** MySQL Server 8.0, Workbench, Git et Node 24 sont déjà installés sur ton PC. Il te manque **Herd** et **GitHub CLI**.

### MySQL Server : choix pendant l'installation

- Type : *Development Computer*, port **3306**.
- Notez le mot de passe `root` (il ne va jamais sur GitHub).
- *Configure MySQL Server as a Windows Service* : **oui**, démarrage automatique.

### Retirer l'ancien PHP de XAMPP du PATH (important)

Sinon, Windows continue d'utiliser PHP 8.2.

1. Touche Windows → taper **« variables d'environnement »** → *Modifier les variables d'environnement système*.
2. *Variables d'environnement…* → dans **Path** (utilisateur **et** système), supprimer `C:\xampp\php` et `C:\xampp\htdocs`.
3. Fermer **tous** les terminaux et VS Code, puis les rouvrir.
4. Ne plus lancer MySQL depuis le panneau XAMPP : il utilise lui aussi le port 3306. Vous pouvez désinstaller XAMPP quand tout fonctionne.

### Vérification

```bash
php -v
```

Doit afficher **8.3 ou 8.4**. Si vous voyez encore 8.2, `where php` indique quel PHP est utilisé.

```bash
composer -V
```

```bash
laravel --version
```

```bash
node -v
```

```bash
git --version
```

## 2. Créer la base dans MySQL Workbench

Ouvrir Workbench → connexion *Local instance MySQL80* (mot de passe root) → nouvel onglet SQL → exécuter :

```sql
CREATE DATABASE bloodlink CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'bloodlink'@'localhost' IDENTIFIED BY 'bloodlink_dev';
GRANT ALL PRIVILEGES ON bloodlink.* TO 'bloodlink'@'localhost';
FLUSH PRIVILEGES;
```

Laravel se connecte avec cet utilisateur `bloodlink` (pas avec root). Ce mot de passe n'est valable qu'en local. Après les migrations, les tables apparaissent dans Workbench sous *Schemas → bloodlink* (clic droit → *Refresh All*). Pour l'export du schéma pour le rapport : *Database → Reverse Engineer* génère le diagramme EER.

## 3. Git et GitHub

### Une fois par PC

```bash
git config --global user.name "Prénom Nom"
```

```bash
git config --global user.email "email-du-compte-github"
```

```bash
git config --global init.defaultBranch main
```

```bash
git config --global core.autocrlf false
```

(Le fichier `.gitattributes` du dépôt gère déjà les fins de ligne.)

```bash
gh auth login
```

Choisir *GitHub.com → HTTPS → Login with a web browser*. Plus besoin de clé SSH.

### Aya : publier le dépôt (une seule fois)

Le dépôt local existe déjà dans `C:\Users\ayala\dev\bloodlink-ai` (**hors de OneDrive** : OneDrive verrouille les fichiers et synchroniserait des dizaines de milliers de fichiers de `node_modules` et `vendor`).

```bash
gh repo create bloodlink-ai --private --source . --push
```

Ensuite, sur github.com, dans le dépôt :

1. *Settings → Collaborators* → inviter le compte GitHub de Fati.
2. Créer la branche `develop` : `git checkout -b develop` puis `git push -u origin develop`.
3. *Settings → Branches* → règle sur `main` et `develop` : *Require a pull request before merging*, avec 1 approbation.
   > Sur un dépôt **privé**, cette règle demande GitHub Pro, gratuit avec le **GitHub Student Developer Pack** (education.github.com, avec votre e-mail universitaire). Sinon, mettez le dépôt en public.
4. *Projects* → tableau avec les colonnes *Backlog · À faire · En cours · En revue · Terminé*.
5. Une issue par user story (US1 à US12), avec les labels `backend`, `frontend`, `ia`, `bdd`, `priorité:élevée`… Le back est assigné à Aya, le front à Fati.

### Fati : récupérer le dépôt

Accepter l'invitation reçue par e-mail, puis, dans un dossier **hors de OneDrive** (par exemple `C:\dev`) :

```bash
gh repo clone <compte-aya>/bloodlink-ai
```

```bash
cd bloodlink-ai
```

```bash
git checkout develop
```

## 4. Travail au quotidien

Une issue = une branche = une Pull Request vers `develop`.

```bash
git checkout develop
```

```bash
git pull
```

```bash
git checkout -b feature/12-page-stocks
```

… coder, puis committer souvent (`feat:`, `fix:`, `style:`, `refactor:`, `docs:`, `chore:`) :

```bash
git add .
```

```bash
git commit -m "feat(stocks): tableau des disponibilités"
```

```bash
git pull origin develop
```

```bash
git push -u origin feature/12-page-stocks
```

```bash
gh pr create --base develop --fill
```

L'autre relit la PR, puis *Squash and merge*.

### Qui touche quoi (pour éviter les conflits)

| Dossier / fichier | Propriétaire |
|---|---|
| `backend/**` | Aya |
| `frontend/**` | Fati |
| `docs/API.md` | **contrat commun** : Aya l'écrit, Fati le relit. On ne code une page qu'à partir d'une route documentée ici. |
| `docs/*.md`, `README.md` | les deux, en petites PR |

Comme le back et le front sont dans des dossiers séparés, il n'y aura presque jamais de conflit Git entre vous deux.

### Après chaque `git pull` sur develop

- Back (dans `backend/`) : `composer install`, puis `php artisan migrate:fresh --seed`
- Front (dans `frontend/`) : `npm install`

## 5. Lancer le projet (deux terminaux)

```bash
cd backend && php artisan serve
```

```bash
cd frontend && npm run dev
```

Ouvrir http://localhost:5173.

| Compte de test | Rôle | Mot de passe |
|---|---|---|
| admin@bloodlink.test | admin | password |
| sofia@bloodlink.test | responsable (Casablanca) | password |
| amine@bloodlink.test | donneur O+ | password |

## Checklist du jour 1

**Les deux**
- [ ] `php -v` ≥ 8.3, `node -v` ≥ 22, `mysql` tourne en service
- [ ] Base `bloodlink` + utilisateur `bloodlink` créés dans Workbench
- [ ] `git config` + `gh auth login`
- [ ] Extensions VS Code recommandées installées (VS Code les propose à l'ouverture du dépôt)

**Aya**
- [ ] `gh repo create` + Fati invitée + branche `develop` + règles de protection
- [ ] Issues US1 à US12 + labels + milestones
- [ ] PR `chore/setup-backend` (voir [BACKEND.md](BACKEND.md))

**Fati**
- [ ] Dépôt cloné, branche `develop`
- [ ] PR `chore/setup-frontend` (voir [FRONTEND.md](FRONTEND.md))
