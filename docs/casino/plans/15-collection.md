# Plan 15 : la collection et son coach

> **Pour les agents :** sous-skill requis : superpowers:subagent-driven-development (recommandé) ou superpowers:executing-plans. Les étapes utilisent des cases à cocher (`- [ ]`).

**Objectif :** sur `/collection`, le joueur voit les 52 cartes, possédées ou non, et le coach lui dit combien de boosters il lui faudra en moyenne pour compléter sa collection, d'après 1 000 ouvertures simulées.

**Architecture :** `collection.coach.ts` simule des ouvertures de boosters avec les **vraies règles** du plan 14 (`tirerBooster`) à partir de la collection actuelle, et en tire la moyenne. `cartes-contenu.ts` associe à chaque code le contenu défini par l'équipe (vide au départ). La page `Collection.tsx` affiche la grille et le message.

**Stack :** TypeScript pur, React 19, Tailwind v4.

**Spec :** `cgi-casino.md` §6.1 (`cartes-contenu.ts`), §6.2, §6.3 (coach de collection), §11 (route `/collection`).

**Branche :** `feat/casino-collection` · **Titre de la PR :** `feat(casino): page collection et estimation des boosters restants`

## Contraintes

Voir `docs/casino/README.md`. Constantes ajoutées (défaut) : `COLLECTION_SIMULATIONS = 1000`, `COLLECTION_MAX_BOOSTERS_SIMULES = 10000`.

Décisions propres à ce plan :
- **Plafond de simulation** : une collection simulée s'arrête après `COLLECTION_MAX_BOOSTERS_SIMULES` boosters, même incomplète. En pratique, on n'atteint jamais ce plafond avec `hasardCrypto` : il évite la boucle infinie avec un `hasardSequence` qui ne sort jamais certaines cartes.
- **Ordres de grandeur** (mesurés par une simulation de 20 000 collections) : environ 66 boosters en partant de zéro, 49 si on a déjà les 4 as, 27 s'il ne manque qu'un as. La rareté des as fait l'essentiel de l'attente.
- **Calcul dans un `useMemo`** dépendant de `collection` : c'est une exception assumée à la règle « le hasard dans les gestionnaires ». L'estimation n'a aucun effet de bord (ni débit, ni crédit, ni sauvegarde), et `StrictMode` peut la recalculer sans conséquence. Elle prend environ 40 ms grâce au tampon de `hasardCrypto` (plan 02).
- Les cartes manquantes se calculent à partir de `paquetComplet()` : un code inconnu ou répété dans la sauvegarde ne fausse pas le compte.

## Points de vigilance (couverts par les tests ci-dessous)

1. Collection complète : « Ta collection est complète », sans simulation (aucun appel au hasard) ni division par zéro.
2. Collection contenant un code inconnu (`'joker'`) ou répété : le compte reste juste (« il te manque 51 cartes » avec `['as-pique', 'as-pique', 'joker']`).
3. Un `hasardSequence([0])` (que des 2 de pique) : la simulation s'arrête au plafond au lieu de boucler.
4. Les cartes non possédées sont annoncées comme telles aux lecteurs d'écran (« as de pique : pas encore obtenue »), et pas seulement grisées.
5. Le message n'affiche que des nombres arrondis et accorde le pluriel : jamais « 65.843 boosters » ni « 1 cartes ».

---

### Tâche 1 : contenu des cartes et coach de collection

**Fichiers :**
- Créer `frontend/src/casino/cartes-contenu.ts`
- Créer `frontend/src/casino/collection/collection.coach.ts` (+ `.test.ts`)
- Modifier `frontend/src/casino/coach/messages.ts` : ajouter un bloc `MESSAGES_COLLECTION` à la fin du fichier
- Modifier `frontend/src/casino/economie.config.ts`

**Interfaces :**
- Consomme : `CodeCarte`, `Hasard`, `paquetComplet`, `tirerBooster` (plan 14), `formater`.
- Produit :

```ts
// cartes-contenu.ts (rempli plus tard par l'équipe, §6.1)
export interface ContenuCarte { titre: string; image?: string; description?: string }
export const CONTENU_CARTES: Partial<Record<CodeCarte, ContenuCarte>> = {};
// collection.coach.ts
export function cartesManquantes(possedees: readonly CodeCarte[]): CodeCarte[];   // dans l'ordre de paquetComplet()
export function boostersMoyensPourCompleter(possedees: readonly CodeCarte[], hasard: Hasard,
  simulations: number = COLLECTION_SIMULATIONS): number;                      // moyenne brute ; 0 si rien ne manque
export function coachCollection(possedees: readonly CodeCarte[], hasard: Hasard): MessageCoach;
```

Gabarits (`MESSAGES_COLLECTION`) :
- `complete` : « Ta collection est complète : les 52 cartes sont à toi. »
- `estimation` : « Il te manque {manquantes} : il te faudra en moyenne {boosters} boosters pour la compléter (estimation sur {simulations} ouvertures simulées). Les as, tirés à {tauxAs} par carte, sont les plus longs à obtenir. »
- `{boosters}` est arrondi avec `Math.round` ; `{manquantes}` s'écrit « 1 carte » ou « 51 cartes » ; `{tauxAs}` vaut `pourcentage(TAUX_RARETE.legendaire)`.

- [ ] **Étape 1 : écrire les tests**

```ts
it('liste les cartes manquantes en ignorant les codes inconnus et répétés', () =>
  expect(cartesManquantes(['as-pique', 'as-pique', 'joker' as CodeCarte])).toHaveLength(51));
it('renvoie 0 sans tirer de hasard quand la collection est complète', () => {
  const hasard = { entier: vi.fn(), reel: vi.fn() };
  expect(boostersMoyensPourCompleter(TOUTES, hasard)).toBe(0); expect(hasard.reel).not.toHaveBeenCalled();
});
it('estime environ 66 boosters en partant de zéro', () =>
  expect(boostersMoyensPourCompleter([], hasardCrypto)).toBeGreaterThan(60)  /* et < 72 */);
it('estime environ 27 boosters quand il ne manque qu\'un as', () => { /* 51 cartes → dans [24, 30] */ });
it('s\'arrête au plafond avec un hasard qui ne sort jamais certaines cartes', () =>
  expect(boostersMoyensPourCompleter([], hasardSequence([0]), 2)).toBe(COLLECTION_MAX_BOOSTERS_SIMULES));
it('écrit un message arrondi', () => { /* collection vide, mock de la moyenne → 65.84 : message contenant « 66 boosters » et « 52 cartes » */ });
it('accorde « 1 carte » au singulier', () => { /* 51 cartes possédées → « Il te manque 1 carte : » */ });
it('félicite quand la collection est complète', () => expect(coachCollection(TOUTES, hasardCrypto).code).toBe('complete'));
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent** : `docker compose exec frontend npx vitest run src/casino/collection`
- [ ] **Étape 3 : implémenter**
- [ ] **Étape 4 : lancer les tests et vérifier qu'ils passent** (les deux tests statistiques prennent moins d'une seconde grâce au tampon du hasard)
- [ ] **Étape 5 : commit** `feat(casino): estimation des boosters restants par simulation`

---

### Tâche 2 : page `/collection`

**Fichiers :**
- Créer `frontend/src/pages/casino/Collection.tsx` (+ `.test.tsx`)
- Modifier `frontend/src/router.tsx` : ajouter `{ path: 'collection', element: <Collection /> }` à la fin des routes du casino
- Modifier `frontend/src/components/casino/BarreCasino.tsx` (+ son test) : lien « Collection »
- Modifier `frontend/src/pages/casino/Boutique.tsx` (+ son test) : lien « Voir ma collection » après l'ouverture, s'il n'existe pas encore

**Interfaces :**
- Consomme : `useCasino().collection`, `paquetComplet`, `COULEURS`, `nomCarte`, `rarete`, `CONTENU_CARTES`, le composant `Carte`, `PanneauCoach`, la tâche 1.
- Produit : `export default function Collection()`.

Affichage :
- un compteur « 12 / 52 cartes » ;
- 4 rangées (une par couleur), 13 cartes par rangée, de 2 à l'as. Une carte possédée s'affiche avec le composant `Carte`, sa rareté et `CONTENU_CARTES[code]?.titre` s'il existe. Une carte manquante est un emplacement vide en pointillés, `role="img"` et `aria-label` « as de pique : pas encore obtenue » ;
- le coach : `useMemo(() => coachCollection(collection, hasardCrypto), [collection])`, dans `PanneauCoach` ;
- un lien « Acheter un booster » vers `/boutique`.

- [ ] **Étape 1 : écrire les tests** (mock de `coachCollection` pour garder des tests rapides et déterministes)

```ts
it('affiche les 52 emplacements et le compteur', () => { /* collection ['as-pique', '2-coeur'] → « 2 / 52 cartes » */ });
it('annonce les cartes non obtenues aux lecteurs d\'écran', () =>
  expect(screen.getByRole('img', { name: 'roi de trèfle : pas encore obtenue' })).toBeInTheDocument());
it('affiche le titre défini dans cartes-contenu', () => { /* vi.mock de CONTENU_CARTES : { 'as-pique': { titre: 'Le Web' } } */ });
it('affiche le message du coach');
it('ne recalcule pas l\'estimation à chaque rendu', () => { /* rerender avec la même collection : coachCollection appelé une seule fois (hors StrictMode) */ });
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent**
- [ ] **Étape 3 : implémenter**
- [ ] **Étape 4 : vérifications complètes** : `typecheck`, `test:ci` et `build`, tout est vert. Les tests existants de `router.test.tsx` restent verts.
- [ ] **Étape 5 : commit** `feat(casino): page collection avec les 52 cartes et le coach`

---

## Recette manuelle

- [ ] Lien « Collection » de la barre : sauvegarde neuve → « 0 / 52 cartes », 52 emplacements vides, et le coach annonce environ 66 boosters.
- [ ] Acheter un booster, puis revenir : les nouvelles cartes s'affichent, et l'estimation baisse un peu.
- [ ] Console : `s.collection = [...toutes les cartes sauf 'as-coeur']`, recharger : « il te manque 1 carte », environ 27 boosters.
- [ ] Console : les 52 codes, recharger : « Ta collection est complète ».
- [ ] Console : `s.collection = ['joker']`, recharger : « 0 / 52 cartes », aucune erreur.
- [ ] Recharger la page : la collection est conservée.
- [ ] Parcourir la grille au lecteur d'écran (ou dans l'arbre d'accessibilité) : chaque carte manquante est annoncée comme « pas encore obtenue ».
