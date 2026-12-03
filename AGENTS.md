# Instructions pour les agents de code

Ce fichier est la **source unique** des consignes pour tous les agents IA (Claude Code, Codex, Copilot, Cursor, Gemini…). `CLAUDE.md`, `.github/copilot-instructions.md` et `.cursor/rules/` renvoient ici : modifie ce fichier, pas les copies.

Langue : réponds, commente et écris les messages de commit **en français**.

## Le projet

Nuit de l'Info 2026, équipe **CTRL+C**. Sujet : le musée des réussites de l'Humanité (2006 → 2046).

| Partie | Dossier | Techno |
| --- | --- | --- |
| Front | `frontend/` | React 19, React Router 7, TypeScript, Vite 7, Tailwind CSS v4 |
| Back | `backend/` | NestJS 11, TypeORM, `class-validator`, Swagger (dev), préfixe `/api` |
| Base | `docker-compose.yml` | PostgreSQL 17 (+ pgAdmin en dev) |
| Prod | `docker-compose.prod.yml` | nginx (front + proxy `/api`), déploiement GitHub Actions sur VPS |

## Règles absolues (ne jamais enfreindre)

1. **Ne JAMAIS modifier, renommer ni supprimer `.github/workflows/appeler-tps-challenge.yml`.** C'est l'appel à l'usine qualité du défi Toyota TPS : y toucher disqualifie l'équipe. Même pour « corriger » un avertissement.
2. **Aucun secret en dur** : pas de mot de passe, token, clé d'API ni URL avec identifiants dans le code, les Dockerfiles, les compose ou les tests. La prod lit tout depuis les secrets GitHub (variables d'environnement). Les fichiers `.env*` ne sont jamais commités.
3. **`main` est protégée** : pas de push direct, pas de force-push. Tout passe par une branche + une pull request, mergée seulement quand les checks « Backend (typage + tests + build) » et « Frontend (typage + tests + build) » sont verts.
4. **Conteneurs non-root** : le backend tourne avec `USER node`, le front avec `nginxinc/nginx-unprivileged` (port 8080). Tout nouveau Dockerfile doit finir sur un utilisateur non privilégié.
5. **Installation des dépendances** : toujours `npm ci --ignore-scripts` (CI, Dockerfiles, scripts). N'ajoute jamais de script `postinstall`.

## Qualité : défi Toyota TPS / SonarCloud

Le dépôt est noté en continu (Quality Gate SonarCloud, alertes de sécurité, régularité des livraisons).

- **Tests obligatoires** avec tout nouveau code : Vitest + `@vitest/coverage-v8`. **Couverture ≥ 80 % sur le nouveau code** (seuil du Quality Gate).
  - Front : `frontend/src/**/*.test.{ts,tsx}` (jsdom, Testing Library).
  - Back : `backend/src/**/*.spec.ts` (environnement node, SWC pour les décorateurs).
- Zéro nouveau bug, vulnérabilité ou « security hotspot » Sonar ; pas de code dupliqué copié-collé.
- **Heijunka** : petits commits réguliers et petites PR (une idée par PR), mergées souvent (toutes les 30 à 60 min), plutôt qu'une grosse PR en fin de nuit.
- Ne désactive, ne saute (`.skip`) ni ne supprime jamais un test pour faire passer la CI : corrige le code.

## Commandes

Tout tourne dans Docker. **Ne lance pas `npm install` sur la machine hôte** (binaires Linux/macOS mélangés) : passe par `docker compose exec`.

```bash
docker compose up -d                          # lancer le dev (hot reload)
docker compose exec backend npm run typecheck
docker compose exec backend npm test          # ou npm run test:cov
docker compose exec frontend npm run typecheck
docker compose exec frontend npm test         # ou npm run test:cov
docker compose exec backend npm install <paquet>   # ajouter une dépendance (commite le lockfile)
```

Hors Docker (CI, agent dans un conteneur Linux) : dans `backend/` ou `frontend/`, `npm ci --ignore-scripts` puis `npm run typecheck`, `npm test`, `npm run build`. Ce sont exactement les étapes de la CI (`.github/workflows/ci.yml`) : lance-les toutes avant de proposer une PR.

## Conventions

- **Branches** : `type/description-courte` (ex. `feat/page-salle`, `fix/seed-doublons`).
- **Commits** : `type(zone): description` en français. Types : `feat`, `fix`, `test`, `docs`, `refactor`, `chore`, `ci`. Zones : `front`, `back`, `infra`, `securite`…
- **Front** : une page = un fichier dans `frontend/src/pages/` + une ligne dans `router.tsx`. Tailwind dans le TSX, ou CSS classique / CSS Modules à côté du composant.
- **Back** : un module NestJS par domaine (`oeuvres/`, `salles/`, `expositions/`, `parcours/`, `visites/`…), importé dans `app.module.ts`. Valide les entrées avec des DTO `class-validator`, documente avec les décorateurs Swagger.
- **Base** : schéma généré depuis les entités TypeORM (`DB_SYNC=true`), pas de migrations. Données de départ dans `backend/src/seed/`.
- **Accessibilité** : textes alternatifs, navigation clavier, contrastes suffisants.
- **Pages légales** (`/mentions-legales`, `/confidentialite`, `/a-propos`) : si une fonctionnalité collecte des données, mets à jour la politique de confidentialité.

## Avant d'ouvrir une PR

- [ ] typecheck, tests et build passent dans `backend/` et `frontend/`
- [ ] tests ajoutés pour le nouveau code (couverture ≥ 80 %)
- [ ] aucun secret, aucun `.env` dans le diff
- [ ] `.github/workflows/appeler-tps-challenge.yml` intact
- [ ] PR petite, titre au format des commits
