# Plan 02 : briques communes des jeux et page d'un musée

> **Pour les agents :** sous-skill requis : superpowers:subagent-driven-development (recommandé) ou superpowers:executing-plans. Les étapes utilisent des cases à cocher (`- [ ]`).

**Objectif :** fournir à chaque jeu le hasard, le paquet de 52 cartes, les composants partagés (carte, sélecteur de mise, coach) et la page `/musees/:slug` qui l'héberge.

**Architecture :** des fonctions pures dans `casino/commun/` et `casino/coach/`, des composants de présentation dans `components/casino/`, et un registre `casino/jeux/index.ts` qui associe un slug à son composant de jeu. La page `Musee` vérifie le déblocage, puis affiche l'exposition et le jeu. C'est la **version basique** de la salle du musée (décision 8 du README) : plus tard, la même page affichera la salle 3D, à la même URL.

**Stack :** React 19, React Router 7, Tailwind v4, Web Crypto, Vitest.

**Spec :** `cgi-casino.md` §2 (points 3 à 5), §3, §6.1, §9, §11 (pages) ; `docs/casino/README.md`, décision 1.

**Branche :** `feat/casino-socle-briques` · **Titre de la PR :** `feat(casino): hasard, cartes, composants partagés et page d'un musée`

## Contraintes

Voir `docs/casino/README.md`. Ce plan n'ajoute aucune constante.

## Points de vigilance (couverts par les tests ci-dessous)

1. `hasardCrypto.entier(n)` sans biais de modulo : tirage avec rejet, borne toujours respectée.
2. Un double clic avant le re-rendu : `useEtatJeu().lire()` voit déjà l'état écrit par le premier clic.
3. `SelecteurMise` avec un solde inférieur à `MISE_MIN` : pas de mise possible, et un message à la place du champ.
4. Une saisie hors bornes dans `SelecteurMise` (0, 1000, vide) : la valeur est ramenée dans `[MISE_MIN, min(MISE_MAX, solde)]`.
5. `/musees/inconnu` et `/musees/<slug non débloqué>` : redirection vers `/exploration`, sans plantage.

---

### Tâche 1 : hasard, cartes, gabarits du coach et état synchrone

**Fichiers :**
- Créer `frontend/src/casino/commun/hasard.ts` (+ `.test.ts`)
- Créer `frontend/src/casino/commun/cartes.ts` (+ `.test.ts`)
- Créer `frontend/src/casino/commun/useEtatJeu.ts` (+ `.test.tsx`)
- Créer `frontend/src/casino/coach/messages.ts` (+ `.test.ts`)

**Interfaces produites :**

```ts
// hasard.ts
export interface Hasard {
  entier(max: number): number;   // entier uniforme dans [0, max[
  reel(): number;                // réel uniforme dans [0, 1[
}
export const hasardCrypto: Hasard;                                   // crypto.getRandomValues, avec rejet
export function melanger<T>(elements: readonly T[], hasard: Hasard): T[];   // Fisher-Yates, sans muter l'entrée
export function hasardSequence(valeurs: readonly number[]): Hasard;  // pour les tests : reel() renvoie les valeurs
// en boucle, et entier(max) = Math.floor(reel() * max)

// cartes.ts
export const COULEURS: readonly Couleur[];          // ['pique', 'coeur', 'carreau', 'trefle']
export const VALEURS: readonly Valeur[];            // ['2', …, '10', 'valet', 'dame', 'roi', 'as'], ordre croissant
export const SYMBOLES: Record<Couleur, string>;     // ♠ ♥ ♦ ♣
export function paquetComplet(): Carte[];           // 52 cartes, ordre COULEURS × VALEURS
export function carteDepuisCode(code: CodeCarte): Carte;
export function rang(valeur: Valeur): number;       // 2 à 14 (as = 14)
export function comparerCartes(a: Carte, b: Carte): number;   // signe de rang(a) - rang(b)
export function rarete(valeur: Valeur): Rarete;     // 2 à 10 commune, valet/dame/roi rare, as légendaire
export function nomCarte(carte: Carte): string;     // « as de pique », « 10 de cœur »

// useEtatJeu.ts
export function useEtatJeu<E>(initial: E): { etat: E; lire: () => E; ecrire: (suivant: E) => void };

// coach/messages.ts
export function formater(gabarit: string, variables: Record<string, string | number>): string;
export function pourcentage(p: number): string;     // 0.3333 → « 33 % » (arrondi, espace insécable)
```

- [ ] **Étape 1 : écrire les tests**

```ts
// hasard.test.ts
it('entier reste dans [0, max[ et couvre toutes les valeurs', () => {
  const vus = new Set(Array.from({ length: 600 }, () => hasardCrypto.entier(6)));
  expect([...vus].sort()).toEqual([0, 1, 2, 3, 4, 5]);
});
it('reel reste dans [0, 1[');
it('melanger renvoie une permutation et ne modifie pas l\'entrée');
it('melanger est déterministe avec hasardSequence', () =>
  expect(melanger([1, 2, 3], hasardSequence([0]))).toEqual([2, 3, 1]));
// i=2 : j=0, échange → [3,2,1] ; i=1 : j=0, échange → [2,3,1]
it('hasardSequence boucle sur ses valeurs');
// cartes.test.ts
it('le paquet compte 52 codes uniques, dont 36 communes, 12 rares et 4 légendaires');
it('carteDepuisCode inverse le code', () => expect(carteDepuisCode('10-coeur')).toEqual({ valeur: '10', couleur: 'coeur', code: '10-coeur' }));
it('ordonne 2 < 10 < valet < dame < roi < as');
// useEtatJeu.test.tsx (renderHook)
it('lire voit la valeur écrite avant le re-rendu', () => {
  act(() => { result.current.ecrire(1); vu = result.current.lire(); });
  expect(vu).toBe(1);
});
// messages.test.ts
it('remplace les variables', () => expect(formater('Tu as {total}', { total: 16 })).toBe('Tu as 16'));
it('laisse une variable inconnue telle quelle');
it('formate un pourcentage', () => expect(pourcentage(1 / 3)).toBe('33 %'));
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent** : `docker compose exec frontend npx vitest run src/casino`
- [ ] **Étape 3 : implémenter**

`hasardCrypto.entier` : tirer un `Uint32`, rejeter les valeurs ≥ `2**32 - (2**32 % max)`, puis renvoyer `valeur % max`. `reel` : `Uint32 / 2**32`. Les `Uint32` viennent d'un tampon `Uint32Array(1024)` rempli par `crypto.getRandomValues` et rechargé quand il est épuisé : un appel par nombre coûte environ 2 µs, ce qui fait 1,2 s pour la simulation de 1 000 collections du plan 15, contre environ 40 ms avec le tampon (mesuré avec Node). Ajouter le test « reel reste dans [0, 1[ sur 3 000 tirages », qui recharge le tampon plusieurs fois. `useEtatJeu` combine un `useRef` et un `useState` : `ecrire` met la ref à jour, puis appelle `setState`.

- [ ] **Étape 4 : lancer les tests et vérifier qu'ils passent**
- [ ] **Étape 5 : commit** `feat(casino): hasard Web Crypto, paquet de cartes et gabarits du coach`

---

### Tâche 2 : composants partagés

**Fichiers :**
- Créer `frontend/src/components/casino/Carte.tsx` (+ `.test.tsx`)
- Créer `frontend/src/components/casino/SelecteurMise.tsx` (+ `.test.tsx`)
- Créer `frontend/src/components/casino/PanneauCoach.tsx` (+ `.test.tsx`)

**Interfaces produites :**

```ts
export default function Carte(props: { carte?: Carte; cachee?: boolean }): JSX.Element;
// role="img", aria-label = nomCarte(carte), ou « carte cachée » ; affiche la valeur et SYMBOLES[couleur] ;
// cœur et carreau en rouge, avec un contraste suffisant
export default function SelecteurMise(props: { valeur: number; onChange: (mise: number) => void;
  solde: number; desactive?: boolean }): JSX.Element;
// <label>Mise</label> + <input type="number">, bornes [MISE_MIN, min(MISE_MAX, solde)] ;
// si solde < MISE_MIN : « Solde insuffisant pour miser » et aucun champ
export default function PanneauCoach(props: { message: MessageCoach | null }): JSX.Element;
// <section aria-label="Coach" aria-live="polite">, affiche message.message, ou rien si null
```

- [ ] **Étape 1 : écrire les tests**

```ts
it('Carte : annonce « as de pique », ou « carte cachée » sans révéler la valeur');
it('SelecteurMise : ramène 1000 à min(MISE_MAX, solde) et 0 à MISE_MIN', () => {
  // solde 30 : saisie 1000 → onChange(30) ; saisie 0 → onChange(MISE_MIN)
});
it('SelecteurMise : remplace le champ par un message si solde < MISE_MIN');
it('PanneauCoach : affiche le message dans une région live');
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent**
- [ ] **Étape 3 : implémenter** : la valeur est ramenée dans ses bornes à la perte du focus (`onBlur`) et via des boutons « − / + » par pas de `MISE_MIN`, pour que la saisie au clavier reste possible.
- [ ] **Étape 4 : lancer les tests et vérifier qu'ils passent**
- [ ] **Étape 5 : commit** `feat(casino): composants Carte, SelecteurMise et PanneauCoach`

---

### Tâche 3 : page d'un musée et registre des jeux

**Fichiers :**
- Créer `frontend/src/casino/jeux/index.ts`
- Créer `frontend/src/pages/casino/Musee.tsx` (+ `.test.tsx`)
- Modifier `frontend/src/router.tsx` : ajouter `{ path: 'musees/:slug', element: <Musee /> }`
- Test : `frontend/src/casino/musees.test.ts` (ajout du test de cohérence)

**Interfaces produites :**

```ts
// jeux/index.ts : chaque plan de jeu ajoute UNE ligne (sa vue 2D ; la table 3D aura plus tard son propre registre)
export const COMPOSANTS_JEUX: Partial<Record<SlugMusee, ComponentType>> = {};
// pages/casino/Musee.tsx
export default function Musee(): JSX.Element;
// slug inconnu ou musée non débloqué → <Navigate to="/exploration" replace /> ;
// sinon : <BarreCasino />, <h1>{musee.nom}</h1>, le jeu sous-titre, musee.exposition, le lien « ← Planète » vers /exploration,
// puis le composant du registre, ou « Jeu bientôt disponible »
```

- [ ] **Étape 1 : écrire les tests**

```ts
// Musee.test.tsx : rendreAvecCasino(<Routes><Route path="/musees/:slug" element={<Musee/>}/><Route path="/exploration" element={<p>planète</p>}/></Routes>, { chemin })
it('redirige un slug inconnu vers /exploration');
it('redirige un musée non débloqué vers /exploration');
it('affiche l\'exposition d\'un musée débloqué', () => { /* sauvegarde { museesDebloques: ['blackjack'] } → h1 « Musée du Palais (Cité interdite) » */ });
it('affiche le jeu enregistré dans COMPOSANTS_JEUX');   // vi.mock('../../casino/jeux', () => ({ COMPOSANTS_JEUX: { blackjack: () => <p>jeu</p> } }))
// musees.test.ts (ajout)
it('chaque musée disponible a un composant de jeu', () =>
  MUSEES.filter(m => m.disponible).forEach(m => expect(COMPOSANTS_JEUX[m.slug]).toBeDefined()));
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent**
- [ ] **Étape 3 : implémenter** `jeux/index.ts`, `Musee.tsx` et la route
- [ ] **Étape 4 : vérifications complètes** : `typecheck`, `test:ci` et `build` (voir le README). Attendu : tout est vert, la couverture est ≥ 80 %.
- [ ] **Étape 5 : commit** `feat(casino): page d'un musée et registre des jeux`

---

## Recette manuelle

- [ ] `/musees/blackjack` redirige vers `/exploration`.
- [ ] `/musees/nimporte-quoi` redirige vers `/exploration`.
- [ ] Console : débloquer `blackjack` (snippet du README), ouvrir `/musees/blackjack` : on voit « Musée du Palais (Cité interdite) », « Le XXIe Siècle », le texte d'exposition, « Jeu bientôt disponible » et le solde.
- [ ] Le lien « ← Planète » ramène sur `/exploration`.
