# Format du rapport `greenskill-rapport.md`

```markdown
# Rapport GreenSkill

Zone analysée : <zone> · Date : <AAAA-MM-JJ> · Commit : <sha court>
Scanner : <n> candidats, <c> confirmés, <f> faux positifs

## Synthèse

| Priorité | Constats | Ressources principales |
|----------|----------|------------------------|
| P1       | …        | …                      |
| P2       | …        | …                      |
| P3       | …        | …                      |

## Constats

### P1 · F-3D-03 · Ratio de pixels non plafonné
- Emplacement : `frontend/src/planete/Scene.ts:42`
- Ressource : GPU · Fréquence : chaque image (chemin chaud) · Certitude : certain
- Constat : `setPixelRatio(window.devicePixelRatio)` calcule 9 fois plus de pixels sur un écran 3×.
- Correctif proposé : `setPixelRatio(Math.min(window.devicePixelRatio, 2))`.
- Mesure prévue : `renderer.getDrawingBufferSize()` (voir mesure.md, Rendu 3D).

<!-- un bloc par constat, triés par priorité -->

## Faux positifs écartés

| Emplacement | ID | Raison |
|-------------|----|--------|
| `backend/src/seed/seed.service.ts:18` | B-API-02 | `readFileSync` exécuté une seule fois au démarrage, hors requête |

## Corrections

| ID | Emplacement | Avant | Après | Gain | Mesure |
|----|-------------|-------|-------|------|--------|
| F-3D-03 | `Scene.ts:42` | 8,3 M px | 3,7 M px | −55 % | `getDrawingBufferSize` sur écran 3× |
| B-DB-01 | `musees.service.ts:31` | 13 requêtes | 1 requête | −92 % | compteur de logger TypeORM |
| F-NET-01 | `APropos.tsx:20` | annulée | — | 0 % | gain nul : la page est déjà mise en cache par le navigateur |
```

Règles :
- Chaque constat porte un ID qui existe dans un catalogue. Un défaut absent des catalogues reçoit un ID `X-<ressource>-<n>` (par exemple `X-CPU-1`) et une phrase qui explique pourquoi il consomme.
- Les chiffres de la section Corrections sont mesurés, jamais estimés. Une correction non mesurée est marquée « non mesurée ».
