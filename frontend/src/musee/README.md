# Musée : créer une nouvelle salle

Une salle = **un fichier de config**. Les composants (`components/`), les hooks et l'API sont communs à toutes les salles.

```
musee/
├── types.ts              types alignés sur l'API (Salle, Oeuvre) + ConfigSalle
├── api.ts                GET /api/salles…, /api/oeuvres…, repli sur les données locales
├── hooks/                useSalle (chargement), useOeuvreSelectionnee (fiche ouverte)
├── components/           SalleMusee, MurOeuvres, CadreOeuvre, ScenePiedestaux3D, FicheOeuvre, BasculeVue
├── scene3d/              scène three.js des piédestaux (vue 3D d'une salle)
├── salles/               une config par salle + index.ts (registre)
├── visite3d/             visite à la première personne : plan, déplacement, visée, scène, composants
└── musees/               un fichier par musée visitable + index.ts (registre)
```

## Étapes

1. **Copier la config** : duplique `salles/explorer-l-univers.ts` (ex. `salles/soigner.ts`). Change le `slug` (le même que la salle du back), le thème (couleurs CSS) et la liste `oeuvres` (données de repli quand l'API ne répond pas, écrites avec `definirOeuvre`).
2. **Placer les œuvres** :
   - `mur` : `{ slug, colonne, ligne, largeur? }` sur une grille de `colonnesMur` colonnes. Une œuvre renvoyée par l'API mais absente de `mur` est accrochée à la suite.
   - `objets3D` : `{ slug, forme, couleur, position: [x, z] }`, formes `sphere`, `cube`, `tore`, `cone`, `cylindre`, `icosaedre`. Laisse le tableau vide pour une salle sans vue 3D.
3. **Ajouter au registre** : importe ta config dans `salles/index.ts` et ajoute-la à `SALLES`. La page `/salles/<slug>` fonctionne tout de suite.
4. **Données du back** : ajoute la salle dans `backend/src/seed/data/salles.json` et ses œuvres dans `oeuvres.json` (champ `salle` = slug). Les slugs des œuvres doivent être identiques côté front et back.
5. **Tester** : `salles/salles.test.ts` vérifie automatiquement chaque salle du registre (slugs cohérents, placements dans la grille). Lance `npm test` (ou `docker compose exec frontend npm test`) et ouvre `http://localhost:5173/salles/<slug>`.

## Ajouter une salle à la visite 3D

La visite (`/visite`, ou `/visite/<musee>`) assemble des salles du registre en un bâtiment : les pièces sont alignées d'ouest en est, reliées par une porte au centre.

1. Crée la salle comme ci-dessus (config + registre).
2. Ajoute-la dans `musees/exemple.ts` (ou dans un nouveau musée déclaré dans `musees/index.ts`) : `{ salle: '<slug>', largeur?: 10, profondeur?: 8 }`.
3. C'est tout : les œuvres de `objets3D` sont posées sur des piédestaux (position `[x, z]` depuis le centre de la pièce : laisse libre l'allée `z = 0` entre les portes), toutes les autres sont accrochées en tableaux sur les murs, réparties automatiquement. Une toile avec le titre et l'année est générée si l'œuvre n'a pas d'image.

La visite s'affiche en plein écran. Commandes : flèches ou ZQSD pour marcher (dès l'arrivée, sans clic), glisser la souris pour regarder (ou « Capturer la souris » dans l'aide, Échap pour la libérer), clic ou Entrée sur l'œuvre visée pour ouvrir sa fiche, F pour le plein écran du navigateur. À la fermeture de la fiche, la visite reprend aussitôt.

## Accessibilité

- Le mur est une liste de boutons : Tab pour entrer, flèches / Début / Fin pour passer d'une œuvre à l'autre, Entrée pour ouvrir la fiche.
- La vue 3D est doublée d'une liste de boutons (clavier et lecteurs d'écran) ; sans WebGL, seule la liste s'affiche.
- La visite 3D se pilote au clavier sans clic préalable et le bouton « Œuvres » ouvre la liste de toutes les œuvres en boutons ; sans WebGL, elle affiche les murs 2D.
- La fiche se ferme avec Échap ; le focus revient sur l'œuvre ouverte.
- Renseigne `imageAlt` pour toute œuvre qui a une `imageUrl`.
