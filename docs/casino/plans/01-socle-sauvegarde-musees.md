# Plan 01 : sauvegarde, solde et musées sur la planète

> **Pour les agents :** sous-skill requis : superpowers:subagent-driven-development (recommandé) ou superpowers:executing-plans. Les étapes utilisent des cases à cocher (`- [ ]`).

**Objectif :** le visiteur a un solde de tokens conservé dans le navigateur, le voit sur `/exploration`, et découvre le musée de chaque continent.

**Architecture :** `stockage.ts` (lecture et écriture validées de `localStorage`) → `CasinoContext` (la seule API qui modifie la sauvegarde) → `BarreCasino` et `PanneauMusee`, branchés dans `Exploration.tsx`. `CasinoProvider` englobe tout le site depuis `Layout`.

**Stack :** React 19, React Router 7, Tailwind v4, Vitest + Testing Library.

**Spec :** `docs/casino/cgi-casino.md` §4, §5, §7, §11, et les décisions 1, 2 et 7 de `docs/casino/README.md`, ainsi que sa section « Coordination avec la branche 3D ».

**Prérequis :** `feature/exploration-3d-reprise` est mergée dans `main`, et `Planete` accepte la prop `onContinent?: (id: ContinentId | null) => void`. Sinon, attendre : la tâche 3 modifie les mêmes fichiers.

**Branche :** `feat/casino-socle-sauvegarde` · **Titre de la PR :** `feat(casino): sauvegarde locale, solde et musées sur la planète`

## Contraintes

Voir `docs/casino/README.md` > « Contraintes valables pour tous les plans ». Valeurs propres à ce plan (§5 et §7, toutes marquées « défaut ») :

```ts
SOLDE_DEPART = 100; MISE_MIN = 5; MISE_MAX = 50; PRIX_BOOSTER = 30; TAILLE_BOOSTER = 5;
TAUX_RARETE = { commune: 0.8, rare: 0.17, legendaire: 0.03 };
REMBOURSEMENT_DOUBLON = { commune: 2, rare: 5, legendaire: 20 };
SEUIL_SECOURS = 5; GAIN_SECOURS = 2; PLAFOND_SECOURS = 20; HISTORIQUE_MAX = 50;
PRIX_ENTREE_MUSEE = { bonneteau: 0, fusee: 50, blackjack: 0, bluff: 150, 'des-menteurs': 250 };
```

## Points de vigilance (couverts par les tests ci-dessous)

1. `localStorage` qui lève une exception (navigation privée) en lecture comme en écriture : aucun plantage.
2. Sauvegarde valide en JSON mais absurde (`solde: -5`, `solde: "abc"`, `museesDebloques: "x"`, `version: 2`) : remplacée par une sauvegarde neuve.
3. Deux `debiter(60)` successifs dans le même gestionnaire, avec un solde de 100 : le second renvoie `false`.
4. `debloquerMusee` d'un musée déjà débloqué ou `disponible: false` : renvoie `false` et ne débite rien.
5. Une liste `historique[jeu]` qui dépasse `HISTORIQUE_MAX` est tronquée et ne garde que les dernières manches.

---

### Tâche 1 : types, constantes et stockage

**Fichiers :**
- Créer `frontend/src/casino/types.ts`
- Créer `frontend/src/casino/economie.config.ts`
- Créer `frontend/src/casino/sauvegarde/stockage.ts`
- Test : `frontend/src/casino/sauvegarde/stockage.test.ts`

**Interfaces produites** (utilisées par tous les plans suivants) :

```ts
// types.ts
export type SlugMusee = 'bonneteau' | 'fusee' | 'blackjack' | 'bluff' | 'des-menteurs';
export type Jeu = SlugMusee | 'secours';
export type Couleur = 'pique' | 'coeur' | 'carreau' | 'trefle';
export type Valeur = '2'|'3'|'4'|'5'|'6'|'7'|'8'|'9'|'10'|'valet'|'dame'|'roi'|'as';
export type CodeCarte = `${Valeur}-${Couleur}`;
export type Rarete = 'commune' | 'rare' | 'legendaire';
export interface Carte { valeur: Valeur; couleur: Couleur; code: CodeCarte }
export interface MessageCoach { code: string; message: string }
export interface ResumeManche<D = unknown> { mise: number; gain: number; decisions: D; termineeLe: string }
export interface Sauvegarde {
  version: 1;
  solde: number;
  museesDebloques: SlugMusee[];
  collection: CodeCarte[];
  historique: Partial<Record<Jeu, ResumeManche[]>>;
}

// stockage.ts
export const CLE_SAUVEGARDE = 'ctrlc-casino';
export function sauvegardeNeuve(): Sauvegarde;
export function lireSauvegarde(): Sauvegarde;              // ne lève jamais d'exception
export function ecrireSauvegarde(s: Sauvegarde): void;     // ne lève jamais d'exception
```

- [x] **Étape 1 : écrire les tests de `stockage.test.ts`**

```ts
beforeEach(() => localStorage.clear());
it('renvoie une sauvegarde neuve si la clé est absente', () =>
  expect(lireSauvegarde()).toEqual({ version: 1, solde: SOLDE_DEPART, museesDebloques: [], collection: [], historique: {} }));
it.each(['{oups', 'null', '42', JSON.stringify({ version: 2, solde: 10, museesDebloques: [], collection: [], historique: {} }),
  JSON.stringify({ version: 1, solde: -5, museesDebloques: [], collection: [], historique: {} }),
  JSON.stringify({ version: 1, solde: 'abc', museesDebloques: [], collection: [], historique: {} }),
  JSON.stringify({ version: 1, solde: 10, museesDebloques: 'x', collection: [], historique: {} }),
  JSON.stringify({ version: 1, solde: 10, museesDebloques: [], collection: [], historique: { blackjack: 'x' } })])
  ('remplace la valeur illisible %s par une sauvegarde neuve', (brut) => {
    localStorage.setItem(CLE_SAUVEGARDE, brut);
    expect(lireSauvegarde().solde).toBe(SOLDE_DEPART);
  });
it('relit ce qui a été écrit', () => { /* ecrireSauvegarde({...neuve, solde: 42}) puis lireSauvegarde().solde === 42 */ });
it('ne plante pas si localStorage lève une exception', () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('SecurityError'); });
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('QuotaExceededError'); });
  expect(lireSauvegarde().solde).toBe(SOLDE_DEPART);
  expect(() => ecrireSauvegarde(sauvegardeNeuve())).not.toThrow();
});
```

- [x] **Étape 2 : lancer les tests et vérifier qu'ils échouent**

Commande : `docker compose exec frontend npx vitest run src/casino/sauvegarde/stockage.test.ts`
Attendu : ÉCHEC, module introuvable.

- [x] **Étape 3 : écrire `types.ts`, `economie.config.ts` (les constantes de la section « Contraintes », typées avec `Record<SlugMusee, number>` et `Record<Rarete, number>`) et `stockage.ts`**

La validation de `lireSauvegarde` exige : `version === 1` ; un `solde` entier fini ≥ 0 ; `museesDebloques` et `collection` sous forme de tableaux de chaînes ; un `historique` objet dont chaque valeur est un tableau. Le contenu de `decisions` n'est pas validé : chaque coach s'en charge. Si un seul critère manque, la fonction renvoie `sauvegardeNeuve()`.

- [x] **Étape 4 : lancer les tests et vérifier qu'ils passent**

Même commande. Attendu : SUCCÈS.

- [x] **Étape 5 : commit** `feat(casino): types, constantes d'économie et stockage local validé`

---

### Tâche 2 : `CasinoContext`

**Fichiers :**
- Créer `frontend/src/casino/musees.ts` (un minimum, nécessaire à `debloquerMusee`)
- Créer `frontend/src/casino/sauvegarde/CasinoContext.tsx`
- Créer `frontend/src/casino/test/rendreAvecCasino.tsx` (outil de test réutilisé par tous les plans)
- Test : `frontend/src/casino/sauvegarde/CasinoContext.test.tsx`, `frontend/src/casino/musees.test.ts`

**Interfaces produites :**

```ts
// musees.ts
export interface Musee { slug: SlugMusee; nom: string; jeu: string; ordre: number; disponible: boolean;
  continent: ContinentId; exposition: string }
export const MUSEES: readonly Musee[];   // 5 musées, tous en disponible: false, nom repris de components/planete/musees.ts
export function museeParSlug(slug: string): Musee | undefined;
export function museeDuContinent(id: ContinentId): Musee | undefined;

// CasinoContext.tsx
export interface ValeurCasino {
  solde: number; museesDebloques: SlugMusee[]; collection: CodeCarte[];
  historique: Partial<Record<Jeu, ResumeManche[]>>;
  debiter(montant: number): boolean;
  crediter(montant: number, jeu?: Jeu, manche?: Omit<ResumeManche, 'termineeLe'>): void;
  debloquerMusee(slug: SlugMusee): boolean;
  ajouterCartes(codes: CodeCarte[]): CodeCarte[];   // renvoie les doublons (déjà possédés, ou répétés dans la liste)
  recommencer(): void;
}
export function CasinoProvider({ children }: { children: ReactNode }): JSX.Element;
export function useCasino(): ValeurCasino;          // lève une erreur explicite hors du provider

// test/rendreAvecCasino.tsx
export function rendreAvecCasino(ui: ReactElement,
  options?: { sauvegarde?: Partial<Sauvegarde>; chemin?: string }): RenderResult;
// écrit { ...sauvegardeNeuve(), ...sauvegarde } dans localStorage, puis rend <MemoryRouter><CasinoProvider>{ui}
```

Les continents (défaut) : bonneteau `europe`, fusée `amerique-nord`, blackjack `asie`, bluff `afrique`, dés menteurs `amerique-sud`. Le champ `nom` n'est pas recopié : il est lu dans `components/planete/musees.ts` (le musée réel posé sur le même continent : Musée du Louvre, Metropolitan Museum of Art, Musée du Palais (Cité interdite), Musée égyptien du Caire, MASP), et `musees.ts` lève une erreur explicite si un continent n'en a pas. Le champ `jeu` vaut « Le Bonneteau », « La Fusée », « Le XXIe Siècle », « Le Bluff » ou « Les Dés menteurs ». `exposition` est un texte provisoire d'une phrase.

- [x] **Étape 1 : écrire les tests**

```ts
// musees.test.ts
it('compte 5 musées sur 5 continents différents', () => expect(new Set(MUSEES.map(m => m.continent)).size).toBe(5));
it('retrouve un musée par slug et par continent', () => { /* museeParSlug('fusee')?.continent === 'amerique-nord' ; museeParSlug('x') === undefined */ });

// CasinoContext.test.tsx : un composant Sonde expose useCasino() via une ref, appels dans act()
it('démarre à SOLDE_DEPART et écrit chaque modification dans localStorage');
it('debiter refuse un montant supérieur au solde et ne modifie rien');
it('deux debiter(60) successifs avec 100 tokens : le second renvoie false', () => {
  act(() => { premier = casino.debiter(60); second = casino.debiter(60); });
  expect([premier, second]).toEqual([true, false]);
  expect(lireSauvegarde().solde).toBe(40);
});
it('crediter avec un jeu ajoute la manche datée et tronque à HISTORIQUE_MAX');
it('debloquerMusee débite le prix une seule fois et refuse un musée indisponible ou déjà débloqué');
// pour ces cas, simuler un musée disponible : vi.mock('../musees') ou passer par un musée à prix 0 rendu disponible
it('ajouterCartes ajoute les nouvelles cartes et renvoie les doublons', () => {
  // collection ['as-pique'] ; ajouterCartes(['as-pique', '2-coeur', '2-coeur']) → renvoie ['as-pique', '2-coeur'] ;
  // la collection devient ['as-pique', '2-coeur']
});
it('recommencer remet une sauvegarde neuve');
it('useCasino lève une erreur hors de CasinoProvider');
```

- [x] **Étape 2 : lancer les tests et vérifier qu'ils échouent**

Commande : `docker compose exec frontend npx vitest run src/casino`. Attendu : ÉCHEC.

- [x] **Étape 3 : écrire `musees.ts`, `CasinoContext.tsx` et `rendreAvecCasino.tsx`**

Algorithme imposé par la vigilance n° 3 : la sauvegarde courante vit dans un `useRef`. Chaque fonction calcule `suivante = f(ref.current)`, puis fait `ref.current = suivante`, `ecrireSauvegarde(suivante)` et `setSauvegarde(suivante)`. Jamais d'updater `setState(prev => …)` : `debiter` doit renvoyer son résultat de façon synchrone, et `StrictMode` rejoue les updaters. `crediter` horodate la manche avec `new Date().toISOString()`.

- [x] **Étape 4 : lancer les tests et vérifier qu'ils passent**

- [x] **Étape 5 : commit** `feat(casino): contexte casino (solde, musées, collection, historique)`

---

### Tâche 3 : barre du casino, panneau de musée et branchement dans le site

**Fichiers :**
- Créer `frontend/src/components/casino/BarreCasino.tsx` (+ `.test.tsx`)
- Créer `frontend/src/components/casino/PanneauMusee.tsx` (+ `.test.tsx`)
- Modifier `frontend/src/components/Layout.tsx` : englober `<main>` dans `<CasinoProvider>`
- Modifier `frontend/src/pages/Exploration.tsx` :
  - passer `onContinent={setChoisi}` à `<Planete>` : l'arrivée de l'aéroglisseur sur un continent ouvre son panneau, et `null` le ferme ;
  - le clic dans la liste continue de régler `choisi`, sans rien ajouter côté casino (pas d'appel à `allerVers`) ;
  - afficher, en haut à droite, `<BarreCasino />` puis, quand `choisi` est défini, `<PanneauMusee musee={museeDuContinent(choisi)} />` juste en dessous ; sur mobile, les deux en haut de l'écran
- Modifier `frontend/src/pages/Exploration.test.tsx` : la fonction `afficher` englobe le rendu dans `<CasinoProvider>`, et la fausse planète accepte `onContinent` (un bouton de test qui l'appelle avec `'europe'`, puis `null`)
- Modifier `frontend/src/pages/Confidentialite.tsx` : nouvelle section `<h2>Progression du casino</h2>` (texte du §4 de la spec)
- Test : `frontend/src/pages/Confidentialite.test.tsx` (vérifie le titre de la section et la mention de `localStorage`)

**Interfaces :**
- Consomme : `useCasino`, `Musee`, `PRIX_ENTREE_MUSEE`.
- Produit : `BarreCasino()`, qui affiche le solde (« 100 tokens ») et un bouton « Recommencer » en deux temps (« Recommencer » puis « Confirmer la remise à zéro »). Les plans 11, 14 et 15 y ajouteront leurs liens. Et `PanneauMusee({ musee }: { musee: Musee | undefined })`.

États de `PanneauMusee`, à rendre dans une `<section aria-label="Musée">` et non dans un `<aside>`, sinon le test existant `queryByRole('complementary')` casse :

| Situation | Affichage |
|---|---|
| `disponible: false` | nom, jeu, « Bientôt », pas de bouton |
| Débloqué | lien « Visiter » vers `/musees/<slug>` |
| Verrouillé, solde suffisant | bouton « Entrer (X tokens) » : `debloquerMusee`, puis `navigate('/musees/<slug>')` |
| Verrouillé, solde insuffisant | bouton désactivé et « Il te manque N tokens » |

- [ ] **Étape 1 : écrire les tests**

```ts
// PanneauMusee.test.tsx (rendreAvecCasino, musée construit dans le test avec disponible: true, prix 50 via PRIX_ENTREE_MUSEE.fusee)
it('affiche « Bientôt » pour un musée indisponible');
it('débloque le musée, débite le prix et navigue vers sa page');   // vérifier le solde 100 → 50 et l'URL
it('désactive « Entrer » et affiche le manque si le solde est insuffisant');   // solde 20 → « Il te manque 30 tokens »
it('propose « Visiter » pour un musée déjà débloqué');
// BarreCasino.test.tsx
it('affiche le solde et le remet à SOLDE_DEPART après confirmation');
// Exploration.test.tsx (ajout)
it('affiche le panneau du musée du continent choisi', () => { /* clic sur Europe → « Musée du Louvre » et « Bientôt » visibles */ });
it('ouvre le panneau quand l\'aéroglisseur arrive sur un continent', () => { /* fausse planète : onContinent('europe') → « Musée du Louvre » visible */ });
it('ferme le panneau quand l\'aéroglisseur quitte le continent', () => { /* onContinent(null) → plus de section « Musée » */ });
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent**
- [ ] **Étape 3 : implémenter les composants et les 4 modifications**
- [ ] **Étape 4 : vérifications complètes**

```bash
docker compose exec frontend npm run typecheck
docker compose exec frontend npm run test:ci
docker compose exec frontend npm run build
```

Attendu : les 3 commandes réussissent, la couverture reste ≥ 80 %, et les tests existants d'Exploration et du routeur restent verts.

- [ ] **Étape 5 : commit** `feat(casino): solde et musées sur la planète, politique de confidentialité`

---

## Recette manuelle

- [ ] `/exploration` affiche « 100 tokens ».
- [ ] Clic sur chaque continent dans la liste : le panneau montre le nom du musée (celui de la planète, par exemple « Musée du Louvre »), le nom du jeu et « Bientôt », sous la barre du casino, à droite. L'aéroglisseur ne bouge pas.
- [ ] Conduire l'aéroglisseur (ZQSD ou flèches) jusqu'à un continent : son panneau s'ouvre. Repartir en mer : le panneau se ferme.
- [ ] Fenêtre étroite (mode mobile des DevTools) : la barre et le panneau passent en haut, et la planète reste utilisable.
- [ ] Console : passer le solde à 42 (snippet du README), recharger : « 42 tokens ».
- [ ] Console : `localStorage.setItem('ctrlc-casino', '{oups')`, recharger : « 100 tokens », aucune erreur dans la console.
- [ ] « Recommencer » puis « Confirmer » : retour à 100.
- [ ] Navigation au clavier (Tab) : la liste des continents, le panneau et « Recommencer » sont atteignables, avec un focus visible.
- [ ] `/confidentialite` affiche la section « Progression du casino ».
