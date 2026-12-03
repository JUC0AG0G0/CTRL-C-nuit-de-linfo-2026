# Plan 04 : Blackjack, risque affiché et coach

> **Pour les agents :** sous-skill requis : superpowers:subagent-driven-development (recommandé) ou superpowers:executing-plans. Les étapes utilisent des cases à cocher (`- [ ]`).

**Objectif :** avant chaque décision, le joueur voit son risque de dépasser 21. Le coach commente ses choix en s'appuyant sur ce risque et sur la stratégie de base.

**Architecture :** `blackjack.risque.ts` calcule le risque, `blackjack.strategie.ts` contient la table de stratégie de base (des données) et `blackjack.coach.ts` choisit un message. `Blackjack.tsx` affiche le risque et `PanneauCoach`.

**Stack :** TypeScript pur et React 19.

**Spec :** `cgi-casino.md` §10.1 (« Risque affiché » et « IA / coach »), §9.

**Branche :** `feat/casino-blackjack-coach` · **Titre de la PR :** `feat(casino): risque et coach du blackjack`

## Contraintes

Voir `docs/casino/README.md`. Constante ajoutée à `economie.config.ts` : `BLACKJACK_SEUIL_ALERTE_RISQUE = 0.5` (défaut).

## Points de vigilance (couverts par les tests ci-dessous)

1. Le risque compte la carte cachée du croupier parmi les cartes inconnues, et ignore les cartes déjà visibles.
2. Main « soft » : l'as compte 1 dans le calcul, donc as + 6 affiche 0 %.
3. Avec 3 cartes ou plus, la stratégie ne propose jamais « doubler » : elle se rabat sur « tirer », sauf soft 18 → « rester ».
4. Un historique dont les `decisions` sont illisibles, modifiées à la main : le coach renvoie `null`, sans planter.
5. Plusieurs déclencheurs à la fois : la priorité est fixe (risque élevé, puis rester à 0 %, puis écart à la stratégie).

---

### Tâche 1 : risque et stratégie de base

**Fichiers :**
- Créer `frontend/src/casino/jeux/blackjack/blackjack.risque.ts` (+ `.test.ts`)
- Créer `frontend/src/casino/jeux/blackjack/blackjack.strategie.ts` (+ `.test.ts`)

**Interfaces :**
- Consomme : `EtatBlackjack`, `valeurMain` (plan 03), `Carte`.
- Produit :

```ts
export function risqueDepasser(etat: EtatBlackjack): number;   // dans [0, 1]
// inconnues = etat.paquet + etat.croupier[1] ; totalDur = total du joueur, chaque as compté 1 ;
// risque = |{ c ∈ inconnues : totalDur + valeurDure(c) > 21 }| / |inconnues|   (valeurDure : as 1, figures 10)
export type Conseil = 'tirer' | 'rester' | 'doubler';
export function strategieDeBase(main: readonly Carte[], carteCroupier: Carte): Conseil;
```

Table imposée (1 paquet, le croupier reste sur soft 17, sans split ; colonnes = carte visible du croupier, 2 à 10 puis as). `D` = doubler si la main a 2 cartes, sinon tirer ; `Ds` = doubler si 2 cartes, sinon rester.

| Main dure | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | A |
|---|---|---|---|---|---|---|---|---|---|---|
| ≤ 7 | T | T | T | T | T | T | T | T | T | T |
| 8 | T | T | T | D | D | T | T | T | T | T |
| 9 | D | D | D | D | D | T | T | T | T | T |
| 10 | D | D | D | D | D | D | D | D | T | T |
| 11 | D | D | D | D | D | D | D | D | D | D |
| 12 | T | T | R | R | R | T | T | T | T | T |
| 13 à 16 | R | R | R | R | R | T | T | T | T | T |
| ≥ 17 | R | R | R | R | R | R | R | R | R | R |

| Main soft | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | A |
|---|---|---|---|---|---|---|---|---|---|---|
| 12 (as + as) | T | T | T | T | T | T | T | T | T | T |
| 13 à 16 | T | T | D | D | D | T | T | T | T | T |
| 17 | D | D | D | D | D | T | T | T | T | T |
| 18 | R | Ds | Ds | Ds | Ds | R | R | T | T | R |
| 19 | R | R | R | R | Ds | R | R | R | R | R |
| ≥ 20 | R | R | R | R | R | R | R | R | R | R |

- [ ] **Étape 1 : écrire les tests**

```ts
it('compte la carte cachée du croupier parmi les inconnues', () => {
  // joueur 10 + 6 (16), croupier 5 + cachée ; risque = (inconnues de valeur ≥ 6) / (paquet.length + 1)
});
it('affiche 0 % pour as + 6', () => expect(risqueDepasser(etatAvecJoueur('as-pique', '6-coeur'))).toBe(0));
it('vaut 1 à 21 dur');
it.each([
  [['10-pique', '6-coeur'], '10-trefle', 'tirer'], [['10-pique', '6-coeur'], '6-trefle', 'rester'],
  [['6-pique', '5-coeur'], 'as-trefle', 'doubler'], [['as-pique', '7-coeur'], '9-trefle', 'tirer'],
  [['as-pique', '7-coeur'], '4-trefle', 'doubler'], [['as-pique', '7-coeur'], 'as-trefle', 'rester'],
  [['8-pique', '4-coeur'], '3-trefle', 'tirer'], [['as-pique', 'as-coeur'], '6-trefle', 'tirer'],
])('%j contre %s → %s', …);
it('avec 3 cartes, « doubler » devient « tirer », sauf soft 18 qui devient « rester »', () => {
  // ['2-pique', '3-coeur', '6-trefle'] (11) contre 6 → tirer ; ['as-pique', '3-coeur', '4-trefle'] (soft 18) contre 4 → rester
});
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent** : `docker compose exec frontend npx vitest run src/casino/jeux/blackjack`
- [ ] **Étape 3 : implémenter** : la table est un objet de données indexé par total et par carte du croupier (2 à 11), plutôt qu'une cascade de `if`.
- [ ] **Étape 4 : lancer les tests et vérifier qu'ils passent**
- [ ] **Étape 5 : commit** `feat(casino): risque de dépasser 21 et stratégie de base du blackjack`

---

### Tâche 2 : coach du blackjack et affichage

**Fichiers :**
- Créer `frontend/src/casino/jeux/blackjack/blackjack.coach.ts` (+ `.test.ts`)
- Modifier `frontend/src/casino/coach/messages.ts` : ajouter un bloc `MESSAGES_BLACKJACK` à la fin du fichier
- Modifier `frontend/src/casino/jeux/blackjack/Blackjack.tsx` (+ son test)
- Modifier `frontend/src/casino/economie.config.ts`

**Interfaces :**
- Consomme : `risqueDepasser`, `strategieDeBase`, `valeurMain`, `formater`, `pourcentage`, `nomCarte`.
- Produit :

```ts
export interface ContexteDecision { action: ActionBlackjack; main: readonly Carte[]; carteCroupier: Carte; risque: number }
export function coachBlackjack(decision: ContexteDecision): MessageCoach | null;
```

Gabarits (`MESSAGES_BLACKJACK`), avec les codes `risque-eleve`, `rester-sans-risque` et `hors-strategie` :
- « Tu as tiré à {total} avec {risque} de risque de dépasser 21. »
- « Tu es resté à {total} alors qu'aucune carte ne pouvait te faire dépasser 21 (risque {risque}). »
- « Avec {total} contre {croupier}, la stratégie optimale était de {conseil}, pas de {action}. »

Ordre de priorité : `risque-eleve` (si action `tirer` et `risque >= BLACKJACK_SEUIL_ALERTE_RISQUE`), puis `rester-sans-risque` (action `rester` et `risque === 0`), puis `hors-strategie` (si `strategieDeBase` diffère de l'action, `doubler` étant évalué comme `D`/`Ds`), sinon `null`.

Dans `Blackjack.tsx` : afficher « Risque de dépasser 21 si tu tires : X % » pendant `tour-joueur`. Dans chaque gestionnaire, calculer `coachBlackjack` **avant** d'appliquer l'action (pour connaître la main et le risque au moment du choix), puis passer le message à `PanneauCoach`. Le coach ne lit pas l'historique, la vigilance n° 4 ne s'applique donc pas ici : elle s'applique dès qu'un coach lit l'historique (plans 06, 08, 10).

- [ ] **Étape 1 : écrire les tests**

```ts
it('alerte quand on tire à 50 % de risque ou plus', () =>
  expect(coachBlackjack({ action: 'tirer', main: m('10-pique', '6-coeur'), carteCroupier: c('10-trefle'), risque: 0.62 })?.code).toBe('risque-eleve'));
it('signale qu\'on reste sans aucun risque');
it('cite la stratégie optimale', () => { /* rester à 16 contre 10 → message contenant « tirer » */ });
it('renvoie null pour une décision conforme et peu risquée');
it('donne la priorité au risque élevé sur l\'écart à la stratégie');
// Blackjack.test.tsx (ajout)
it('affiche le risque pendant le tour du joueur et un message du coach après une décision');
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent**
- [ ] **Étape 3 : implémenter**
- [ ] **Étape 4 : vérifications complètes** : `typecheck`, `test:ci` et `build`, tout est vert.
- [ ] **Étape 5 : commit** `feat(casino): coach du blackjack (risque et stratégie de base)`

---

## Recette manuelle

- [ ] Avec 16 contre un 10 : le risque affiché est d'environ 60 % ; « Tirer » déclenche le message « Tu as tiré à 16 avec … % de risque ».
- [ ] Avec as + 6 : le risque affiché est de 0 % ; « Rester » déclenche « aucune carte ne pouvait te faire dépasser 21 ».
- [ ] Rester à 12 contre un 2 : le message cite « la stratégie optimale était de tirer ».
- [ ] Le message du coach est lu par un lecteur d'écran (région `aria-live`, à vérifier dans l'arbre d'accessibilité des DevTools).
