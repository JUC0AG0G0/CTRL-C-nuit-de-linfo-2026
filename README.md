# CTRL+C - Nuit de l'info 2026

> L'original, c'est nous.

Base de projet : front React, API NestJS, base PostgreSQL. Tout se lance avec une seule commande.

## Démarrer (dev)

Prérequis : **Docker**. Rien d'autre à installer ni à configurer.

```bash
docker compose up
```

Le premier démarrage installe les dépendances (quelques minutes). Ensuite, le hot reload est actif : modifie un fichier dans `frontend/src` ou `backend/src`, tout se met à jour tout seul.

| Service | URL |
| --- | --- |
| Application (front) | http://localhost:5173 |
| API | http://localhost:3000/api |
| Swagger (dev uniquement) | http://localhost:3000/api/docs |
| pgAdmin | http://localhost:5050 (aucun identifiant) |
| PostgreSQL | `localhost:5432` (utilisateur et base : `ctrlc`, sans mot de passe) |

En dev, il n'y a aucun mot de passe : PostgreSQL et pgAdmin ne sont accessibles que depuis ta machine (`127.0.0.1`). Dans pgAdmin, le serveur « CTRL+C (dev) » est déjà déclaré.

Les dépendances sont installées dans `frontend/node_modules` et `backend/node_modules` (par Docker), ce qui permet à VS Code de trouver les types sans rien installer en local. **Ne lance pas `npm install` sur ta machine** : utilise `docker compose exec ...`, sinon les binaires (Linux / macOS) se mélangent.

```bash
docker compose up -d            # en arrière-plan
docker compose logs -f backend  # logs d'un service
docker compose down             # arrêter (les données sont gardées)
docker compose down -v          # arrêter et effacer la base
```

## À faire pendant la Nuit de l'info

- [ ] Donner un style aux pages « À propos », « Politique de confidentialité » et « Mentions légales »
- [ ] Ajouter des liens vers ces trois pages (par exemple dans l'en-tête ou le pied de page du site)
- [ ] Ajouter un lien « Retourner sur le site » sur chacune de ces trois pages
- [ ] Créer les secrets GitHub (`APP_PORT`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`)
- [ ] Ajouter le DNS et le Proxy Host dans Nginx Proxy Manager
- [ ] Vérifier que le déploiement automatique passe au vert sur le VPS
- [ ] Mettre à jour la politique de confidentialité si le site collecte des données (formulaire, comptes, statistiques)

## Stack

| Partie | Techno |
| --- | --- |
| Front | React 19, React Router, TypeScript (TSX), Vite, Tailwind CSS v4 + CSS classique |
| Back | NestJS, TypeScript, TypeORM, `class-validator`, Swagger (dev) |
| Base de données | PostgreSQL 17 (+ pgAdmin en dev) |
| Prod | nginx (sert le front et proxifie `/api`), Docker Compose, déploiement GitHub Actions |

## Structure

```
.
├── backend/                 API NestJS
│   └── src/
│       ├── main.ts          démarrage, préfixe /api, Swagger (dev)
│       ├── app.module.ts    connexion PostgreSQL
│       └── health.controller.ts
├── frontend/                React + Vite + Tailwind
│   └── src/
│       ├── router.tsx       les routes (une ligne par page)
│       ├── components/      Layout, SiteInfo (date de mise en ligne, dépôt, contributeurs)
│       ├── legal-info.ts    infos des pages légales (éditeur, hébergeur)
│       └── pages/           Home (hello world), À propos, mentions légales, confidentialité
├── pgadmin/servers.json     serveur pgAdmin pré-déclaré
├── docker-compose.yml       dev
├── docker-compose.prod.yml  prod
└── .github/workflows/ci.yml vérification + déploiement
```

## Ajouter une page, un module, une dépendance

- **Page** : crée `frontend/src/pages/MaPage.tsx`, puis ajoute une ligne dans `router.tsx` (et un lien dans `components/Layout.tsx`).
- **Module back** : `docker compose exec backend npx nest g resource nom`, puis vérifie qu'il est importé dans `app.module.ts`.
- **Dépendance** (dans le conteneur, pour garder `package.json` et le lockfile cohérents) :
  ```bash
  docker compose exec frontend npm install nom-du-paquet
  docker compose exec backend npm install nom-du-paquet
  ```
- Le premier `docker compose up` crée les `package-lock.json` : pense à les commiter.

## CSS : Tailwind et CSS classique

- **Tailwind** : des classes dans le TSX, ex. `className="p-4 bg-slate-900"`.
- **CSS classique** : un fichier `.css` à côté de la page, importé avec `import './MaPage.css'`
- **CSS Modules** : `MaPage.module.css`.

## Pages légales

Les pages `/mentions-legales`, `/confidentialite` et `/a-propos` sont déjà en place (aucun lien pour l'instant : à ajouter où tu veux). L'hébergeur (OVH) est renseigné. Éditeur, contact et URL sont dans `frontend/src/legal-info.ts`. Si le site collecte des données (formulaire, comptes, cookies, statistiques), la page de confidentialité doit être mise à jour.

## Date de mise en ligne et contributeurs

Affichés sur la page `/a-propos` (`components/SiteInfo.tsx`), pas sur l'accueil.

- **Dernière mise en ligne** : la date est injectée à chaque déploiement (variable `BUILD_DATE`, posée par la CI). En dev, c'est la date de lancement du serveur.
- **Contributeurs** : chargés au runtime depuis l'API GitHub (nom, photo, lien). Le dépôt doit être **public**, sinon la liste reste vide. Une personne apparaît après son premier commit poussé.

## Base de données

Aucune table pour l'instant. Les tables seront créées automatiquement depuis les entités TypeORM (`DB_SYNC=true`). Pratique pour une nuit de dev ; sur un vrai projet, on utiliserait des migrations. Si le schéma devient incohérent : `docker compose down -v` puis `docker compose up`.

## Git (tout le monde sur `main`)

```bash
git pull --rebase          # avant de commencer ET avant chaque push
git add <fichiers>
git commit -m "feat(front): ajoute la page de classement"
git pull --rebase
git push
```

- Petits commits, poussés souvent.
- Chaque push sur `main` est vérifié par la CI puis **déployé automatiquement** : ne poussez pas de code qui ne compile pas.
- Conflit pendant `git pull --rebase` : corrige les fichiers, `git add`, puis `git rebase --continue`.
- Messages : `type(zone): description` (`feat`, `fix`, `chore`, `docs`, `refactor`, `ci`).

## Production et déploiement

À chaque push sur `main`, GitHub Actions (`.github/workflows/ci.yml`) :

1. vérifie le typage et le build du **backend** et du **frontend** ;
2. si tout passe, **déploie** sur le runner self-hosted du VPS (`docker compose -f docker-compose.prod.yml up -d --build`) puis teste `/api/health`.

Si un build échoue, rien n'est redéployé : la version précédente continue de tourner.

### 1. Secrets GitHub

*Settings > Secrets and variables > Actions > New repository secret* :

| Secret | Rôle | Exemple |
| --- | --- | --- |
| `APP_PORT` | Port publié sur le VPS (libre et non standard) | `24817` |
| `POSTGRES_USER` | Utilisateur de la base | `ctrlc` |
| `POSTGRES_PASSWORD` | Mot de passe de la base | un mot de passe long et aléatoire |
| `POSTGRES_DB` | Nom de la base | `ctrlc` |
| `DB_SYNC` | *(facultatif)* création auto des tables, `true` par défaut | `true` |

Si un secret obligatoire manque, le déploiement s'arrête avec un message clair.
**Choisis `POSTGRES_PASSWORD` avant le premier déploiement** : la base est créée avec ce mot de passe, le changer ensuite casse la connexion du backend (il faudrait aussi le changer dans PostgreSQL, ou effacer le volume `ctrlc_pgdata`).

### 2. Runner self-hosted

Le runner tourne sur le VPS (label `ctrlc`, voir *Settings > Actions > Runners*). Le workflow l'utilise avec `runs-on: [self-hosted, ctrlc]`.

### 3. Domaine et reverse proxy (Nginx Proxy Manager)

1. DNS : un enregistrement A `ctrlc-ndi-2026.julescorneille.fr` vers l'IP du VPS.
2. Dans Nginx Proxy Manager : *Proxy Hosts > Add* avec
   - Domain : `ctrlc-ndi-2026.julescorneille.fr`
   - Scheme `http`, Forward Hostname : l'IP du VPS (ou la passerelle Docker), Forward Port : la valeur de `APP_PORT`
   - Onglet SSL : nouveau certificat Let's Encrypt, *Force SSL*.

Le port `APP_PORT` reste aussi joignable en HTTP direct sur l'IP du VPS, comme tes autres applications.

### Tester la prod en local

```bash
APP_PORT=24817 POSTGRES_USER=ctrlc POSTGRES_PASSWORD=test POSTGRES_DB=ctrlc \
  docker compose -f docker-compose.prod.yml up -d --build
# puis http://localhost:24817
```

## Problèmes courants

| Symptôme | Piste |
| --- | --- |
| Port déjà utilisé (5173, 3000, 5432, 5050) | Arrête l'autre programme ou change le port dans `docker-compose.yml` |
| Le hot reload ne réagit pas (Windows) | Mets le dépôt dans le système de fichiers WSL, pas dans `/mnt/c` |
| Le front affiche « Erreur 502/504 » | Le backend démarre encore (premier lancement : installation des dépendances) |
