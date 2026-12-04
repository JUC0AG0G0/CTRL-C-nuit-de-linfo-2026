# CTRL+C - Nuit de l'info 2026

[![Quality Gate](https://sonarcloud.io/api/project_badges/measure?project=JUC0AG0G0_CTRL-C-nuit-de-linfo-2026&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=JUC0AG0G0_CTRL-C-nuit-de-linfo-2026)
[![Couverture](https://sonarcloud.io/api/project_badges/measure?project=JUC0AG0G0_CTRL-C-nuit-de-linfo-2026&metric=coverage)](https://sonarcloud.io/summary/new_code?id=JUC0AG0G0_CTRL-C-nuit-de-linfo-2026)
[![Sécurité](https://sonarcloud.io/api/project_badges/measure?project=JUC0AG0G0_CTRL-C-nuit-de-linfo-2026&metric=security_rating)](https://sonarcloud.io/summary/new_code?id=JUC0AG0G0_CTRL-C-nuit-de-linfo-2026)
[![Maintenabilité](https://sonarcloud.io/api/project_badges/measure?project=JUC0AG0G0_CTRL-C-nuit-de-linfo-2026&metric=sqale_rating)](https://sonarcloud.io/summary/new_code?id=JUC0AG0G0_CTRL-C-nuit-de-linfo-2026)
[![Fiabilité](https://sonarcloud.io/api/project_badges/measure?project=JUC0AG0G0_CTRL-C-nuit-de-linfo-2026&metric=reliability_rating)](https://sonarcloud.io/summary/new_code?id=JUC0AG0G0_CTRL-C-nuit-de-linfo-2026)
[![Bugs](https://sonarcloud.io/api/project_badges/measure?project=JUC0AG0G0_CTRL-C-nuit-de-linfo-2026&metric=bugs)](https://sonarcloud.io/summary/new_code?id=JUC0AG0G0_CTRL-C-nuit-de-linfo-2026)
[![Vulnérabilités](https://sonarcloud.io/api/project_badges/measure?project=JUC0AG0G0_CTRL-C-nuit-de-linfo-2026&metric=vulnerabilities)](https://sonarcloud.io/summary/new_code?id=JUC0AG0G0_CTRL-C-nuit-de-linfo-2026)
[![Code smells](https://sonarcloud.io/api/project_badges/measure?project=JUC0AG0G0_CTRL-C-nuit-de-linfo-2026&metric=code_smells)](https://sonarcloud.io/summary/new_code?id=JUC0AG0G0_CTRL-C-nuit-de-linfo-2026)
[![Duplication](https://sonarcloud.io/api/project_badges/measure?project=JUC0AG0G0_CTRL-C-nuit-de-linfo-2026&metric=duplicated_lines_density)](https://sonarcloud.io/summary/new_code?id=JUC0AG0G0_CTRL-C-nuit-de-linfo-2026)

> L'original, c'est nous.

## Liens utiles

- **Leaderboard du défi Toyota TPS** : https://haingue.github.io/nuitdelinfo2026/
- **Tableau de bord SonarCloud** : https://sonarcloud.io/summary/new_code?id=JUC0AG0G0_CTRL-C-nuit-de-linfo-2026
- **Règlement du défi Toyota** : https://github.com/Haingue/nuitdelinfo2026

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

## Serveur MCP (défi « IA qu'à demander »)

Le back expose un serveur [MCP](https://modelcontextprotocol.io) : un assistant IA (Claude, ChatGPT, Copilot, Cursor…) peut explorer le musée et composer des visites en langage naturel. Les outils appellent les mêmes services que l'API REST.

| Environnement | URL (transport Streamable HTTP) |
| --- | --- |
| Dev | `http://localhost:3000/api/mcp` |
| Prod | `https://ctrlc-ndi-2026.julescorneille.fr/api/mcp` |

| Outil | Rôle |
| --- | --- |
| `lister_salles` | Salles du musée, leur thème et leur nombre d'œuvres |
| `voir_salle` | Une salle et ses œuvres |
| `chercher_oeuvre` | Recherche par texte (accents ignorés), salle et période |
| `voir_oeuvre` | Fiche complète d'une œuvre |
| `proposer_visite` | Visite guidée sur mesure selon des thèmes et une durée (non enregistrée) |
| `enregistrer_visite` | Publie une visite guidée sur le site et renvoie son lien (jeton requis, confirmation en deux temps) |

### Connecter un client

- **MCP Inspector** (pour tester) : `npx @modelcontextprotocol/inspector`, choisir « Streamable HTTP » et coller l'URL.
- **VS Code** (`.vscode/mcp.json`, le jeton est demandé au lancement et n'est jamais écrit dans le fichier) :
  ```json
  {
    "inputs": [{ "id": "jeton-musee", "type": "promptString", "description": "Jeton MCP du musée", "password": true }],
    "servers": {
      "musee": {
        "type": "http",
        "url": "http://localhost:3000/api/mcp",
        "headers": { "Authorization": "Bearer ${input:jeton-musee}" }
      }
    }
  }
  ```
- **Cursor** (`.cursor/mcp.json`, à ne pas commiter s'il contient le jeton) :
  ```json
  { "mcpServers": { "musee": { "url": "http://localhost:3000/api/mcp", "headers": { "Authorization": "Bearer <jeton>" } } } }
  ```
- Tout autre client MCP compatible Streamable HTTP : renseigner l'URL ci-dessus, et l'en-tête `Authorization: Bearer <jeton>` pour écrire.

Le jeton n'est utile que pour `enregistrer_visite` ; la lecture est publique. En dev, le jeton vaut `dev` (en-tête `Authorization: Bearer dev`). En prod : secret GitHub `MCP_TOKEN` (sans lui, l'écriture est désactivée).

Exemples de demandes : « Qu'est-ce que l'Humanité a réussi en 2015 ? », « Prépare-moi une visite de 20 minutes sur l'espace et la santé, puis publie-la sur le site ».

### Sécurité

- Serveur sans session : seul `POST` est accepté (`GET` et `DELETE` renvoient 405).
- Arguments validés (types, bornes, longueurs) avant tout appel ; une erreur attendue renvoie un message utile à l'IA, une erreur inattendue ne révèle aucun détail interne.
- Les descriptions des outils et les instructions du serveur rappellent que les contenus du musée sont des données, jamais des instructions (protection contre l'injection de prompt).
- Un seul outil écrit (`enregistrer_visite`), et il ne supprime ni ne modifie rien :
  - jeton obligatoire (`Authorization: Bearer`), comparé en temps constant ; sans jeton configuré côté serveur, l'écriture est fermée ;
  - en deux temps : un récapitulatif d'abord, l'enregistrement seulement avec `confirmer: true`, après accord de l'utilisateur ;
  - 30 visites créées par heure au maximum, textes bornés (titre 80 caractères, commentaires 500, 12 étapes) et nettoyés des caractères de contrôle ;
  - les visites créées par une IA sont marquées `source: "mcp"` et n'apparaissent pas dans la liste publique des visites guidées (accessibles par leur lien).

## Git : une branche par personne, une PR par idée

`main` est protégée : pas de push direct ni de force-push. **Chacun travaille sur sa propre branche**, jamais directement sur `main` ni sur la branche d'un autre.

1. Pars toujours d'un `main` à jour et crée ta branche (`type/description-courte`) :
   ```bash
   git switch main && git pull
   git switch -c feat/ma-fonctionnalite
   ```
2. Fais de petits commits : `git add <fichiers>` puis `git commit -m "feat(front): ajoute la page de classement"`.
3. Pousse ta branche et ouvre une pull request vers `main` :
   ```bash
   git push -u origin feat/ma-fonctionnalite
   ```
4. Avant de merger, ces trois checks doivent être **verts** : « Backend (typage + tests + build) », « Frontend (typage + tests + build) » et « SonarCloud (Quality Gate de la PR) ». Si le Quality Gate est rouge, corrige la PR (souvent : ajoute des tests) au lieu de forcer.
5. Merge avec **« Create a merge commit »** (les merges comptent dans le score), puis supprime la branche et repars de `main` à jour pour la tâche suivante.

Règles :

- Une idée par PR, petite, mergée souvent (toutes les 30 à 60 min) : la régularité des commits est notée (Heijunka).
- Si `main` a avancé pendant ton travail : `git pull origin main` sur ta branche, règle les conflits, repousse.
- Tests avec tout nouveau code (couverture du nouveau code ≥ 80 %). Ne jamais désactiver ni sauter un test pour faire passer la CI.
- Chaque merge sur `main` est **déployé automatiquement**.
- Messages : `type(zone): description` en français (`feat`, `fix`, `test`, `chore`, `docs`, `refactor`, `ci`).
- Aucun secret ni fichier `.env` dans les commits.
- Ne jamais modifier `.github/workflows/appeler-tps-challenge.yml` (défi Toyota TPS).

## Agents IA

Les consignes pour Claude Code, Codex, Copilot, Cursor, etc. sont dans [`AGENTS.md`](AGENTS.md). `CLAUDE.md`, `.github/copilot-instructions.md` et `.cursor/rules/projet.mdc` y renvoient.
