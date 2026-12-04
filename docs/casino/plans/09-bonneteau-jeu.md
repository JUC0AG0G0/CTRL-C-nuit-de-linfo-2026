# Plan 09 : le Bonneteau jouable (problème de Monty Hall)

> **Pour les agents :** sous-skill requis : superpowers:subagent-driven-development (recommandé) ou superpowers:executing-plans. Les étapes utilisent des cases à cocher (`- [ ]`).

**Objectif :** dans le musée `bonneteau`, le joueur mise, voit la carte, la lumière s'éteint, il choisit un gobelet, le jeu en soulève un vide, puis il garde ou change. Le Blackjack passe à 100 tokens.

**Architecture :** `bonneteau.regles.ts` contient le placement, le choix, la révélation (règle stricte de Monty Hall) et la résolution, sous forme de fonctions pures. `Bonneteau.tsx` enchaîne les phases (mise, carte montrée, noir, choix, décision, résultat), avec un seul minuteur pour le noir.

**Stack :** React 19, Tailwind v4 (animations CSS avec `motion-reduce:`), Vitest.

**Spec :** `cgi-casino.md` §10.4, points 1 à 6 (le coach et la simulation sont dans le plan 10), et §7 (le Blackjack passe à 100).

**Branche :** `feat/casino-bonneteau` · **Titre de la PR :** `feat(casino): le Bonneteau jouable, Blackjack à 100 tokens`

## Contraintes

Voir `docs/casino/README.md`. Constantes ajoutées (défaut) : `BONNETEAU_GAIN = 2`, `BONNETEAU_AUTORISER_DOUBLE = true`, `BONNETEAU_DUREE_NOIR_MS = 1500`.

**Exception à la règle « un plan ne modifie pas le bloc d'un autre jeu »** : la §7 impose de passer `PRIX_ENTREE_MUSEE.blackjack` de 0 à 100 dès que le Bonneteau est jouable. Avant de le faire, chercher les tests qui supposent un Blackjack gratuit (`grep -rn "blackjack" frontend/src --include=*.test.*`) et les adapter **dans ce plan**, sans affaiblir leurs assertions.

Décisions propres à ce plan :
- La carte est montrée, puis c'est le joueur qui clique sur « Éteindre la lumière » : pas de limite de temps pour la regarder. Seul le noir dure `BONNETEAU_DUREE_NOIR_MS`.
- La position est tirée dans le gestionnaire de « Jouer », avant le noir. Le mélange animé pendant le noir est décoratif.

## Points de vigilance (couverts par les tests ci-dessous)

1. Le gobelet soulevé n'est **jamais** celui du joueur ni celui de la carte, pour les 9 combinaisons (position, choix).
2. Pendant le choix et la décision, rien dans l'arbre d'accessibilité ne trahit la position : les 3 gobelets ont le même nom (« Gobelet 1 », « Gobelet 2 », « Gobelet 3 ») et la carte n'apparaît pas dans le DOM.
3. Les gobelets sont désactivés pendant le noir, et cliquer deux fois sur un gobelet ne soulève qu'un gobelet.
4. Quitter la page pendant le noir : le minuteur est annulé au démontage (`clearTimeout`), sans erreur.
5. Doubler avec un solde insuffisant, ou une seconde fois : le bouton est désactivé.

---

### Tâche 1 : règles du Bonneteau

**Fichiers :**
- Créer `frontend/src/casino/jeux/bonneteau/bonneteau.regles.ts` (+ `.test.ts`)
- Modifier `frontend/src/casino/economie.config.ts`

**Interfaces :**
- Consomme : `Carte`, `Hasard`, `paquetComplet`.
- Produit (utilisé par le plan 10) :

```ts
export type Gobelet = 0 | 1 | 2;
export type ChoixFinal = 'garder' | 'changer';
export interface EtatBonneteau {
  carte: Carte; position: Gobelet; mise: number; aDouble: boolean;
  choix: Gobelet | null; souleve: Gobelet | null; decision: ChoixFinal | null;
  statut: 'choix' | 'decision' | 'terminee'; gagne: boolean | null; gain: number;
}
export interface DecisionsBonneteau { decision: ChoixFinal; gagne: boolean; aDouble: boolean }
export function placer(mise: number, hasard: Hasard): EtatBonneteau;
// carte = paquetComplet()[hasard.entier(52)], puis position = hasard.entier(3)
export function choisir(etat: EtatBonneteau, gobelet: Gobelet, hasard: Hasard): EtatBonneteau;
// souleve : si choix ≠ position, l'unique gobelet restant (aucun tirage) ;
// sinon, un des deux autres (triés par ordre croissant) avec hasard.entier(2)
export function peutDoubler(etat: EtatBonneteau): boolean;   // BONNETEAU_AUTORISER_DOUBLE && statut 'decision' && !aDouble
export function doubler(etat: EtatBonneteau): EtatBonneteau;
export function decider(etat: EtatBonneteau, decision: ChoixFinal): EtatBonneteau;
// final = garder ? choix : 3 − choix − souleve ; gain = gagne ? mise × BONNETEAU_GAIN : 0
```

Toute action hors de son statut renvoie l'état inchangé.

- [ ] **Étape 1 : écrire les tests**

```ts
it('ne soulève jamais le gobelet choisi ni celui de la carte', () => {
  for (const position of [0, 1, 2]) for (const choix of [0, 1, 2]) for (const u of [0, 0.9]) {
    const e = choisir({ ...placer(10, hasardSequence([0, 0])), position }, choix, hasardSequence([u]));
    expect([choix, position]).not.toContain(e.souleve);
  }
});
it('changer gagne quand le premier choix était faux', () => {
  // position 2, choix 0 → souleve 1 ; changer → gobelet 2, gagne, gain 20
});
it('garder gagne quand le premier choix était bon');
it('doubler double la mise une seule fois, et seulement à la décision');
it('changer gagne environ 2 fois sur 3', () => {
  // 3 000 parties avec hasardCrypto, choix au hasard : taux de victoire en changeant dans [0.63, 0.70]
});
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent** : `docker compose exec frontend npx vitest run src/casino/jeux/bonneteau`
- [ ] **Étape 3 : implémenter**
- [ ] **Étape 4 : lancer les tests et vérifier qu'ils passent**
- [ ] **Étape 5 : commit** `feat(casino): règles du Bonneteau (révélation stricte de Monty Hall)`

---

### Tâche 2 : composant Bonneteau, ouverture du musée et Blackjack à 100

**Fichiers :**
- Créer `frontend/src/casino/jeux/bonneteau/Bonneteau.tsx` (+ `.test.tsx`)
- Modifier `frontend/src/casino/jeux/index.ts` : `bonneteau: Bonneteau`
- Modifier `frontend/src/casino/musees.ts` : `bonneteau`, `disponible: true`
- Modifier `frontend/src/casino/economie.config.ts` : `PRIX_ENTREE_MUSEE.blackjack = 100`
- Test : `frontend/src/casino/musees.test.ts` (ajout)

**Interfaces :**
- Consomme : `useCasino`, `useEtatJeu`, `hasardCrypto`, `BoutonRegles`, `SelecteurMise`, le composant `Carte`, la tâche 1.
- Produit : `export default function Bonneteau()`.

Phases du composant : `mise` → « Jouer » (`debiter`, `placer`) → `montre` (la carte est visible) → « Éteindre la lumière » → `noir` (scène sombre, gobelets désactivés, minuteur de `BONNETEAU_DUREE_NOIR_MS`) → `choix` (3 boutons « Gobelet N ») → `decision` (le gobelet soulevé est vide ; boutons « Garder », « Changer » et « Doubler la mise ») → `terminee` (tous les gobelets sont révélés, puis `crediter(gain, 'bonneteau', { mise, gain, decisions: { decision, gagne, aDouble } })`).

Bouton des règles : en haut du panneau, `<div className="flex justify-end"><BoutonRegles slug="bonneteau" /></div>`, comme dans `Blackjack.tsx` et `Fusee.tsx`. Il reste hors de la zone d'actions, pour que le focus de phase n'y aille pas. Les textes existent déjà dans `REGLES_JEUX.bonneteau` (`casino/regles-jeux.ts`) : les relire et les corriger si l'implémentation diffère.

- [ ] **Étape 1 : écrire les tests** (`vi.useFakeTimers()`, mock de `placer` pour fixer la position)

```ts
it('enchaîne mise, carte, noir, choix, décision, et crédite 2 × la mise en cas de victoire');
it('ne montre ni la carte ni la position pendant le choix', () => {
  // en phase choix : queryByRole('img', { name: /de pique|de cœur|de carreau|de trèfle/ }) === null ;
  // les 3 gobelets s'appellent « Gobelet 1 », « Gobelet 2 », « Gobelet 3 »
});
it('désactive les gobelets pendant le noir');
it('annule le minuteur du noir au démontage', () => { unmount(); vi.runAllTimers(); /* aucune erreur, aucun setState */ });
it('désactive « Doubler la mise » si le solde ne couvre pas une seconde mise');
it('propose les règles du jeu', () => {
  // la modale est dans le DOM même fermée : son texte prouve que le bouton ouvre les règles de ce jeu
  expect(screen.getByRole('button', { name: 'Règles' })).toBeTruthy();
  expect(screen.getByText(REGLES_JEUX.bonneteau.but)).toBeTruthy();
});
// musees.test.ts (ajout)
it('au moins un musée disponible est gratuit', () =>
  expect(MUSEES.some(m => m.disponible && PRIX_ENTREE_MUSEE[m.slug] === 0)).toBe(true));
it('le Blackjack coûte 100 tokens une fois le Bonneteau jouable', () => expect(PRIX_ENTREE_MUSEE.blackjack).toBe(100));
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent**
- [ ] **Étape 3 : implémenter** (les gobelets sont des `<button>` ; le noir est un fond sombre avec un texte « Lumière éteinte… » pour les lecteurs d'écran ; le mélange décoratif porte `motion-reduce:animate-none`)
- [ ] **Étape 4 : vérifications complètes** : `typecheck`, `test:ci` et `build`, tout est vert.
- [ ] **Étape 5 : commit** `feat(casino): le Bonneteau jouable dans le musée 1, Blackjack à 100 tokens`

---

## Recette manuelle

- [ ] Europe : « Entrer (0 tokens) ». Asie (si le Blackjack n'est pas déjà débloqué) : « Entrer (100 tokens) ».
- [ ] Mise de 10, « Jouer » : la carte s'affiche ; « Éteindre la lumière » : écran sombre pendant 1,5 s, gobelets inactifs.
- [ ] Choisir un gobelet : un autre gobelet, vide, se soulève.
- [ ] « Changer » ou « Garder » : tous les gobelets sont révélés, et le solde est cohérent (+20 ou rien).
- [ ] « Doubler la mise » avant de décider : le solde baisse encore de 10, la victoire rapporte 40.
- [ ] Inspecter l'arbre d'accessibilité pendant le choix : rien ne trahit la position de la carte.
- [ ] Quitter la page pendant le noir : aucune erreur dans la console.
- [ ] Une partie complète au clavier.
