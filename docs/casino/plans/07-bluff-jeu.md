# Plan 07 : le Bluff jouable (poker de Kuhn)

> **Pour les agents :** sous-skill requis : superpowers:subagent-driven-development (recommandé) ou superpowers:executing-plans. Les étapes utilisent des cases à cocher (`- [ ]`).

**Objectif :** dans le musée `bluff`, le joueur affronte une IA au poker de Kuhn (valet, dame, roi), qui joue l'équilibre de Nash. Sa carte est révélée à la fin de chaque manche.

**Architecture :** `bluff.regles.ts` gère la distribution, les 5 séquences et le pot. `bluff.ia.ts` décide pour l'IA à partir d'une `StrategieIa` (les probabilités de bluff), que le plan 08 rendra adaptative. `Bluff.tsx` gère l'ante, les mises du joueur et le crédit de fin de manche.

**Stack :** TypeScript pur, React 19, Tailwind v4.

**Spec :** `cgi-casino.md` §10.3 (règles et stratégie de Nash ; l'adaptation et le coach sont dans le plan 08).

**Branche :** `feat/casino-bluff` · **Titre de la PR :** `feat(casino): le Bluff, poker de Kuhn contre l'IA`

## Contraintes

Voir `docs/casino/README.md`. Constantes ajoutées (défaut) : `BLUFF_UNITE = 5`, `BLUFF_ALPHA = 1 / 6` (doit rester dans [0, 1/3]).

Décisions propres à ce plan :
- **Argent** : seul le joueur paie de vrais tokens. Au début de la manche, `debiter(BLUFF_UNITE)` (l'ante) ; chaque `miser` ou `suivre` du joueur, `debiter(BLUFF_UNITE)`. La part de l'IA est virtuelle. En fin de manche, le joueur reçoit `pot × BLUFF_UNITE` s'il gagne, sinon `0`. Dans l'historique, `mise` = ce que le joueur a versé et `gain` = ce qu'il a reçu.
- **« Nouvelle manche » exige `solde ≥ 2 × BLUFF_UNITE`** : le joueur peut toujours suivre une mise, sans jamais être bloqué en pleine manche.
- **Premier à parler** : le joueur commence la première manche de la visite, puis les rôles alternent. C'est un état du composant, pas la longueur de l'historique, qui plafonne à 50.

## Points de vigilance (couverts par les tests ci-dessous)

1. L'IA ne joue jamais à la place du joueur : `jouer` refuse une action de l'acteur dont ce n'est pas le tour, ou une action impossible dans la séquence (`suivre` sans mise en face, par exemple).
2. La carte de l'IA est révélée en fin de manche, **y compris quand le joueur se couche**.
3. Un double clic sur « Suivre » : un seul débit, une seule fin de manche, un seul crédit.
4. Solde de 9 avec `BLUFF_UNITE = 5` : « Nouvelle manche » est désactivé, avec le message « Il faut 10 tokens pour jouer une manche ».
5. Quand l'IA parle en premier, elle agit dès la distribution, dans le même gestionnaire : le joueur ne voit jamais un tour de l'IA « en attente ».

---

### Tâche 1 : règles du Bluff

**Fichiers :**
- Créer `frontend/src/casino/jeux/bluff/bluff.regles.ts` (+ `.test.ts`)
- Modifier `frontend/src/casino/economie.config.ts`

**Interfaces :**
- Consomme : `Carte`, `CodeCarte`, `Hasard`, `carteDepuisCode`, `rang`, `COULEURS`, `melanger`.
- Produit (utilisé par la tâche 2 et le plan 08) :

```ts
export type Acteur = 'joueur' | 'ia';
export type ActionBluff = 'passer' | 'miser' | 'suivre' | 'se-coucher';
export interface ActionJouee { acteur: Acteur; action: ActionBluff }
export interface EtatBluff {
  carteJoueur: Carte; carteIa: Carte; premier: Acteur; actions: ActionJouee[];
  pot: number;                         // en unités, 2 au départ (les deux antes)
  statut: 'en-cours' | 'terminee'; gagnant: Acteur | null; abattage: boolean;
}
export interface DecisionsBluff { premier: Acteur; actions: ActionJouee[]; carteJoueur: CodeCarte; carteIa: CodeCarte }
export function distribuerDepuis(carteJoueur: Carte, carteIa: Carte, premier: Acteur): EtatBluff;
export function distribuer(premier: Acteur, hasard: Hasard): EtatBluff;
// mélange ['valet', 'dame', 'roi'], une couleur au hasard pour chacune des deux premières valeurs
export function aQuiDeParler(etat: EtatBluff): Acteur | null;          // null si terminée
export function actionsPossibles(etat: EtatBluff): ActionBluff[];      // ['passer', 'miser'] ou ['se-coucher', 'suivre']
export function jouer(etat: EtatBluff, acteur: Acteur, action: ActionBluff): EtatBluff;  // invalide → état inchangé
export function versementsJoueur(etat: EtatBluff): number;             // unités versées par le joueur (ante comprise)
```

Les 5 séquences, à coder comme une table de transitions plutôt qu'avec des `if` imbriqués : `passer passer` → abattage, pot de 2 ; `passer miser se-coucher` → celui qui a misé gagne, pot de 3 ; `passer miser suivre` → abattage, pot de 4 ; `miser se-coucher` → celui qui a misé gagne, pot de 3 ; `miser suivre` → abattage, pot de 4. Chaque `miser` ou `suivre` ajoute 1 au pot.

- [ ] **Étape 1 : écrire les tests** (`c('roi-pique')` = `carteDepuisCode`)

```ts
it.each([
  [['passer', 'passer'], 'ia', true, 2],            // joueur premier, dame contre roi de l'IA
  [['passer', 'miser', 'se-coucher'], 'ia', false, 3],
  [['passer', 'miser', 'suivre'], 'ia', true, 4],
  [['miser', 'se-coucher'], 'joueur', false, 3],
  [['miser', 'suivre'], 'ia', true, 4],
])('séquence %j → gagnant %s, abattage %s, pot %i', (actions, gagnant, abattage, pot) => {
  // distribuerDepuis(c('dame-coeur'), c('roi-pique'), 'joueur'), puis les actions jouées en alternant joueur et ia
});
it('refuse l\'action de l\'acteur dont ce n\'est pas le tour');
it('refuse « suivre » quand personne n\'a misé');
it('ne change plus une manche terminée');
it('compte les versements du joueur : 1 + ses mises et suivis', () => { /* miser, suivre → 2 */ });
it('distribuer donne deux valeurs différentes parmi valet, dame, roi', () => {
  // 200 distributions avec hasardCrypto : valeurs distinctes et dans { valet, dame, roi }
});
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent** : `docker compose exec frontend npx vitest run src/casino/jeux/bluff`
- [ ] **Étape 3 : implémenter**
- [ ] **Étape 4 : lancer les tests et vérifier qu'ils passent**
- [ ] **Étape 5 : commit** `feat(casino): règles du Bluff (séquences de Kuhn et pot)`

---

### Tâche 2 : IA à l'équilibre de Nash

**Fichiers :**
- Créer `frontend/src/casino/jeux/bluff/bluff.ia.ts` (+ `.test.ts`)

**Interfaces :**
- Consomme : `EtatBluff`, `actionsPossibles`, `Hasard`.
- Produit (le plan 08 fournit d'autres stratégies) :

```ts
export interface StrategieIa { bluffPremier: number; bluffSecond: number }   // probabilités de miser avec le valet
export const STRATEGIE_NASH: StrategieIa;   // { bluffPremier: BLUFF_ALPHA, bluffSecond: 1 / 3 }
export function decisionIa(etat: EtatBluff, strategie: StrategieIa, hasard: Hasard): ActionBluff;
```

Table (§10.3), « avec probabilité p » = `hasard.reel() < p`, un seul tirage par décision et seulement quand la table en demande un :

| Carte de l'IA | Premier, ouverture | Premier, après passer puis mise | Second, face à une mise | Second, après un passe |
|---|---|---|---|---|
| valet | miser si `< bluffPremier` | se coucher | se coucher | miser si `< bluffSecond` |
| dame | passer | suivre si `< BLUFF_ALPHA + 1/3` | suivre si `< 1/3` | passer |
| roi | miser si `< 3 × BLUFF_ALPHA` | suivre | suivre | miser |

- [ ] **Étape 1 : écrire les tests**

```ts
it.each([
  // [carte de l'IA, actions déjà jouées, premier, tirage, action attendue]
  ['valet', [], 'ia', 0.1, 'miser'], ['valet', [], 'ia', 0.5, 'passer'],
  ['roi', [], 'ia', 0.4, 'miser'], ['roi', [], 'ia', 0.6, 'passer'],
  ['dame', ['passer', 'miser'], 'ia', 0.4, 'suivre'], ['dame', ['passer', 'miser'], 'ia', 0.6, 'se-coucher'],
  ['dame', ['miser'], 'joueur', 0.3, 'suivre'], ['valet', ['miser'], 'joueur', 0, 'se-coucher'],
  ['valet', ['passer'], 'joueur', 0.3, 'miser'], ['roi', ['passer'], 'joueur', 0.99, 'miser'],
])('%s, après %j (premier : %s), tirage %f → %s', …);   // hasardSequence([tirage]), STRATEGIE_NASH
it('respecte la stratégie passée en paramètre', () =>
  expect(decisionIa(valetOuverture, { bluffPremier: 0, bluffSecond: 0 }, hasardSequence([0]))).toBe('passer'));
it('renvoie toujours une action de actionsPossibles');   // toutes les cartes et séquences, hasardCrypto
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent**
- [ ] **Étape 3 : implémenter** (la table est un objet de données indexé par valeur et par situation)
- [ ] **Étape 4 : lancer les tests et vérifier qu'ils passent**
- [ ] **Étape 5 : commit** `feat(casino): IA du Bluff à l'équilibre de Kuhn`

---

### Tâche 3 : composant Bluff et ouverture du musée

**Fichiers :**
- Créer `frontend/src/casino/jeux/bluff/Bluff.tsx` (+ `.test.tsx`)
- Modifier `frontend/src/casino/jeux/index.ts` : `bluff: Bluff`
- Modifier `frontend/src/casino/musees.ts` : `bluff`, `disponible: true`

**Interfaces :**
- Consomme : `useCasino`, `useEtatJeu`, `hasardCrypto`, `BoutonRegles`, le composant `Carte`, les tâches 1 et 2.
- Produit : `export default function Bluff()`. Le plan 08 remplacera `STRATEGIE_NASH` par la stratégie adaptée : la stratégie utilisée est donc lue à un seul endroit du composant (une constante locale `strategie`).

Déroulé :
1. « Nouvelle manche » : `debiter(BLUFF_UNITE)`, puis `distribuer(premier, hasardCrypto)`. Si l'IA parle d'abord : `jouer(etat, 'ia', decisionIa(…))` dans le même gestionnaire.
2. Le joueur clique une action de `actionsPossibles` : un `debiter(BLUFF_UNITE)` pour `miser` ou `suivre` (désactivé si le débit échoue), puis `jouer(etat, 'joueur', action)`, puis, si la manche continue, la réponse de l'IA dans le même gestionnaire.
3. Manche terminée : révéler la carte de l'IA, annoncer le gagnant et le pot dans `aria-live`, puis `crediter(gagnant === 'joueur' ? pot × BLUFF_UNITE : 0, 'bluff', { mise: versementsJoueur × BLUFF_UNITE, gain, decisions })`. Alterner `premier`.
4. Afficher l'historique des actions de la manche en texte (« Tu passes. L'IA mise. »), pour que la séquence se comprenne sans regarder les boutons.

Bouton des règles : en haut du panneau, `<div className="flex justify-end"><BoutonRegles slug="bluff" /></div>`, comme dans `Blackjack.tsx` et `Fusee.tsx`. Il reste hors de la zone d'actions, pour que le focus de phase n'y aille pas. Les textes existent déjà dans `REGLES_JEUX.bluff` (`casino/regles-jeux.ts`) : les relire et les corriger si l'implémentation diffère.

- [ ] **Étape 1 : écrire les tests** (mock de `distribuer` pour fixer les cartes, et de `hasardCrypto` via `hasardSequence` pour fixer l'IA)

```ts
it('débite l\'ante et crédite le pot quand le joueur gagne à l\'abattage', () => {
  // roi contre valet, joueur premier, hasardSequence([0.9]) : passer, l'IA passe (0.9 ≥ 1/3) → solde 100 − 5 + 10 = 105
});
it('révèle la carte de l\'IA quand le joueur se couche');
it('fait parler l\'IA d\'abord à la manche suivante');
it('un double clic sur Suivre ne débite et ne crédite qu\'une fois');
it('désactive « Nouvelle manche » sous 2 × BLUFF_UNITE tokens');
it('enregistre la manche avec ses décisions dans l\'historique du bluff');
it('propose les règles du jeu', () => {
  // la modale est dans le DOM même fermée : son texte prouve que le bouton ouvre les règles de ce jeu
  expect(screen.getByRole('button', { name: 'Règles' })).toBeTruthy();
  expect(screen.getByText(REGLES_JEUX.bluff.but)).toBeTruthy();
});
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent**
- [ ] **Étape 3 : implémenter**
- [ ] **Étape 4 : vérifications complètes** : `typecheck`, `test:ci` et `build`, tout est vert.
- [ ] **Étape 5 : commit** `feat(casino): le Bluff jouable dans le musée 4`

---

## Recette manuelle

- [ ] Console : passer le solde à 200. Afrique : « Entrer (150 tokens) », le solde passe à 50.
- [ ] « Nouvelle manche » : solde −5, ma carte est visible, celle de l'IA est cachée.
- [ ] Jouer les 5 séquences (passer/passer, passer/miser/se coucher, passer/miser/suivre, miser/se coucher, miser/suivre) : le pot et le solde sont cohérents à chaque fois.
- [ ] Me coucher : la carte de l'IA est quand même révélée.
- [ ] La manche suivante, l'IA parle en premier, et son action est affichée tout de suite.
- [ ] Solde à 9 (console) : « Nouvelle manche » est désactivé, avec le message.
- [ ] Une manche complète au clavier.
