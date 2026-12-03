# Musée : créer une nouvelle salle

Une salle = **un fichier de config**. Les composants (`components/`), les hooks et l'API sont communs à toutes les salles.

```
musee/
├── types.ts              types alignés sur l'API (Salle, Oeuvre) + ConfigSalle
├── api.ts                GET /api/salles…, /api/oeuvres…, repli sur les données locales
├── hooks/                useSalle (chargement), useOeuvreSelectionnee (fiche ouverte)
├── components/           SalleMusee, MurOeuvres, CadreOeuvre, ScenePiedestaux3D, FicheOeuvre, BasculeVue
├── scene3d/              création de la scène three.js (fonctions testables)
└── salles/               une config par salle + index.ts (registre)
```

## Étapes

1. **Copier la config** : duplique `salles/explorer-l-univers.ts` (ex. `salles/soigner.ts`). Change le `slug` (le même que la salle du back), le thème (couleurs CSS) et la liste `oeuvres` (données de repli quand l'API ne répond pas, écrites avec `definirOeuvre`).
2. **Placer les œuvres** :
   - `mur` : `{ slug, colonne, ligne, largeur? }` sur une grille de `colonnesMur` colonnes. Une œuvre renvoyée par l'API mais absente de `mur` est accrochée à la suite.
   - `objets3D` : `{ slug, forme, couleur, position: [x, z] }`, formes `sphere`, `cube`, `tore`, `cone`, `cylindre`, `icosaedre`. Laisse le tableau vide pour une salle sans vue 3D.
3. **Ajouter au registre** : importe ta config dans `salles/index.ts` et ajoute-la à `SALLES`. La page `/salles/<slug>` fonctionne tout de suite.
4. **Données du back** : ajoute la salle dans `backend/src/seed/data/salles.json` et ses œuvres dans `oeuvres.json` (champ `salle` = slug). Les slugs des œuvres doivent être identiques côté front et back.
5. **Tester** : `salles/salles.test.ts` vérifie automatiquement chaque salle du registre (slugs cohérents, placements dans la grille). Lance `npm test` (ou `docker compose exec frontend npm test`) et ouvre `http://localhost:5173/salles/<slug>`.

## Accessibilité

- Le mur est une liste de boutons : Tab pour entrer, flèches / Début / Fin pour passer d'une œuvre à l'autre, Entrée pour ouvrir la fiche.
- La vue 3D est doublée d'une liste de boutons (clavier et lecteurs d'écran) ; sans WebGL, seule la liste s'affiche.
- La fiche se ferme avec Échap ; le focus revient sur l'œuvre ouverte.
- Renseigne `imageAlt` pour toute œuvre qui a une `imageUrl`.
