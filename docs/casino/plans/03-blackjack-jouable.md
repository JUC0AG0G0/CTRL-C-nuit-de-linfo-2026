# Plan 03 : Blackjack jouable (Le XXIe Siècle)

> **Pour les agents :** sous-skill requis : superpowers:subagent-driven-development (recommandé) ou superpowers:executing-plans. Les étapes utilisent des cases à cocher (`- [ ]`).

**Objectif :** on peut jouer au blackjack dans le musée `blackjack` : miser, tirer, rester, doubler, et voir le croupier jouer puis le solde évoluer.

**Architecture :** `blackjack.regles.ts` contient des fonctions pures qui distribuent à partir d'un paquet ordonné. Le seul appel au hasard est le mélange, dans `nouvelleMain`. `useBlackjack.ts` est le contrôleur : il gère la manche, les débits et le crédit unique de fin de manche. `Blackjack.tsx` est la vue 2D basique : elle affiche l'état du hook et appelle ses actions. La future table 3D (décision 8 du README) sera une autre vue du même hook. Ce jeu pilote fixe la structure que les jeux suivants reprennent.

**Stack :** React 19, Tailwind v4, Vitest.

**Spec :** `cgi-casino.md` §10.1 (règles), §2 (points 4 et 5), §3 ; `docs/casino/README.md`, décisions 5 et 6.

**Branche :** `feat/casino-blackjack` · **Titre de la PR :** `feat(casino): blackjack jouable dans le musée du XXIe Siècle`

## Contraintes

Voir `docs/casino/README.md`. Décisions propres à ce plan :
- La distribution suit l'ordre du paquet : `p[0]` au joueur, `p[1]` au croupier (visible), `p[2]` au joueur, `p[3]` au croupier (cachée).
- Blackjacks naturels vérifiés dès la distribution : les deux en ont un → `egalite` ; seul le joueur → `blackjack`, gain `Math.floor(mise * 2.5)` ; seul le croupier → `defaite`. La manche est alors terminée.
- Le tour du joueur se termine automatiquement à 21, ou au-delà (défaite immédiate, le croupier ne joue pas).
- Le gain représente le montant **crédité** : victoire `mise * 2`, égalité `mise`, défaite `0`. Si le joueur a doublé, `mise` désigne la mise doublée.

## Points de vigilance (couverts par les tests ci-dessous)

1. Un double clic sur « Rester » ne crédite qu'une fois (la manche est lue avec `useEtatJeu().lire()`).
2. « Doubler » est désactivé si le solde ne couvre pas une seconde mise, ou si le joueur a plus de 2 cartes.
3. Un as compté 11 qui ferait dépasser 21 repasse à 1 : `['as', 'as', '9']` vaut 21, et non 31.
4. Le croupier reste sur un 17 « soft » (as + 6).
5. Une mise impaire sur un blackjack naturel : `Math.floor`, jamais de demi-token.

---

### Tâche 1 : règles du blackjack

**Fichiers :**
- Créer `frontend/src/casino/jeux/blackjack/blackjack.regles.ts`
- Test : `frontend/src/casino/jeux/blackjack/blackjack.regles.test.ts`

**Interfaces :**
- Consomme : `Carte`, `Hasard`, `melanger`, `paquetComplet`, `carteDepuisCode` (plans 01 et 02).
- Produit (utilisé par le plan 04) :

```ts
export type ResultatBlackjack = 'victoire' | 'blackjack' | 'egalite' | 'defaite';
export type ActionBlackjack = 'tirer' | 'rester' | 'doubler';
export interface DecisionBlackjack { action: ActionBlackjack; main: CodeCarte[]; carteCroupier: CodeCarte }
export interface EtatBlackjack {
  paquet: Carte[]; joueur: Carte[]; croupier: Carte[]; mise: number; aDouble: boolean;
  statut: 'tour-joueur' | 'terminee'; resultat: ResultatBlackjack | null; gain: number;
  decisions: DecisionBlackjack[];
}
export function valeurMain(cartes: readonly Carte[]): { total: number; soft: boolean };
export function nouvelleMainDepuisPaquet(mise: number, paquet: readonly Carte[]): EtatBlackjack;
export function nouvelleMain(mise: number, hasard: Hasard): EtatBlackjack;  // = …DepuisPaquet(mise, melanger(paquetComplet(), hasard))
export function tirer(etat: EtatBlackjack): EtatBlackjack;
export function rester(etat: EtatBlackjack): EtatBlackjack;   // le croupier joue, puis la manche se résout
export function doubler(etat: EtatBlackjack): EtatBlackjack;  // mise × 2, une carte, puis rester ; lève une erreur si !peutDoubler
export function peutDoubler(etat: EtatBlackjack): boolean;    // tour-joueur && 2 cartes
```

Chaque action ajoute une `DecisionBlackjack` (la main **avant** l'action, la carte visible du croupier). Une action sur une manche `terminee` renvoie l'état inchangé.

- [ ] **Étape 1 : écrire les tests** (un utilitaire `paquet(...codes)` construit le paquet avec `carteDepuisCode`)

```ts
it.each([
  [['10-pique', '7-coeur'], 17, false], [['as-pique', '6-coeur'], 17, true],
  [['as-pique', 'as-coeur', '9-trefle'], 21, true], [['as-pique', '9-coeur', '5-trefle'], 15, false],
  [['roi-pique', 'dame-coeur'], 20, false],
])('valeurMain(%j) = %i (soft %s)', …);
it('distribue joueur, croupier, joueur, croupier caché', () => {
  const e = nouvelleMainDepuisPaquet(10, paquet('10-pique', '9-coeur', '6-trefle', '7-carreau', '5-pique'));
  expect(e.joueur.map(c => c.code)).toEqual(['10-pique', '6-trefle']);
  expect(e.croupier.map(c => c.code)).toEqual(['9-coeur', '7-carreau']);
  expect(e.paquet).toHaveLength(1);
});
it('paie un blackjack naturel 3 pour 2, arrondi vers le bas', () => {
  const e = nouvelleMainDepuisPaquet(5, paquet('as-pique', '9-coeur', 'roi-trefle', '7-carreau'));
  expect([e.statut, e.resultat, e.gain]).toEqual(['terminee', 'blackjack', 12]);
});
it('égalité si les deux ont un blackjack naturel');
it('défaite immédiate si seul le croupier a un blackjack naturel');
it('tirer au-delà de 21 termine la manche en défaite sans faire jouer le croupier');
it('le croupier tire sous 17 et reste sur un 17 soft', () => {
  // joueur 10+8, croupier 6+as (17 soft) : rester → le croupier ne tire pas, victoire du joueur (18 > 17), gain 20
});
it('doubler double la mise, donne exactement une carte, puis fait jouer le croupier');
it('refuse de doubler avec 3 cartes', () => expect(() => doubler(etatA3Cartes)).toThrow());
it('enregistre la main avant l\'action dans decisions');
it('une action sur une manche terminée ne change rien');
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent** : `docker compose exec frontend npx vitest run src/casino/jeux/blackjack`
- [ ] **Étape 3 : implémenter `blackjack.regles.ts`**
- [ ] **Étape 4 : lancer les tests et vérifier qu'ils passent**
- [ ] **Étape 5 : commit** `feat(casino): règles du blackjack (distribution, croupier, paiements)`

---

### Tâche 2 : contrôleur, vue 2D et ouverture du musée

**Fichiers :**
- Créer `frontend/src/casino/jeux/blackjack/useBlackjack.ts`
- Créer `frontend/src/casino/jeux/blackjack/Blackjack.tsx` (+ `Blackjack.test.tsx`, qui teste le hook à travers la vue)
- Modifier `frontend/src/casino/jeux/index.ts` : `blackjack: Blackjack`
- Modifier `frontend/src/casino/musees.ts` : `blackjack`, `disponible: true` (le prix reste 0 tant que le Bonneteau n'est pas jouable, §7)

**Interfaces :**
- Consomme : `useCasino`, `useEtatJeu`, `hasardCrypto`, `SelecteurMise`, `Carte` (composant), et les règles de la tâche 1.
- Produit :

```ts
// useBlackjack.ts : tout sauf l'affichage, réutilisé tel quel par la future table 3D
export function useBlackjack(): {
  etat: EtatBlackjack | null;   // null = phase « mise »
  peutDoubler: boolean;         // peutDoubler(etat) && solde >= etat.mise
  distribuer(mise: number): void;
  tirer(): void;
  rester(): void;
  doubler(): void;
  nouvelleMain(): void;         // retour à la phase « mise »
};
// Blackjack.tsx : vue 2D, enregistrée dans le registre
export default function Blackjack(): JSX.Element;
```

Déroulé dans le hook (la vue n'appelle que ses actions) :
1. Phase « mise » (vue : `SelecteurMise` et bouton « Distribuer »). `distribuer(mise)` : `if (!debiter(mise)) return;`, puis `nouvelleMain(mise, hasardCrypto)`.
2. Phase « tour » (vue : boutons « Tirer », « Rester » et « Doubler », ce dernier désactivé si `!peutDoubler`). L'action `doubler()` vérifie `peutDoubler` et appelle `debiter(etat.mise)` avant la règle `doubler`.
3. Chaque gestionnaire lit `lire()`, ne fait rien si le statut n'est pas `tour-joueur`, appelle la règle et écrit le résultat. Si le nouvel état est `terminee` : `crediter(gain, 'blackjack', { mise, gain, decisions })`. Une manche qui se termine dès la distribution (blackjack naturel) est créditée dans le gestionnaire « Distribuer ».
4. Manche terminée (vue) : la carte cachée est révélée, le résultat s'affiche dans `aria-live`, et un bouton « Nouvelle main » appelle `nouvelleMain()`.

- [ ] **Étape 1 : écrire les tests** (`rendreAvecCasino` et `vi.mock` de `hasardCrypto`, ou injection d'un paquet ; le plus simple est de mocker `nouvelleMain` pour renvoyer `nouvelleMainDepuisPaquet` avec un paquet choisi)

```ts
it('débite la mise à la distribution et crédite une victoire', () => { /* solde 100, mise 10, joueur 20 contre croupier 19 → 110 */ });
it('un double clic sur Rester ne crédite qu\'une fois', () => {
  act(() => { fireEvent.click(rester); fireEvent.click(rester); });
  expect(lireSauvegarde().solde).toBe(110);
});
it('désactive Doubler si le solde ne couvre pas la seconde mise');
it('cache la seconde carte du croupier pendant le tour du joueur, puis la révèle');
it('enregistre la manche dans l\'historique du blackjack');
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent**
- [ ] **Étape 3 : implémenter `useBlackjack.ts`, puis `Blackjack.tsx`, la ligne du registre et `disponible: true`**
- [ ] **Étape 4 : vérifications complètes** : `typecheck`, `test:ci` et `build`, tout est vert. Le test de cohérence de `musees.test.ts` passe.
- [ ] **Étape 5 : commit** `feat(casino): table de blackjack jouable dans le musée 3`

---

## Recette manuelle

- [ ] `/exploration` → Asie : « Entrer (0 tokens) » mène à `/musees/blackjack`.
- [ ] Mise de 10, « Distribuer » : le solde passe à 90, et une carte du croupier est cachée.
- [ ] Jouer une main jusqu'au bout : le résultat s'affiche et le solde est cohérent (+20, +10 ou 0 rendu).
- [ ] Double-cliquer très vite sur « Rester » : un seul crédit.
- [ ] Solde à 15 via la console, mise de 10 : « Doubler » est désactivé.
- [ ] Recharger en pleine main : la mise est perdue (attendu, §4), et le solde reste cohérent.
- [ ] Jouer toute une main au clavier seulement.
