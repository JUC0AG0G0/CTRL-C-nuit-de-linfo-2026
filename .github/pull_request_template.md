## Quoi et pourquoi

<!-- Une idée par PR. Titre au format `type(zone): description`. -->

## Checklist défi Toyota TPS

- [ ] typecheck, tests et build passent dans `backend/` et `frontend/`
- [ ] tests ajoutés pour le nouveau code (couverture du nouveau code ≥ 80 %)
- [ ] checks verts : Backend, Frontend et « SonarCloud (Quality Gate de la PR) »
- [ ] aucun secret, aucun `.env` dans le diff
- [ ] `.github/workflows/appeler-tps-challenge.yml` intact
- [ ] la PR ne fait baisser ni la couverture ni la note de sécurité (sinon malus −5)
