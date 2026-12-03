# Instructions pour GitHub Copilot

Les consignes complètes sont dans [`AGENTS.md`](../AGENTS.md) à la racine du dépôt : c'est la source de vérité, lis-la avant de proposer du code. Rappel des points essentiels :

- Réponds et écris les commits en français, au format `type(zone): description`.
- **Ne jamais modifier `.github/workflows/appeler-tps-challenge.yml`** (défi Toyota TPS : disqualification).
- Aucun secret en dur ; la prod lit tout depuis les variables d'environnement.
- `main` est protégée : branche + pull request, CI verte obligatoire.
- Tout nouveau code vient avec des tests Vitest (`*.test.tsx` au front, `*.spec.ts` au back), couverture ≥ 80 % sur le nouveau code.
- Dépendances : `npm ci --ignore-scripts`, jamais de script `postinstall`.
- Conteneurs non-root (`USER node`, `nginx-unprivileged`).
- Stack : React 19 + Vite + Tailwind v4 (`frontend/`), NestJS 11 + TypeORM + PostgreSQL 17 (`backend/`).
- Petits commits et petites PR, souvent (Heijunka).
