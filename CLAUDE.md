# CLAUDE.md

Les consignes du projet sont dans `AGENTS.md`, partagé par tous les agents : lis-le et respecte-le. Interdits critiques :

1. Ne jamais modifier `.github/workflows/appeler-tps-challenge.yml` (empreinte vérifiée : disqualification).
2. Aucune exclusion Sonar, aucun changement de Quality Gate ou de profil ; seuils de couverture uniquement dans `test:ci`, jamais dans `vitest.config`.
3. Avant chaque push : typecheck, build et `npm run test:ci` (≥ 80 %) dans `backend/` et `frontend/` ; tout nouveau code avec ses tests.
4. Aucun secret en dur, pas de push sur `main`, jamais casser `main` volontairement.
5. Petits commits réguliers, PR à description courte ou vide, merge commit (pas de squash).

@AGENTS.md
