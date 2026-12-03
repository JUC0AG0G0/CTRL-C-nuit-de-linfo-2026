# Plan 05 : la Fusée, le vol

> **Pour les agents :** sous-skill requis : superpowers:subagent-driven-development (recommandé) ou superpowers:executing-plans. Les étapes utilisent des cases à cocher (`- [ ]`).

**Objectif :** dans le musée `fusee`, le joueur mise, la fusée décolle, le multiplicateur grimpe, et il encaisse avant l'explosion ou perd sa mise.

**Architecture :** `fusee.regles.ts` contient les fonctions pures (tirage du point d'explosion, m(t), résolution). `Fusee.tsx` anime une courbe SVG avec `requestAnimationFrame`. Le temps vient d'une horloge injectable (par défaut `performance.now`), ce qui rend le composant testable.

**Stack :** React 19, SVG, Tailwind v4, Vitest.

**Spec :** `cgi-casino.md` §10.2, points 2 à 4 (le choix du visuel, le bot, le bilan et le coach sont dans le plan 06).

**Branche :** `feat/casino-fusee` · **Titre de la PR :** `feat(casino): la Fusée, décollage, vol et encaissement`

## Contraintes

Voir `docs/casino/README.md`. Constantes ajoutées (défaut) : `FUSEE_FACTEUR_MAISON = 0.99`, `FUSEE_MULTIPLICATEUR_MAX = 100`, `FUSEE_CROISSANCE = 0.06`.

## Points de vigilance (couverts par les tests ci-dessous)

1. `U = 0` donne `0.99 / 1 < 1`, donc une explosion immédiate à 1.00 : la mise est perdue sans vol.
2. Encaisser exactement au point d'explosion, c'est perdre : la condition est `m < explosion`, stricte.
3. Un double clic sur « Encaisser » : un seul crédit.
4. Quitter la page en plein vol : `cancelAnimationFrame` au démontage, aucun crédit ni `setState` après coup.
5. Arrondi : `arrondi2Bas(x) = Math.floor(x * 100 + 1e-9) / 100`, car `1.15 * 100` vaut `114.99999999999999` en JS ; `Math.floor(mise * m)` pour le gain. Test : `arrondi2Bas(1.15) === 1.15`.

---

### Tâche 1 : règles de la Fusée

**Fichiers :**
- Créer `frontend/src/casino/jeux/fusee/fusee.regles.ts` (+ `.test.ts`)

**Interfaces produites** (le plan 06 en dépend) :

```ts
export interface EtatFusee { mise: number; explosion: number; statut: 'en-vol' | 'encaisse' | 'explose';
  multiplicateurEncaisse: number | null; gain: number }
export interface DecisionsFusee { explosion: number; multiplicateurEncaisse: number | null }
export function arrondi2Bas(x: number): number;
export function tirerExplosion(hasard: Hasard): number;   // arrondi2Bas(min(MAX, max(1, 0.99 / (1 - U))))
export function multiplicateur(secondes: number): number; // arrondi2Bas(e^(FUSEE_CROISSANCE × t))
export function decoller(mise: number, hasard: Hasard): EtatFusee;   // explosion à 1.00 → statut 'explose' d'emblée
export function encaisser(etat: EtatFusee, m: number): EtatFusee;    // m < explosion → 'encaisse', gain floor(mise × m) ; sinon 'explose'
export function exploser(etat: EtatFusee): EtatFusee;
```

Toute action sur un état qui n'est plus `en-vol` le renvoie inchangé.

- [ ] **Étape 1 : écrire les tests**

```ts
it.each([[0, 1], [0.5, 1.98], [0.9, 9.9], [0.999, 100]])('U = %f → explosion %f', (u, attendu) =>
  expect(tirerExplosion(hasardSequence([u]))).toBe(attendu));
it('respecte P(explosion ≥ m) ≈ 0.99 / m', () => {
  // 10 000 tirages avec hasardCrypto : la part ≥ 2 est dans [0.47, 0.52]
});
it('arrondi2Bas corrige les erreurs de virgule flottante', () => expect(arrondi2Bas(1.15)).toBe(1.15));
it('multiplicateur(0) = 1 et double en environ 11,5 s', () => {
  expect(multiplicateur(0)).toBe(1);
  expect(multiplicateur(11.56)).toBeCloseTo(2, 1);
});
it('encaisser sous le point d\'explosion crédite floor(mise × m)', () =>
  expect(encaisser({ ...enVol(10, 3) }, 1.57).gain).toBe(15));
it('encaisser au point d\'explosion fait perdre', () => expect(encaisser(enVol(10, 1.5), 1.5).statut).toBe('explose'));
it('decoller avec une explosion à 1.00 termine tout de suite');
it('n\'encaisse pas deux fois');
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent** : `docker compose exec frontend npx vitest run src/casino/jeux/fusee`
- [ ] **Étape 3 : implémenter**
- [ ] **Étape 4 : lancer les tests et vérifier qu'ils passent**
- [ ] **Étape 5 : commit** `feat(casino): règles de la Fusée (point d'explosion, multiplicateur)`

---

### Tâche 2 : composant Fusée et ouverture du musée

**Fichiers :**
- Créer `frontend/src/casino/jeux/fusee/Fusee.tsx` (+ `.test.tsx`)
- Modifier `frontend/src/casino/jeux/index.ts` : `fusee: Fusee`
- Modifier `frontend/src/casino/musees.ts` : `fusee`, `disponible: true`

**Interfaces :**
- Consomme : `useCasino`, `useEtatJeu`, `hasardCrypto`, `SelecteurMise`, et les règles de la tâche 1.
- Produit : `export default function Fusee({ maintenant = () => performance.now() }: { maintenant?: () => number })`.

Déroulé :
1. « Décoller » : `debiter(mise)`, `decoller(mise, hasardCrypto)` et mémorisation de l'heure de départ. Si le statut est déjà `explose` : `crediter(0, 'fusee', …)` tout de suite.
2. Boucle `requestAnimationFrame` : `m = multiplicateur((maintenant() - depart) / 1000)`. Si `m >= explosion` : `exploser`, puis `crediter(0, …)` ; sinon, affichage de `m` (« ×1.37 ») et ajout du point à la courbe SVG.
3. « Encaisser » : calculer `m` **au moment du clic** avec `maintenant()`, appliquer `encaisser`, puis `crediter(gain, 'fusee', { mise, gain, decisions: { explosion, multiplicateurEncaisse } })`.
4. Au démontage : `cancelAnimationFrame`. Le point d'explosion n'est affiché qu'après la fin du vol.

- [ ] **Étape 1 : écrire les tests** (`vi.stubGlobal('requestAnimationFrame', fn)` qui stocke le callback ; une fonction `avancer(ms)` modifie l'horloge injectée, puis appelle le callback ; on mocke `tirerExplosion` via `vi.mock` pour fixer l'explosion)

```ts
it('débite la mise au décollage et affiche le multiplicateur qui monte');
it('encaisse au multiplicateur courant et crédite une seule fois malgré un double clic');
it('perd la mise quand le multiplicateur atteint le point d\'explosion');
it('annule l\'animation au démontage', () => { unmount(); expect(cancelAnimationFrame).toHaveBeenCalled(); });
it('enregistre le vol dans l\'historique de la fusée');
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent**
- [ ] **Étape 3 : implémenter** (la fusée est un emoji ou une forme SVG avec un `aria-label` ; le multiplicateur est dans une région `aria-live="off"`, pour ne pas inonder les lecteurs d'écran ; seul le résultat final est annoncé, en `polite`)
- [ ] **Étape 4 : vérifications complètes** : `typecheck`, `test:ci` et `build`, tout est vert.
- [ ] **Étape 5 : commit** `feat(casino): la Fusée jouable dans le musée 2`

---

## Recette manuelle

- [ ] Amérique du Nord : « Entrer (50 tokens) », le solde passe à 50.
- [ ] Mise de 10, « Décoller » : le multiplicateur monte en continu (×2 en environ 11 s).
- [ ] Encaisser vers ×1.30 : un gain de 13, affiché et crédité, puis le point d'explosion s'affiche.
- [ ] Laisser exploser : mise perdue, message de fin.
- [ ] Double-cliquer très vite sur « Encaisser » : un seul crédit.
- [ ] Quitter la page en plein vol (lien « ← Planète ») : aucune erreur dans la console.
- [ ] Le jeu se joue au clavier (Entrée sur « Décoller », puis sur « Encaisser »).
