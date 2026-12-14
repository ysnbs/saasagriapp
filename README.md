# Gestion du troupeau

Application web responsive (téléphone + PC) pour gérer un troupeau : statistiques, animaux, naissances, vaccinations, événements, archive des animaux morts ou vendus, bilan financier (achats, ventes, dépenses, en dinars). Comptes avec inscription, confirmation par e-mail et mot de passe oublié. Interface animée en français et en arabe (RTL).

En ligne : <https://saasagricapp.vercel.app>

- **Frontend** : React + Vite (`client/`)
- **Backend** : Express (`server/`), toutes les routes sous `/api`
- **Base de données + authentification** : Supabase (Postgres + Auth email/mot de passe)
- **Déploiement** : Render (Docker) ou Vercel (site statique + fonction serverless). Prêt pour Azure plus tard (même image Docker).

```
Saasagriapp/
  supabase/migrations/   schéma SQL (001, 002, 003) à exécuter dans l'ordre dans Supabase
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
2. **Créer le schéma** : *SQL Editor* → *New query* → collez puis exécutez (*Run*), **dans l'ordre** :
   - `supabase/migrations/001_schema.sql` : tables, types, contraintes, RLS ;
   - `002_ventes_bilan.sql` : prix et date de vente, prix des événements (page Bilan) ;
   - `003_etat_changed_at.sql` : date du dernier changement d'état, tenue à jour par un trigger.

   Chaque fichier peut être relancé sans erreur. Vérifiez dans *Table Editor* que les tables `animals`, `naissance`, `naissance_detailed`, `vaccination`, `vaccination_detailed` et `event` existent, avec RLS activé.
3. **Inscriptions et liens e-mail** : l'application a une page d'inscription (`/signup`) et « mot de passe oublié ». Dans *Authentication* → *URL Configuration* :
   - **Site URL** : l'adresse du site (ex. `https://saasagricapp.vercel.app`) ;
   - **Redirect URLs** : la même adresse suivie de `/**`, plus `http://localhost:5173/**` pour le développement.

   Sans cela, les liens de confirmation et de réinitialisation ne reviennent pas vers l'application : Supabase les renvoie vers le Site URL par défaut, `http://localhost:3000`. Les e-mails déjà envoyés gardent l'ancienne adresse ; demandez-en un nouveau après le changement. L'expéditeur d'e-mails intégré à Supabase n'envoie que quelques messages par heure : pour de vrais utilisateurs, configurez un SMTP (*Authentication* → *Emails*). Pour réserver l'accès à vos seuls comptes, désactivez **Allow new users to sign up** (*Authentication* → *Sign In / Providers*).
4. **Créer un compte (optionnel)** : inscrivez-vous depuis `/signup`, ou *Authentication* → *Users* → *Add user* → *Create new user* en cochant **Auto Confirm User** pour vous connecter tout de suite.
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

**Déploiement automatique.** Une fois le projet relié au dépôt (*Settings* → *Git*), chaque `git push` sur `main` déploie la production, et chaque commit affiche un contrôle Vercel sur GitHub. Deux pièges :
- À l'import, n'utilisez pas l'option qui **clone** le projet : Vercel crée alors une copie privée du dépôt (« Initial commit ») et ne verra jamais vos pushs. Importez le dépôt existant, ou reliez-le ensuite dans *Settings* → *Git*.
- **Redeploy** reconstruit le *même* commit qu'avant ; pour publier du nouveau code, poussez un commit.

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

## 8. Ce que j'ai appris

Ce projet a été construit avec Claude Code, étape par étape, avec un commit et un push par tâche. Voici ce que j'en retiens.

### Architecture et API
- **Séparer l'application et le serveur** : `app.js` construit l'app Express sans l'écouter, `index.js` l'écoute (Docker, Render) et `api/index.js` la réexporte (Vercel). Le même code tourne ainsi en conteneur et en fonction serverless.
- **Vérifier le jeton à chaque requête** : le navigateur reçoit un JWT de Supabase Auth ; l'API demande à Supabase à qui il appartient, puis filtre chaque requête SQL par `user_id`. RLS reste activé comme seconde barrière.
- **Bien choisir les codes d'erreur** : 401 seulement pour un jeton vraiment invalide, 503 quand Supabase est injoignable. Sinon une simple coupure réseau déconnecte l'utilisateur.
- **Valider toutes les entrées** avec zod, et faire respecter les règles métier deux fois : dans l'API (message clair) et dans la base (contrainte `check`, par exemple « un mâle ne peut pas être enceinte »).

### PostgreSQL et Supabase
- **Transactions** : enregistrer une naissance (mère, naissance, petits, liens) dans une seule transaction, avec `SELECT … FOR UPDATE`, pour ne jamais garder de données à moitié écrites.
- **Migrations numérotées et rejouables** (`if not exists`, blocs `do $$`) : chaque évolution du schéma est un nouveau fichier.
- **Triggers** : la date du dernier changement d'état est posée par la base elle-même, quelle que soit l'origine de la modification, et le client ne peut pas l'antidater.
- **Connexions** : le pooler Supabase en mode *transaction* (port 6543) convient au serverless ; un `sslmode` dans l'URL peut écraser la configuration TLS du pool ; placer la fonction Vercel dans la même région que la base (Dublin / `eu-west-1`).
- **Comptes** : inscription avec confirmation par e-mail, renvoi du lien, mot de passe oublié ; réponse identique que le compte existe ou non (pas de découverte d'utilisateurs) ; *Redirect URLs* obligatoires ; limite d'envoi de l'expéditeur intégré.

### Interface React
- **Bilingue et RTL** : i18next, `<html dir="rtl">` en arabe, utilitaires CSS logiques (`ms-`, `pe-`, `start-`), pluriels arabes, et un petit script qui fixe la direction avant l'affichage pour éviter un flash.
- **Nombres et monnaie** : en `ar-TN` le point sert de séparateur de milliers (9.405 pourrait se lire 9,405 DT) ; j'utilise donc le groupement français, et des caractères d'isolement Unicode pour garder le signe moins à sa place dans un texte arabe.
- **Responsive** : tableau sur PC, cartes sur téléphone, barre d'onglets en bas sur mobile, cibles tactiles de 44 px minimum.
- **Formulaires** : erreurs affichées dans la fenêtre (pas derrière), « tout sélectionner » limité aux éléments filtrés visibles, valeurs par défaut utiles (date du jour, nom des petits d'après la mère).

### Animations et design
- **N'animer que `transform` et `opacity`**, calculés par la carte graphique, donc fluides même sur téléphone (fond animé mesuré à 60 images/s).
- Courbes *ease-out* marquées, animations d'interface de moins de 300 ms, sorties plus rapides que les entrées, apparitions en cascade avec de courts délais.
- CSS moderne : `@starting-style` pour les entrées, `transition-behavior: allow-discrete` pour animer la fermeture d'un `<dialog>`, timelines de défilement natives (`animation-timeline: view()`) au lieu d'écouteurs de scroll.
- Garder un composant monté quelques millisecondes après sa fermeture pour que l'animation de sortie puisse jouer.
- Respecter `prefers-reduced-motion` : on garde les fondus, on supprime les mouvements.
- Une animation trop discrète passe inaperçue : un changement visuel net (bannière, icônes, cartes) se remarque davantage que des micro-animations seules.

### Tests
- **TDD** avec Vitest et supertest : 57 tests de l'API en environ 1 s, grâce à une fausse base et un faux Supabase.
- **Tests navigateur** avec Playwright, sur PC et téléphone, en français et en arabe, contre la vraie API. Piège rencontré : la version PC et la version mobile d'un élément existent toutes deux dans la page, il faut cibler celle qui est visible.
- Vérifier un trigger sur la vraie base **dans une transaction annulée** (`rollback`) pour ne rien modifier.

### Déploiement et outils
- **Docker multi-étapes** : une image avec l'API et le site compilé, utilisateur non-root, sonde de santé.
- **Vercel** : site statique et API en une fonction serverless avec des réécritures ; les variables `VITE_*` sont figées au build ; ne pas laisser Vercel cloner le dépôt ; *Redeploy* ne prend pas le nouveau code.
- **Tester sur téléphone** : `vite --host` rend le site visible sur le réseau local, mais certaines box isolent les appareils Wi-Fi entre eux ; dans ce cas, utiliser un tunnel (`cloudflared`) ou le site déployé.
- **Dépannage local** : un serveur Vite peut garder une ancienne version d'un fichier en cache (le redémarrer), et un processus Node orphelin peut bloquer un port.
- **Git** : un commit clair par tâche, des fichiers `.env` jamais versionnés.

## 9. Skills Claude Code utilisés

Les *skills* sont des modules d'instructions que Claude Code charge pour une tâche précise. Ils ont été installés **globalement** (disponibles dans tous les projets) avec l'outil [skills](https://github.com/vercel-labs/skills) :

```bash
npx skills find animation                                  # chercher un skill
npx skills add <dépôt> --skill <nom> -g -a claude-code -y  # l'installer pour tous les projets
npx skills ls -g -a claude-code                            # lister les skills installés
npx ui-skills list                                         # catalogue de UI Skills (ibelick)
```

| Skill | Source | Utilisé pour |
|---|---|---|
| `frontend-design` | anthropics/skills | direction visuelle de l'interface |
| `ui-ux-pro-max` | nextlevelbuilder/ui-ux-pro-max-skill | palettes, typographie, règles UX |
| `interface-design` | Dammyjay93/interface-design | cohérence du design, `client/DESIGN.md` |
| `impeccable` | pbakaus/impeccable | audit et finition de l'interface |
| `web-design-guidelines` | vercel-labs/agent-skills | revue accessibilité et bonnes pratiques |
| `vercel-react-best-practices` | vercel-labs/agent-skills | performance React (pages chargées à la demande, mémoïsation) |
| `vercel-composition-patterns` | vercel-labs/agent-skills | structure des composants React |
| `vercel-react-view-transitions` | vercel-labs/agent-skills | transitions entre pages |
| `deploy-to-vercel`, `vercel-optimize` | vercel-labs/agent-skills | déploiement et optimisation Vercel |
| `emil-design-eng` | emilkowalski/skills | principes des animations et micro-interactions |
| `review-animations`, `improve-animations`, `animation-vocabulary` | emilkowalski/skills | revue et vocabulaire des animations |
| `fixing-motion-performance` | ibelick/ui-skills (`npx ui-skills`) | animations fluides (transform/opacity, scroll timelines) |
| `baseline-ui`, `improve-ui` | ibelick/ui-skills | nettoyage et audit de l'interface |
| `fixing-accessibility`, `fixing-metadata` | ibelick/ui-skills | accessibilité, métadonnées des pages |
| `tdd` | mattpocock/skills | tests écrits avant le code de l'API |
| `playwright-skill` | lackeyjb/playwright-skill | tests dans un vrai navigateur, captures d'écran |
| `multi-stage-dockerfile` | plugin Claude Code | Dockerfile multi-étapes |
| `supabase`, `supabase-postgres-best-practices` | Supabase | schéma, RLS, migrations, triggers |
| `find-skills` | vercel-labs/skills | recherche de nouveaux skills |

Le travail a aussi été réparti entre plusieurs **agents** (base de données et API, interface, déploiement), puis relu par un agent de revue de code (`pr-review-toolkit`), dont les remarques ont toutes été corrigées.

---

## English summary

Herd-management web app: React (Vite) client, Express API under `/api`, Supabase Postgres + Auth.

- **Supabase**: create a project, run `supabase/migrations/001`, `002` and `003` in order in the SQL Editor, and set Site URL + Redirect URLs (Authentication → URL Configuration) so sign-up confirmation and password-reset links return to the app. Copy the Project URL, the anon/publishable key, and the **Transaction pooler** connection string (port 6543).
- **Local**: copy `.env.example` to `.env` and `client/.env`, install root/server/client deps, `npm run dev`.
- **Render**: New → Blueprint from `render.yaml`; fill the `sync: false` env vars. Render passes service env vars to `docker build` as build args when they match a Dockerfile `ARG`, which is how the `VITE_*` values reach the client build.
- **Vercel**: import the repo with framework preset "Other"; `vercel.json` installs root + client deps, builds `client/dist`, and routes `/api/*` to the Express function in `api/index.js` (Express receives the original URL, so routes match). Set the same env vars.
- **Azure (later)**: run the same Docker image on App Service for Containers or Container Apps; use `azd` via the `azure-prepare` skill when ready.
- **Lessons and skills**: section 8 lists what was learned (API and auth design, Postgres transactions and triggers, bilingual RTL UI, performant CSS motion, testing, deployment pitfalls) and section 9 the Claude Code skills used, installed globally with `npx skills add … -g -a claude-code`.
