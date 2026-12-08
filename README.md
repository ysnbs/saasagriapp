# Gestion du troupeau

Application web responsive (téléphone + PC) pour gérer un troupeau : statistiques, animaux, naissances, vaccinations, événements, archive des animaux morts ou vendus. Interface en français et en arabe (RTL).

- **Frontend** : React + Vite (`client/`)
- **Backend** : Express (`server/`), toutes les routes sous `/api`
- **Base de données + authentification** : Supabase (Postgres + Auth email/mot de passe)
- **Déploiement** : Render (Docker) ou Vercel (site statique + fonction serverless). Prêt pour Azure plus tard (même image Docker).

```
Saasagriapp/
  supabase/migrations/001_schema.sql   schéma SQL à exécuter dans Supabase
  server/        API Express (src/app.js = l'app, src/index.js = serveur HTTP + fichiers statiques)
  client/        application React (Vite)
  api/index.js   point d'entrée Vercel (réexporte server/src/app.js)
  Dockerfile     image unique (API + client compilé) pour Render / Azure
  render.yaml    Blueprint Render
  vercel.json    configuration Vercel
  .env.example   toutes les variables d'environnement
```

## 1. Prérequis

- Node.js **22** (20 minimum) et npm
- Un compte [Supabase](https://supabase.com) (offre gratuite suffisante)
- Pour le déploiement : un dépôt GitHub/GitLab, et un compte [Render](https://render.com) et/ou [Vercel](https://vercel.com)
- Optionnel : Docker (pour tester l'image en local)

## 2. Configurer Supabase

1. **Créer le projet** : <https://supabase.com/dashboard> → *New project*. Choisissez une région proche (ex. Frankfurt / `eu-central-1`) et **notez le mot de passe de la base** (il sert dans `DATABASE_URL`).
2. **Créer le schéma** : *SQL Editor* → *New query* → collez le contenu de `supabase/migrations/001_schema.sql` → *Run*. Vérifiez dans *Table Editor* que les tables `animals`, `naissance`, `naissance_detailed`, `vaccination`, `vaccination_detailed` et `event` existent, avec RLS activé.
3. **Fermer les inscriptions publiques (recommandé)** : *Authentication* → *Sign In / Providers* (ou *Settings* selon la version du tableau de bord) → désactivez **Allow new users to sign up**. Seuls les comptes que vous créez pourront se connecter.
4. **Créer le compte de l'éleveur** : *Authentication* → *Users* → *Add user* → *Create new user* → saisissez l'e-mail et le mot de passe, et cochez **Auto Confirm User** pour qu'il puisse se connecter tout de suite.
5. **Récupérer les clés** :
   - *Project Settings* → *API* (ou bouton **Connect** en haut du projet) :
     - **Project URL** → `SUPABASE_URL` et `VITE_SUPABASE_URL`
     - **anon public key** (ou la nouvelle **publishable key** `sb_publishable_...`) → `SUPABASE_ANON_KEY` et `VITE_SUPABASE_ANON_KEY`
     - Ne mettez **jamais** la clé `service_role` / secret dans une variable `VITE_*` : elle serait publiée dans le JavaScript du navigateur.
   - Bouton **Connect** → *Connection string* → **Transaction pooler** (port **6543**) → copiez l'URI, remplacez `[YOUR-PASSWORD]` → `DATABASE_URL`.
     Exemple : `postgresql://postgres.abcd1234:MOT_DE_PASSE@aws-0-eu-central-1.pooler.supabase.com:6543/postgres`
     Le mode *transaction* est adapté à Vercel (beaucoup de petites connexions) et fonctionne aussi sur Render. Si le mot de passe contient des caractères spéciaux (`@`, `#`, `/`…), encodez-les (URL-encode).

## 3. Développement local

```bash
# 1. Variables d'environnement
cp .env.example .env              # puis remplissez les valeurs (serveur)
cp .env.example client/.env       # Vite ne lit que client/.env : gardez au moins les VITE_*

# 2. Dépendances
npm install                       # racine (outil de dev)
npm --prefix server install
npm --prefix client install

# 3. Lancer API + client ensemble
npm run dev
```

`npm run dev` lance l'API Express (port 3000) et le serveur Vite (port 5173) en parallèle. Ouvrez <http://localhost:5173>. Sans `npm run dev`, ouvrez deux terminaux : `npm --prefix server run dev` et `npm --prefix client run dev`.

Autres commandes :

| Commande | Effet |
|---|---|
| `npm run build` | compile le client dans `client/dist` |
| `npm start` | démarre le serveur Express qui sert aussi `client/dist` (comme en production) |
| `npm test` | tests du serveur (Vitest) |

Tester l'image Docker en local :

```bash
docker build -t saasagriapp \
  --build-arg VITE_SUPABASE_URL=https://xxxx.supabase.co \
  --build-arg VITE_SUPABASE_ANON_KEY=votre-cle-anon .
docker run --rm -p 10000:10000 --env-file .env -e PORT=10000 saasagriapp
# http://localhost:10000  et  http://localhost:10000/api/health
```

## 4. Déployer sur Render (Docker)

1. Poussez le dépôt sur GitHub/GitLab.
2. Render → **New** → **Blueprint** → choisissez le dépôt. Render lit `render.yaml` et crée le service web `saasagriapp` (runtime Docker, plan gratuit, health check `/api/health`).
3. Render demande les valeurs marquées `sync: false` :

   | Variable | Valeur |
   |---|---|
   | `DATABASE_URL` | URI du *Transaction pooler* (port 6543) |
   | `SUPABASE_URL` | Project URL |
   | `SUPABASE_ANON_KEY` | clé anon / publishable |
   | `VITE_SUPABASE_URL` | Project URL (même valeur) |
   | `VITE_SUPABASE_ANON_KEY` | clé anon / publishable (même valeur) |

4. *Apply*. Render construit l'image puis démarre le conteneur. L'application est disponible sur `https://saasagriapp.onrender.com` (ou le nom attribué).

À savoir :
- **Variables au build** : pour un service Docker, Render transmet les variables d'environnement du service à `docker build` comme *build args* lorsque le nom correspond à un `ARG` du Dockerfile. C'est ainsi que `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` arrivent dans le build Vite. Si vous modifiez une de ces deux valeurs, relancez un déploiement (*Manual Deploy → Clear build cache & deploy*) : elles sont figées dans le JavaScript compilé.
- **Port** : Render fournit `PORT` (10000 par défaut) ; l'image écoute aussi sur 10000 par défaut.
- **Plan gratuit** : le service s'endort après ~15 min sans trafic ; la première requête suivante prend ~30-60 s.

## 5. Déployer sur Vercel

Sur Vercel, le client est servi comme site statique et l'API Express tourne comme **une seule fonction serverless** (`api/index.js`), qui réutilise `server/src/app.js`.

1. Vercel → **Add New… → Project** → importez le dépôt.
2. **Framework Preset** : *Other*. **Root Directory** : la racine du dépôt (pas `client/`). Laissez les commandes par défaut : elles viennent de `vercel.json` :
   - Install : `npm ci && npm --prefix client ci` (dépendances de l'API à la racine + client)
   - Build : `npm --prefix client run build`
   - Output : `client/dist`
3. **Environment Variables** (Production et Preview) : les mêmes que pour Render — `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (et éventuellement `PG_POOL_MAX=3`). Les `VITE_*` sont lues pendant le build.
4. **Deploy**.

Fonctionnement des routes (`vercel.json`) :
- `/api/(.*)` → réécrit vers la fonction `/api`. Une réécriture ne change pas l'URL reçue : Express voit le chemin d'origine (`/api/animals/3`), donc les routes montées sous `/api` correspondent sans modification.
- Tout le reste (hors `/api/`) → `/index.html`, pour que le routage React (`/vaccinations`, `/archive`…) fonctionne au rechargement. Les fichiers existants (JS, CSS, images) sont servis avant les réécritures.
- Les dépendances du serveur (`express`, `pg`, …) sont listées dans le `package.json` racine pour que Vercel les inclue dans la fonction. **Si vous ajoutez une dépendance au serveur, ajoutez-la aussi au `package.json` racine.**
- Utilisez bien l'URL du **pooler en mode transaction (6543)** : chaque instance serverless ouvre ses propres connexions.

Vérification locale sans déployer (optionnel) : `npx vercel build` (demande un `vercel link`, donc un compte).

## 6. Azure (plus tard)

Aucun code spécifique à Azure n'est nécessaire : la **même image Docker** fonctionne sur **Azure App Service for Containers** ou **Azure Container Apps**.
- Poussez l'image dans Azure Container Registry, ou laissez Azure la construire depuis le dépôt.
- Définissez les mêmes variables d'environnement, avec `PORT=10000` (App Service : réglez aussi `WEBSITES_PORT=10000`). Les `VITE_*` doivent être passées en *build args* au moment du build de l'image.
- Sonde de santé : `/api/health`.
- Quand vous serez prêt, l'outil `azd` (Azure Developer CLI) peut générer l'infrastructure : demandez à Claude Code d'utiliser le skill **azure-prepare**, puis **azure-deploy**.

## 7. Variables d'environnement

Voir `.env.example` pour la liste complète et commentée.

| Variable | Où | Rôle |
|---|---|---|
| `DATABASE_URL` | serveur | Postgres Supabase, pooler transaction (6543) |
| `SUPABASE_URL` | serveur | vérification des jetons utilisateurs |
| `SUPABASE_ANON_KEY` | serveur | idem |
| `PG_POOL_MAX` | serveur (optionnel) | connexions max par processus (défaut 3) |
| `PORT` | serveur | port d'écoute (local 3000, Docker 10000) |
| `STATIC_DIR` | serveur (optionnel) | dossier du client compilé (défaut `client/dist`) |
| `CORS_ORIGIN` | serveur (optionnel) | origines autorisées si le client est sur un autre domaine |
| `DATABASE_SSL` | serveur (optionnel) | `false` uniquement pour un Postgres local sans TLS |
| `VITE_API_URL` | client, au build (optionnel) | URL de l'API si elle n'est pas sur le même domaine |
| `VITE_SUPABASE_URL` | client, au build | URL Supabase pour la connexion |
| `VITE_SUPABASE_ANON_KEY` | client, au build | clé publique Supabase |

---

## English summary

Herd-management web app: React (Vite) client, Express API under `/api`, Supabase Postgres + Auth.

- **Supabase**: create a project, run `supabase/migrations/001_schema.sql` in the SQL Editor, optionally disable public sign-ups, create the farmer's account under Authentication → Users (auto-confirm). Copy the Project URL, the anon/publishable key, and the **Transaction pooler** connection string (port 6543).
- **Local**: copy `.env.example` to `.env` and `client/.env`, install root/server/client deps, `npm run dev`.
- **Render**: New → Blueprint from `render.yaml`; fill the `sync: false` env vars. Render passes service env vars to `docker build` as build args when they match a Dockerfile `ARG`, which is how the `VITE_*` values reach the client build.
- **Vercel**: import the repo with framework preset "Other"; `vercel.json` installs root + client deps, builds `client/dist`, and routes `/api/*` to the Express function in `api/index.js` (Express receives the original URL, so routes match). Set the same env vars.
- **Azure (later)**: run the same Docker image on App Service for Containers or Container Apps; use `azd` via the `azure-prepare` skill when ready.
