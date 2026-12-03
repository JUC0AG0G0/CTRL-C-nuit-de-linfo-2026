# Plan 11 : mini-jeu de secours « Plus haut ou plus bas »

> **Pour les agents :** sous-skill requis : superpowers:subagent-driven-development (recommandé) ou superpowers:executing-plans. Les étapes utilisent des cases à cocher (`- [ ]`).

**Objectif :** un joueur qui a moins de 5 tokens peut en regagner sans rien risquer, en devinant si la carte suivante sera plus haute ou plus basse, jusqu'à 20 tokens au maximum.

**Architecture :** `secours.regles.ts` contient le tirage, les probabilités et la résolution d'un pari (fonctions pures, sans notion de solde). `gainSecours(solde)` applique le plafond. La page `/secours` contrôle l'accès et crédite. `BarreCasino` et `SelecteurMise` y mènent quand le solde est trop bas.

**Stack :** React 19, React Router 7, Tailwind v4.

**Spec :** `cgi-casino.md` §10.6, §5 (`SEUIL_SECOURS`, `GAIN_SECOURS`, `PLAFOND_SECOURS`), §11 (route `/secours`).

**Branche :** `feat/casino-secours` · **Titre de la PR :** `feat(casino): mini-jeu de secours plus haut ou plus bas`

## Contraintes

Voir `docs/casino/README.md`. Aucune constante nouvelle : celles du §5 existent depuis le plan 01.

Décisions propres à ce plan :
- **Probabilité affichée** = cartes restantes plus hautes / cartes restantes **de rang différent** (même chose pour « plus bas »). Comme une égalité fait retirer une carte, c'est exactement la probabilité de gagner le pari, et les deux valeurs font 100 %.
- **Accès** : la page propose une **nouvelle série** seulement si `solde < SEUIL_SECOURS`. Une série commencée continue même si le solde dépasse 5, jusqu'à une erreur ou au plafond.
- Le secours n'écrit pas dans l'historique (aucun coach ne le lit) : `crediter(gain)` sans jeu.

## Points de vigilance (couverts par les tests ci-dessous)

1. Égalité : la carte égale est retirée du paquet et on tire la suivante, sans compter de point ni d'erreur.
2. Plafond : avec 19 tokens, une bonne réponse rapporte 1 seul token, puis la série s'arrête sur « Plafond atteint ».
3. Plus aucune carte de rang différent dans le paquet : la série se termine proprement (« Plus de cartes »), sans boucle infinie.
4. Un double clic sur « Plus haut » : un seul tirage, un seul crédit.
5. `/secours` avec 50 tokens : pas de série possible, un message et un lien « ← Planète ».

---

### Tâche 1 : règles du secours

**Fichiers :**
- Créer `frontend/src/casino/jeux/secours/secours.regles.ts` (+ `.test.ts`)

**Interfaces :**
- Consomme : `Carte`, `Hasard`, `paquetComplet`, `melanger`, `rang`.
- Produit :

```ts
export type Pari = 'plus-haut' | 'plus-bas';
export interface EtatSecours {
  paquet: Carte[]; courante: Carte; precedente: Carte | null; serie: number;
  statut: 'en-cours' | 'terminee'; fin: 'erreur' | 'plus-de-cartes' | null;
}
export function commencerDepuis(paquet: readonly Carte[]): EtatSecours;   // courante = paquet[0]
export function commencer(hasard: Hasard): EtatSecours;                   // = commencerDepuis(melanger(paquetComplet(), hasard))
export function probabilites(etat: EtatSecours): { plusHaut: number; plusBas: number };   // 0 et 0 s'il n'y a plus de carte différente
export function parier(etat: EtatSecours, pari: Pari): EtatSecours;
// retire les cartes de même rang, puis compare la première carte différente :
// bon pari → serie + 1, courante = cette carte ; mauvais → terminee / 'erreur' ; plus de carte différente → terminee / 'plus-de-cartes'
export function gainSecours(solde: number): number;   // max(0, min(GAIN_SECOURS, PLAFOND_SECOURS − solde))
```

- [ ] **Étape 1 : écrire les tests** (`paquet(...codes)` construit le paquet)

```ts
it('calcule les probabilités sur les cartes restantes de rang différent', () => {
  // courante 10, restent [2, 5, 10, dame] → plusHaut 1/3, plusBas 2/3
});
it('un bon pari augmente la série', () => { /* 5 puis roi, « plus haut » → serie 1, courante roi */ });
it('un mauvais pari termine la série');
it('retire une carte égale avant de comparer', () => {
  // courante 7, paquet [7, 9] : « plus haut » → la carte 7 est retirée, comparaison avec 9 → serie 1, paquet vide
});
it('termine sur « plus-de-cartes » s\'il ne reste que des cartes égales');
it.each([[0, 2], [4, 2], [19, 1], [20, 0], [35, 0]])('gainSecours(%i) = %i', (solde, gain) => expect(gainSecours(solde)).toBe(gain));
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent** : `docker compose exec frontend npx vitest run src/casino/jeux/secours`
- [ ] **Étape 3 : implémenter**
- [ ] **Étape 4 : lancer les tests et vérifier qu'ils passent**
- [ ] **Étape 5 : commit** `feat(casino): règles du mini-jeu de secours`

---

### Tâche 2 : page `/secours` et liens

**Fichiers :**
- Créer `frontend/src/pages/casino/Secours.tsx` (+ `.test.tsx`)
- Modifier `frontend/src/router.tsx` : ajouter `{ path: 'secours', element: <Secours /> }` à la fin des routes du casino
- Modifier `frontend/src/components/casino/BarreCasino.tsx` (+ son test) : lien « Secours » visible seulement si `solde < SEUIL_SECOURS`
- Modifier `frontend/src/components/casino/SelecteurMise.tsx` (+ son test) : le message « Solde insuffisant pour miser » contient un lien vers `/secours`

**Interfaces :**
- Consomme : `useCasino`, `useEtatJeu`, `hasardCrypto`, le composant `Carte`, `pourcentage`, la tâche 1.
- Produit : `export default function Secours()`.

Déroulé :
1. Sans série en cours : si `solde < SEUIL_SECOURS`, bouton « Commencer une série » (`commencer(hasardCrypto)`) ; sinon, « Le secours est réservé aux joueurs qui ont moins de 5 tokens », avec le lien « ← Planète ».
2. En série : la carte courante, « Plus haut (X %) » et « Plus bas (Y %) », la série en cours et les tokens gagnés.
3. Bon pari : `crediter(gainSecours(lire solde))`. Si le solde atteint `PLAFOND_SECOURS` après ce crédit, la série se termine sur « Plafond atteint : 20 tokens ».
4. Fin : afficher la raison, les deux dernières cartes, et « Nouvelle série » (soumis à la même condition d'accès).

- [ ] **Étape 1 : écrire les tests**

```ts
it('refuse une nouvelle série avec 50 tokens');
it('crédite 2 tokens par bonne réponse et affiche les probabilités', () => { /* solde 3, mock de commencer → 5 tokens */ });
it('s\'arrête au plafond de 20 tokens', () => { /* solde 19 : bonne réponse → 20, « Plafond atteint » */ });
it('continue la série au-delà de 5 tokens');
it('un double clic sur « Plus haut » ne tire et ne crédite qu\'une fois');
// BarreCasino.test.tsx et SelecteurMise.test.tsx (ajouts)
it('montre le lien Secours sous 5 tokens seulement');
it('le message de solde insuffisant mène au secours');
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent**
- [ ] **Étape 3 : implémenter**
- [ ] **Étape 4 : vérifications complètes** : `typecheck`, `test:ci` et `build`, tout est vert. Les tests existants de `router.test.tsx` restent verts.
- [ ] **Étape 5 : commit** `feat(casino): page de secours et liens depuis la barre et la mise`

---

## Recette manuelle

- [ ] Avec 100 tokens : pas de lien « Secours » dans la barre ; `/secours` affiche le message d'accès réservé.
- [ ] Console : solde à 3, recharger : le lien « Secours » apparaît dans la barre.
- [ ] « Commencer une série » : la carte et les deux probabilités s'affichent, et leur somme fait 100 %.
- [ ] Bonne réponse : +2 tokens ; erreur : fin de la série, avec les deux cartes visibles.
- [ ] Console : solde à 18 et une série en cours : le solde s'arrête à 20, avec « Plafond atteint ».
- [ ] Dans un musée, avec un solde de 3 : le message « Solde insuffisant pour miser » mène au secours.
- [ ] Une série complète au clavier.
