# Plan 12 : les Dés menteurs jouables

> **Pour les agents :** sous-skill requis : superpowers:subagent-driven-development (recommandé) ou superpowers:executing-plans. Les étapes utilisent des cases à cocher (`- [ ]`).

**Objectif :** dans le musée `des-menteurs`, le joueur mise, puis affronte l'IA manche après manche (annoncer ou crier « Menteur ! ») jusqu'à ce que l'un des deux n'ait plus de dés.

**Architecture :** `commun/probabilites.ts` fournit la binomiale. `des.regles.ts` contient le lancer, les annonces, l'accusation et l'enchaînement des manches (fonctions pures). `des.ia.ts` choisit l'action de l'IA avec la loi binomiale. `DesMenteurs.tsx` fait jouer l'IA dans le gestionnaire du joueur, comme le Bluff.

**Stack :** TypeScript pur, React 19, Tailwind v4.

**Spec :** `cgi-casino.md` §10.5 (sauf l'indice et le coach, qui sont dans le plan 13), §3 (`commun/probabilites.ts`).

**Branche :** `feat/casino-des-menteurs` · **Titre de la PR :** `feat(casino): les Dés menteurs jouables contre l'IA`

## Contraintes

Voir `docs/casino/README.md`. Constantes ajoutées (défaut) : `DES_GAIN = 2`, `DES_NOMBRE = 5`, `DES_FACES = 6`, `DES_SEUIL_MENTEUR = 0.35`, `DES_TAUX_BLUFF = 0.2`.

Décisions propres à ce plan (la spec ne les précise pas) :
- **Une partie = une mise.** La mise est débitée au début de la partie. Les manches s'enchaînent sans nouvelle mise. À la fin de la partie : `crediter(gain, 'des-menteurs', { mise, gain, decisions: { manches, gagnant } })`, avec un gain de 0 en cas de défaite.
- **Surenchères minimales** : pour chaque valeur v', la plus petite quantité valide (q si v' > v, sinon q + 1), quand elle ne dépasse pas le total des dés en jeu. On a donc au plus 6 candidates.
- **Départage de l'IA** : la plus forte probabilité, puis la plus petite quantité, puis la plus haute valeur. Pour l'ouverture : la valeur la plus présente, et la plus haute en cas d'égalité.
- **Ordre des tirages** (pour que `hasardSequence` reste lisible dans les tests) : `nouvellePartie` tire le premier joueur (`entier(2)`), puis les dés du joueur, puis ceux de l'IA ; `mancheSuivante` tire les dés du joueur, puis ceux de l'IA ; l'IA tire `reel()` pour le bluff, puis `entier` parmi les valeurs absentes seulement si elle bluffe.
- L'ouverture de l'IA ne bluffe pas et ne consomme pas de hasard.

## Points de vigilance (couverts par les tests ci-dessous)

1. Les 1 ne sont pas des jokers : (2, 3) avec les dés [1, 1, 3] est fausse.
2. Annonce invalide (pas une surenchère, quantité supérieure au total, valeur hors de 1 à 6) : l'état est inchangé, et le bouton « Annoncer » est désactivé dans l'interface.
3. Une annonce (total, 6) ne laisse aucune surenchère possible : l'IA crie « Menteur ! ».
4. Un double clic sur « Annoncer » ou « Menteur ! » : une seule action du joueur, une seule réponse de l'IA, un seul crédit à la fin.
5. Pendant une manche, les dés de l'IA n'apparaissent pas dans l'arbre d'accessibilité : 5 dés « Dé caché », jamais leurs valeurs.

---

### Tâche 1 : binomiale et règles

**Fichiers :**
- Créer `frontend/src/casino/commun/probabilites.ts` (+ `.test.ts`)
- Créer `frontend/src/casino/jeux/des-menteurs/des.regles.ts` (+ `.test.ts`)
- Modifier `frontend/src/casino/economie.config.ts`

**Interfaces :**
- Consomme : `Hasard`.
- Produit (utilisé par la tâche 2 et le plan 13) :

```ts
// probabilites.ts
export function binomialeAuMoins(n: number, p: number, k: number): number;   // P(Bin(n, p) ≥ k) ; 1 si k ≤ 0, 0 si k > n
// des.regles.ts
export type Acteur = 'joueur' | 'ia';
export interface Annonce { quantite: number; valeur: number }
export interface ResultatManche { accusateur: Acteur; annonce: Annonce; compte: number; perdant: Acteur;
  desJoueur: number[]; desIa: number[] }   // les dés révélés, avant la perte d'un dé
export interface EtatDes {
  mise: number; desJoueur: number[]; desIa: number[]; tour: Acteur;
  annonce: Annonce | null; auteurAnnonce: Acteur | null;
  statut: 'en-cours' | 'revelation' | 'terminee'; dernierResultat: ResultatManche | null;
  manches: number; gagnant: Acteur | null;
}
export interface DecisionsDes { manches: number; gagnant: Acteur }
export function lancer(nombre: number, hasard: Hasard): number[];              // entier(DES_FACES) + 1
export function compter(des: readonly number[], valeur: number): number;
export function totalDes(etat: EtatDes): number;
export function estSurenchereValide(precedente: Annonce | null, nouvelle: Annonce, total: number): boolean;
export function surencheresMinimales(precedente: Annonce | null, total: number): Annonce[];   // [] si aucune
export function probaAnnonceVraie(annonce: Annonce, mesDes: readonly number[], nbDesAdverses: number): number;
// binomialeAuMoins(nbDesAdverses, 1 / DES_FACES, quantite − compter(mesDes, valeur))
export function nouvellePartie(mise: number, hasard: Hasard): EtatDes;
export function annoncer(etat: EtatDes, acteur: Acteur, annonce: Annonce): EtatDes;   // passe le tour à l'autre
export function accuser(etat: EtatDes, acteur: Acteur): EtatDes;
// révèle, retire un dé au perdant ; statut 'revelation', ou 'terminee' si le perdant n'a plus de dés
export function mancheSuivante(etat: EtatDes, hasard: Hasard): EtatDes;         // relance ; le perdant commence
export function gainDes(etat: EtatDes): number;                                 // gagnant joueur → mise × DES_GAIN, sinon 0
```

Toute action hors de son statut, hors de son tour, ou invalide renvoie l'état inchangé. On ne peut pas accuser sans annonce.

- [ ] **Étape 1 : écrire les tests**

```ts
// probabilites.test.ts
it('P(Bin(5, 1/6) ≥ 1) = 1 − (5/6)^5', () => expect(binomialeAuMoins(5, 1 / 6, 1)).toBeCloseTo(0.5981, 4));
it('P(Bin(5, 1/6) ≥ 2) = 1526 / 7776', () => expect(binomialeAuMoins(5, 1 / 6, 2)).toBeCloseTo(0.1962, 4));
it.each([[0, 1], [-2, 1], [6, 0]])('bornes : k = %i → %f', (k, p) => expect(binomialeAuMoins(5, 1 / 6, k)).toBe(p));
// des.regles.test.ts
it('valide les surenchères', () => {
  expect(estSurenchereValide({ quantite: 3, valeur: 4 }, { quantite: 4, valeur: 2 }, 10)).toBe(true);
  expect(estSurenchereValide({ quantite: 3, valeur: 4 }, { quantite: 3, valeur: 5 }, 10)).toBe(true);
  expect(estSurenchereValide({ quantite: 3, valeur: 4 }, { quantite: 3, valeur: 3 }, 10)).toBe(false);
  expect(estSurenchereValide(null, { quantite: 11, valeur: 2 }, 10)).toBe(false);
  expect(estSurenchereValide(null, { quantite: 1, valeur: 7 }, 10)).toBe(false);
});
it('donne les surenchères minimales', () =>
  expect(surencheresMinimales({ quantite: 3, valeur: 4 }, 10)).toEqual([
    { quantite: 4, valeur: 1 }, { quantite: 4, valeur: 2 }, { quantite: 4, valeur: 3 },
    { quantite: 4, valeur: 4 }, { quantite: 3, valeur: 5 }, { quantite: 3, valeur: 6 }]));
it('aucune surenchère après (total, 6)', () => expect(surencheresMinimales({ quantite: 10, valeur: 6 }, 10)).toEqual([]));
it('les 1 ne sont pas des jokers', () => {
  // desJoueur [1, 1, 3], desIa [2], annonce (2, 3) du joueur, l'IA accuse → compte 1, perdant joueur
});
it('l\'accusateur perd un dé quand l\'annonce était vraie');
it('termine la partie quand le perdant n\'a plus de dés', () => { /* IA à 1 dé, perd → terminee, gagnant joueur, gainDes = mise × 2 */ });
it('le perdant commence la manche suivante, avec un dé de moins');
it('refuse d\'accuser sans annonce, et d\'agir hors de son tour');
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent** : `docker compose exec frontend npx vitest run src/casino/commun/probabilites src/casino/jeux/des-menteurs`
- [ ] **Étape 3 : implémenter** (`binomialeAuMoins` additionne C(n, i)·pⁱ·(1 − p)ⁿ⁻ⁱ pour i de k à n ; avec n ≤ 10, aucun souci de précision)
- [ ] **Étape 4 : lancer les tests et vérifier qu'ils passent**
- [ ] **Étape 5 : commit** `feat(casino): loi binomiale et règles des Dés menteurs`

---

### Tâche 2 : IA des Dés menteurs

**Fichiers :**
- Créer `frontend/src/casino/jeux/des-menteurs/des.ia.ts` (+ `.test.ts`)

**Interfaces :**
- Consomme : la tâche 1, `Hasard`.
- Produit :

```ts
export type ActionIa = { type: 'annoncer'; annonce: Annonce } | { type: 'menteur' };
export function ouvertureIa(mesDes: readonly number[], nbDesAdverses: number): Annonce;
// valeur la plus présente (la plus haute en cas d'égalité), quantité = son compte + floor(nbDesAdverses / DES_FACES)
export function decisionIa(etat: EtatDes, hasard: Hasard): ActionIa;
// sans annonce : ouverture ; P(annonce) < DES_SEUIL_MENTEUR ou aucune surenchère : menteur ;
// sinon reel() < DES_TAUX_BLUFF et des valeurs absentes de ses dés → surenchère minimale sur une valeur absente
// (entier(nb absentes), triées par ordre croissant) ; sinon la meilleure surenchère minimale (départage : voir Contraintes)
```

- [ ] **Étape 1 : écrire les tests** (dés de l'IA [5, 5, 5, 2, 3], joueur à 5 dés)

```ts
it('ouvre sur sa valeur la plus présente', () => expect(ouvertureIa([5, 5, 5, 2, 3], 5)).toEqual({ quantite: 3, valeur: 5 }));
it('ouvre sur la plus haute valeur en cas d\'égalité', () => expect(ouvertureIa([2, 2, 6, 6, 1], 6)).toEqual({ quantite: 3, valeur: 6 }));
it('crie « Menteur ! » sous 35 %', () => {
  // annonce (2, 4) : l'IA n'a pas de 4 → P(Bin(5, 1/6) ≥ 2) ≈ 0.196 → { type: 'menteur' }, sans consommer de hasard
});
it('surenchérit avec la surenchère minimale la plus probable', () => {
  // annonce (2, 3), hasardSequence([0.5]) → { annoncer, (2, 5) } (elle a trois 5 : probabilité 1)
});
it('bluffe sur une valeur absente', () => {
  // annonce (2, 3), hasardSequence([0.1, 0]) → valeurs absentes [1, 4, 6] → (3, 1)
});
it('crie « Menteur ! » quand aucune surenchère n\'est possible', () => { /* annonce (10, 6) avec une probabilité de 1 */ });
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent**
- [ ] **Étape 3 : implémenter**
- [ ] **Étape 4 : lancer les tests et vérifier qu'ils passent**
- [ ] **Étape 5 : commit** `feat(casino): IA des Dés menteurs (binomiale et bluff)`

---

### Tâche 3 : composant, dés et ouverture du musée

**Fichiers :**
- Créer `frontend/src/components/casino/De.tsx` (+ `.test.tsx`)
- Créer `frontend/src/casino/jeux/des-menteurs/DesMenteurs.tsx` (+ `.test.tsx`)
- Modifier `frontend/src/casino/jeux/index.ts` : `'des-menteurs': DesMenteurs`
- Modifier `frontend/src/casino/musees.ts` : `des-menteurs`, `disponible: true`

**Interfaces :**
- Consomme : `useCasino`, `useEtatJeu`, `hasardCrypto`, `BoutonRegles`, `SelecteurMise`, les tâches 1 et 2.
- Produit :
  - `export default function De(props: { valeur?: number; cache?: boolean }): JSX.Element` : `role="img"`, `aria-label` « Dé : 5 » ou « Dé caché », points dessinés en CSS ou en SVG ;
  - `export default function DesMenteurs()`.

Déroulé :
1. Mise, puis « Jouer » : `debiter(mise)`, `nouvellePartie(mise, hasardCrypto)` ; si l'IA commence, elle ouvre dans le même gestionnaire.
2. Tour du joueur : ses dés visibles, les dés de l'IA cachés, l'annonce en cours (« L'IA annonce : au moins 3 dés montrent 5 »), deux `<select>` étiquetés (« Quantité » de 1 au total, « Valeur » de 1 à 6), « Annoncer » (désactivé si la surenchère est invalide) et « Menteur ! » (désactivé sans annonce).
3. Après l'action du joueur, dans le même gestionnaire, `decisionIa` puis `annoncer` ou `accuser` pour l'IA.
4. Révélation : tous les dés, le compte (« 2 dés montrent 3 : l'annonce était fausse »), qui perd un dé, puis « Manche suivante » (`mancheSuivante`, et l'IA ouvre si c'est à elle).
5. Fin : gagnant, gain, `crediter(gainDes(etat), 'des-menteurs', …)`, puis « Nouvelle partie ». Le nombre de dés restants de chacun reste visible pendant toute la partie.

Bouton des règles : en haut du panneau, `<div className="flex justify-end"><BoutonRegles slug="des-menteurs" /></div>`, comme dans `Blackjack.tsx` et `Fusee.tsx`. Il reste hors de la zone d'actions, pour que le focus de phase n'y aille pas. Les textes existent déjà dans `REGLES_JEUX['des-menteurs']` (`casino/regles-jeux.ts`) : les relire et les corriger si l'implémentation diffère.

- [ ] **Étape 1 : écrire les tests** (mock de `nouvellePartie` et de `decisionIa` pour fixer les dés et les réponses)

```ts
it('De annonce sa valeur, ou « Dé caché »');
it('une partie complète : le joueur accuse à raison jusqu\'à la victoire et reçoit 2 × la mise');
it('l\'IA répond dans le même clic que l\'annonce du joueur');
it('désactive « Annoncer » pour une annonce qui n\'est pas une surenchère');
it('n\'expose pas les dés de l\'IA pendant la manche', () => { /* 5 « Dé caché », aucun « Dé : » pour l'IA */ });
it('un double clic sur « Menteur ! » ne joue qu\'une fois');
it('propose les règles du jeu', () => {
  // la modale est dans le DOM même fermée : son texte prouve que le bouton ouvre les règles de ce jeu
  expect(screen.getByRole('button', { name: 'Règles' })).toBeTruthy();
  expect(screen.getByText(REGLES_JEUX['des-menteurs'].but)).toBeTruthy();
});
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent**
- [ ] **Étape 3 : implémenter**
- [ ] **Étape 4 : vérifications complètes** : `typecheck`, `test:ci` et `build`, tout est vert.
- [ ] **Étape 5 : commit** `feat(casino): les Dés menteurs jouables dans le musée 5`

---

## Recette manuelle

- [ ] Console : `s.museesDebloques.push('des-menteurs')` (ou solde à 300 et payer les 250), puis entrer dans le musée par l'Amérique du Sud.
- [ ] Mise de 10, « Jouer » : 5 dés visibles pour soi, 5 dés cachés pour l'IA ; si l'IA commence, son annonce s'affiche aussitôt.
- [ ] Choisir une annonce plus faible que la précédente : « Annoncer » est désactivé.
- [ ] « Menteur ! » : tous les dés sont révélés, le compte est juste (les 1 ne comptent pas comme jokers) et le perdant a un dé de moins.
- [ ] « Manche suivante » : c'est le perdant qui commence.
- [ ] Mener une partie jusqu'au bout : le solde augmente de 20 en cas de victoire (mise de 10), et ne bouge pas en cas de défaite.
- [ ] Une partie complète au clavier.
