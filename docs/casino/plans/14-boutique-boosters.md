# Plan 14 : la boutique et les boosters

> **Pour les agents :** sous-skill requis : superpowers:subagent-driven-development (recommandé) ou superpowers:executing-plans. Les étapes utilisent des cases à cocher (`- [ ]`).

**Objectif :** sur `/boutique`, le joueur achète un booster de 5 cartes pour 30 tokens, voit les cartes se retourner une à une, et ses doublons sont recyclés en tokens. Les taux de rareté sont affichés.

**Architecture :** `casino/boutique/boosters.ts` tire la rareté, puis la carte, et calcule les doublons et leur remboursement (fonctions pures). La page `Boutique.tsx` débite, tire, ajoute les cartes et crédite **dans le même gestionnaire**. L'animation ne fait qu'afficher un résultat déjà acquis.

**Stack :** TypeScript pur, React 19, Tailwind v4 (retournement CSS avec `motion-reduce:`).

**Spec :** `cgi-casino.md` §6.3 (sauf le coach de collection, qui est dans le plan 15), §5 (`PRIX_BOOSTER`, `TAILLE_BOOSTER`, `TAUX_RARETE`, `REMBOURSEMENT_DOUBLON`), §11 (route `/boutique`).

**Branche :** `feat/casino-boutique` · **Titre de la PR :** `feat(casino): boutique et ouverture de boosters`

## Contraintes

Voir `docs/casino/README.md`. Constante ajoutée (défaut) : `BOOSTER_DELAI_RETOURNEMENT_MS = 400`.

Décisions propres à ce plan :
- **Raretés** : 36 communes (2 à 10), 12 rares (valet, dame, roi), 4 légendaires (as), selon `rarete(valeur)` du plan 02.
- **Tirage de la rareté** : `u = reel()`, puis cumul des taux dans l'ordre commune, rare, légendaire. La dernière rareté sert de repli, car `0.8 + 0.17` vaut `0.9700000000000001` en JavaScript et la somme des taux n'est pas forcément exactement 1.
- **Doublon** : une carte déjà possédée avant l'achat, ou déjà sortie plus tôt dans le même booster. C'est la règle de `ajouterCartes` (plan 01), qui reste la source de vérité pour le crédit.
- Le crédit des doublons est immédiat (`crediter(montant)` sans jeu, donc sans historique) : quitter la page pendant l'animation ne fait rien perdre, et aucun crédit n'arrive après coup.

## Points de vigilance (couverts par les tests ci-dessous)

1. Solde inférieur à 30 : « Acheter » est désactivé, avec « Il te faut 30 tokens » visible.
2. Double clic sur « Acheter » avec 100 tokens : un seul booster acheté (la phase est lue avec `useEtatJeu`).
3. Le même as deux fois dans un booster, sans l'avoir avant : la première est nouvelle, la seconde est un doublon remboursé 20.
4. Quitter la page pendant le retournement : les minuteurs sont annulés, sans erreur ni crédit en retard.
5. Les taux affichés viennent de `TAUX_RARETE` : changer la constante change l'affichage (aucun « 80 % » écrit en dur).

---

### Tâche 1 : tirage des boosters

**Fichiers :**
- Créer `frontend/src/casino/boutique/boosters.ts` (+ `.test.ts`)
- Modifier `frontend/src/casino/economie.config.ts`

**Interfaces :**
- Consomme : `Carte`, `CodeCarte`, `Rarete`, `Hasard`, `paquetComplet`, `rarete`, `carteDepuisCode`.
- Produit (utilisé par le plan 15) :

```ts
export const RARETES: readonly Rarete[];                          // ['commune', 'rare', 'legendaire']
export function cartesDeRarete(r: Rarete): Carte[];               // 36, 12 ou 4 cartes
export function tirerRarete(hasard: Hasard): Rarete;              // un appel à reel()
export function tirerCarte(hasard: Hasard): Carte;                // tirerRarete, puis entier(cartesDeRarete(r).length)
export function tirerBooster(hasard: Hasard): Carte[];            // TAILLE_BOOSTER × tirerCarte
export function marquerDoublons(codes: readonly CodeCarte[], possedees: readonly CodeCarte[]): boolean[];
export function remboursement(doublons: readonly CodeCarte[]): number;   // somme de REMBOURSEMENT_DOUBLON[rarete]
```

- [ ] **Étape 1 : écrire les tests**

```ts
it('répartit les 52 cartes en 36 communes, 12 rares et 4 légendaires');
it.each([[0, 'commune'], [0.799, 'commune'], [0.8, 'rare'], [0.969, 'rare'], [0.971, 'legendaire'], [0.9999, 'legendaire']])(
  'reel() = %f → %s', (u, r) => expect(tirerRarete(hasardSequence([u]))).toBe(r));
it('respecte les taux sur 10 000 tirages', () => {
  // hasardCrypto : commune dans [0.78, 0.82], rare dans [0.155, 0.185], légendaire dans [0.02, 0.04]
});
it('tire une carte de la bonne rareté', () => expect(tirerCarte(hasardSequence([0.98, 0.5])).valeur).toBe('as'));
it('un booster contient 5 cartes');
it('marque les doublons comme ajouterCartes', () => {
  expect(marquerDoublons(['as-pique', '2-coeur', '2-coeur'], ['as-pique'])).toEqual([true, false, true]);
});
it('rembourse selon la rareté', () => expect(remboursement(['as-pique', 'roi-coeur', '2-trefle'])).toBe(20 + 5 + 2));
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent** : `docker compose exec frontend npx vitest run src/casino/boutique`
- [ ] **Étape 3 : implémenter**
- [ ] **Étape 4 : lancer les tests et vérifier qu'ils passent**
- [ ] **Étape 5 : commit** `feat(casino): tirage des boosters selon les taux de rareté`

---

### Tâche 2 : page `/boutique`

**Fichiers :**
- Créer `frontend/src/pages/casino/Boutique.tsx` (+ `.test.tsx`)
- Modifier `frontend/src/router.tsx` : ajouter `{ path: 'boutique', element: <Boutique /> }` à la fin des routes du casino
- Modifier `frontend/src/components/casino/BarreCasino.tsx` (+ son test) : lien « Boutique »

**Interfaces :**
- Consomme : `useCasino` (`solde`, `collection`, `debiter`, `ajouterCartes`, `crediter`), `useEtatJeu`, `hasardCrypto`, le composant `Carte`, `pourcentage`, la tâche 1.
- Produit : `export default function Boutique()`.

Gestionnaire de « Acheter un booster (30 tokens) », dans cet ordre :
1. si la phase lue par `lire()` vaut `ouverture`, ne rien faire ;
2. `debiter(PRIX_BOOSTER)` ; en cas d'échec, ne rien faire ;
3. `cartes = tirerBooster(hasardCrypto)`, `doublons = marquerDoublons(codes, collection)` pour l'affichage ;
4. `crediter(remboursement(ajouterCartes(codes)))` si le montant est positif ;
5. phase `ouverture` : un minuteur de `BOOSTER_DELAI_RETOURNEMENT_MS` retourne une carte à la fois (les cartes pas encore retournées sont `cachee`), puis phase `terminee`. Les minuteurs sont annulés au démontage.

Affichage :
- un tableau des taux : « Commune (2 à 10) », « Rare (valet, dame, roi) », « Légendaire (as) », chacun avec `pourcentage(TAUX_RARETE[r])` et son remboursement en cas de doublon ;
- sous chaque carte retournée, sa rareté et, pour un doublon, « Doublon : +N tokens » ;
- après l'ouverture : « Doublons recyclés : +N tokens » dans une zone `aria-live="polite"`, et un lien « Voir ma collection » (vers `/collection`, plan 15 ; le lien peut être ajouté par le plan 15 si la route n'existe pas encore).

- [ ] **Étape 1 : écrire les tests** (`vi.useFakeTimers()`, mock de `tirerBooster` pour fixer les cartes)

```ts
it('affiche les taux de rareté issus de la configuration');
it('achète un booster : -30 tokens, 5 cartes ajoutées à la collection');
it('retourne les cartes une à une', () => { /* 0 visible, puis 1 après 400 ms, …, 5 après 2 000 ms */ });
it('rembourse les doublons tout de suite', () => { /* collection ['as-pique'], booster avec as-pique → solde 100 − 30 + 20 */ });
it('désactive l\'achat sous 30 tokens, avec la raison');
it('un double clic n\'achète qu\'un booster');
it('annule les minuteurs au démontage', () => { unmount(); vi.runAllTimers(); /* aucune erreur */ });
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent**
- [ ] **Étape 3 : implémenter**
- [ ] **Étape 4 : vérifications complètes** : `typecheck`, `test:ci` et `build`, tout est vert. Les tests existants de `router.test.tsx` restent verts.
- [ ] **Étape 5 : commit** `feat(casino): page boutique avec ouverture animée des boosters`

---

## Recette manuelle

- [ ] Depuis `/exploration`, lien « Boutique » de la barre : les trois taux s'affichent (80 %, 17 %, 3 %) avec les remboursements.
- [ ] « Acheter un booster » : le solde baisse de 30, et les cartes se retournent une à une.
- [ ] DevTools > Local Storage : les nouvelles cartes sont dans `collection`.
- [ ] Acheter plusieurs boosters : les doublons affichent « Doublon : +N tokens » et le solde augmente d'autant.
- [ ] Console : solde à 20, recharger : l'achat est désactivé, avec la raison.
- [ ] Quitter la page pendant le retournement : aucune erreur dans la console.
- [ ] Activer « réduire les animations » dans le système : les cartes apparaissent sans effet de rotation.
