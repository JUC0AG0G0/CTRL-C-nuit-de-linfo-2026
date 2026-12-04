# Plan 08 : le Bluff, adaptation de l'IA et coach

> **Pour les agents :** sous-skill requis : superpowers:subagent-driven-development (recommandé) ou superpowers:executing-plans. Les étapes utilisent des cases à cocher (`- [ ]`).

**Objectif :** l'IA observe le joueur dans l'historique sauvegardé : elle bluffe davantage contre un joueur qui se couche trop, et cesse de bluffer contre un joueur qui suit tout. Toutes les 5 manches, le coach explique ce qu'elle a observé et ce qu'elle a changé.

**Architecture :** `bluff.adaptation.ts` calcule les statistiques du joueur, puis la `StrategieIa` adaptée (fonctions pures sur l'historique). `bluff.coach.ts` met ces chiffres en mots. `Bluff.tsx` utilise la stratégie adaptée et affiche le coach.

**Stack :** TypeScript pur, React 19.

**Spec :** `cgi-casino.md` §10.3 (« Adaptation » et « Coach »), §9.

**Branche :** `feat/casino-bluff-adaptation` · **Titre de la PR :** `feat(casino): IA adaptative et coach du Bluff`

## Contraintes

Voir `docs/casino/README.md`. Constantes ajoutées (défaut) : `BLUFF_ECHANTILLON_MIN = 10`, `BLUFF_SEUIL_COUCHE = 0.6`, `BLUFF_SEUIL_SUIVI = 0.8`, `BLUFF_BLUFF_MAX = 0.8`, `BLUFF_COACH_FREQUENCE = 5`.

Définitions (la spec ne les précise pas) :
- **Observation** = une manche où le joueur a dû répondre à une mise de l'IA. Elle se termine par `se-coucher` ou par `suivre`.
- **Taux de couche** = couches / observations ; **taux de suivi** = suivis / observations. Les seuils sont stricts (« plus de »).
- **Bluff du joueur** = le joueur mise avec le valet. **Occasion de bluff** = une manche où il avait le valet et pouvait miser (il ouvrait, ou l'IA a passé).
- « Toutes les 5 manches » se compte sur les manches de la visite (compteur du composant), pas avec la longueur de l'historique, qui plafonne à 50.

## Points de vigilance (couverts par les tests ci-dessous)

1. Historique modifié à la main (`decisions` absent, `actions: "x"`, une carte inconnue) : la manche est ignorée et rien ne plante.
2. 9 observations seulement : la stratégie reste celle de Nash, même si le joueur s'est couché 9 fois sur 9.
3. Un taux de couche d'exactement 0.6 : pas d'adaptation (le seuil est strict).
4. Aucune occasion de bluff : le message du coach ne parle pas de « 0 % de bluffs » (pas de division par zéro, pas de `NaN %`).
5. Le style de l'IA change en cours de visite : la nouvelle stratégie s'applique à la manche suivante, jamais au milieu d'une manche.

---

### Tâche 1 : statistiques et stratégie adaptée

**Fichiers :**
- Créer `frontend/src/casino/jeux/bluff/bluff.adaptation.ts` (+ `.test.ts`)
- Modifier `frontend/src/casino/economie.config.ts`

**Interfaces :**
- Consomme : `ResumeManche`, `DecisionsBluff`, `StrategieIa`, `STRATEGIE_NASH` (plan 07).
- Produit :

```ts
export function lireDecisionsBluff(manche: ResumeManche): DecisionsBluff | null;   // garde de type
export interface StatistiquesBluff { observations: number; couches: number; suivis: number;
  occasionsBluff: number; bluffs: number }
export function statistiquesJoueur(manches: readonly ResumeManche[]): StatistiquesBluff;
export type StyleIa = 'equilibre' | 'bluff-plus' | 'bluff-jamais';
export interface Adaptation { style: StyleIa; strategie: StrategieIa }
export function adapter(stats: StatistiquesBluff): Adaptation;
// observations < BLUFF_ECHANTILLON_MIN → equilibre / STRATEGIE_NASH
// couches / observations > BLUFF_SEUIL_COUCHE → bluff-plus / { BLUFF_BLUFF_MAX, BLUFF_BLUFF_MAX }
// suivis / observations > BLUFF_SEUIL_SUIVI → bluff-jamais / { 0, 0 } ; sinon equilibre
```

- [ ] **Étape 1 : écrire les tests** (une fabrique `manche(premier, actions, carteJoueur)` construit un `ResumeManche` valide)

```ts
it('compte une observation quand le joueur répond à une mise de l\'IA', () => {
  // [ia: miser, joueur: se-coucher], [joueur: passer, ia: miser, joueur: suivre], [joueur: passer, ia: passer]
  // → { observations: 2, couches: 1, suivis: 1 }
});
it('compte les bluffs du joueur avec le valet', () => {
  // valet, joueur ouvre et mise → occasion 1, bluff 1 ; valet, l'IA ouvre et mise → pas d'occasion
});
it('ignore les manches illisibles', () =>
  expect(statistiquesJoueur([{ mise: 5, gain: 0, decisions: 'x', termineeLe: '' }]).observations).toBe(0));
it('reste à l\'équilibre sous 10 observations', () =>
  expect(adapter({ observations: 9, couches: 9, suivis: 0, occasionsBluff: 0, bluffs: 0 }).style).toBe('equilibre'));
it('bluffe plus contre un joueur qui se couche plus de 60 % du temps', () =>
  expect(adapter({ observations: 10, couches: 7, suivis: 3, occasionsBluff: 0, bluffs: 0 }).strategie)
    .toEqual({ bluffPremier: 0.8, bluffSecond: 0.8 }));
it('reste à l\'équilibre à exactement 60 % de couches');
it('ne bluffe plus contre un joueur qui suit plus de 80 % du temps');
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent** : `docker compose exec frontend npx vitest run src/casino/jeux/bluff`
- [ ] **Étape 3 : implémenter**
- [ ] **Étape 4 : lancer les tests et vérifier qu'ils passent**
- [ ] **Étape 5 : commit** `feat(casino): l'IA du Bluff s'adapte au style du joueur`

---

### Tâche 2 : coach du Bluff et branchement dans le jeu

**Fichiers :**
- Créer `frontend/src/casino/jeux/bluff/bluff.coach.ts` (+ `.test.ts`)
- Modifier `frontend/src/casino/coach/messages.ts` : ajouter un bloc `MESSAGES_BLUFF` à la fin du fichier
- Modifier `frontend/src/casino/jeux/bluff/Bluff.tsx` (+ son test)

**Interfaces :**
- Consomme : `statistiquesJoueur`, `adapter`, `formater`, `pourcentage`.
- Produit : `export function coachBluff(stats: StatistiquesBluff, adaptation: Adaptation): MessageCoach;` (jamais `null` : le composant décide quand l'appeler).

Gabarits (`MESSAGES_BLUFF`). La phrase sur les bluffs du joueur n'est ajoutée que si `occasionsBluff > 0` :
- `observation` : « J'ai vu {observations} réponses à mes mises. Encore {reste} avant que j'adapte mon jeu au tien : en attendant, je joue l'équilibre de Kuhn. »
- `equilibre` : « Tu te couches {couche} du temps quand je mise. Je reste à l'équilibre : je bluffe avec le valet {alpha} du temps, ce qui rend tes choix indifférents à long terme. »
- `bluff-plus` : « Tu te couches {couche} du temps quand je mise, alors je bluffe plus : avec le valet, je mise maintenant {bluff} du temps. »
- `bluff-jamais` : « Tu suis {suivi} du temps quand je mise, alors je ne bluffe plus : quand je mise, j'ai la dame ou le roi. »
- `tes-bluffs` (ajouté à la fin) : « De ton côté, tu bluffes avec le valet {bluffs} du temps. »

Dans `Bluff.tsx` :
- au début de chaque manche, `adapter(statistiquesJoueur(historique.bluff ?? []))` donne la stratégie de la manche, mémorisée dans l'état de la manche (vigilance n° 5) ;
- une ligne « Style de l'IA : équilibre / bluffe plus / ne bluffe plus » ;
- après chaque manche terminée, incrémenter le compteur de la visite ; s'il est multiple de `BLUFF_COACH_FREQUENCE`, afficher `coachBluff(…)` dans `PanneauCoach`. Les statistiques prennent en compte la manche qui vient d'être créditée (relire l'historique après `crediter`, ou ajouter la manche à la main).

- [ ] **Étape 1 : écrire les tests**

```ts
it('annonce le nombre d\'observations restantes sous l\'échantillon minimal', () =>
  expect(coachBluff(stats(4, 4, 0), adapter(stats(4, 4, 0))).message).toContain('Encore 6'));
it('explique que l\'IA bluffe plus, chiffres à l\'appui', () => {
  // 10 observations, 8 couches → message contenant « 80 % » et code 'bluff-plus'
});
it('n\'ajoute pas la phrase sur les bluffs du joueur sans occasion', () =>
  expect(coachBluff(stats(10, 8, 2), …).message).not.toContain('tu bluffes'));
// Bluff.test.tsx (ajout)
it('l\'IA mise avec le valet à 0.5 contre un joueur qui se couche toujours', () => {
  // historique : 10 manches où le joueur s'est couché face à une mise ; IA premier, valet, hasardSequence([0.5]) → « L'IA mise »
});
it('affiche le coach après la 5e manche de la visite, pas avant');
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent**
- [ ] **Étape 3 : implémenter**
- [ ] **Étape 4 : vérifications complètes** : `typecheck`, `test:ci` et `build`, tout est vert.
- [ ] **Étape 5 : commit** `feat(casino): coach du Bluff (style du joueur et réaction de l'IA)`

---

## Recette manuelle

- [ ] Jouer 5 manches : le coach parle après la 5e (« Encore N avant que j'adapte mon jeu »).
- [ ] Se coucher systématiquement face aux mises de l'IA, pendant au moins 10 observations : « Style de l'IA : bluffe plus », et le coach cite le pourcentage de couches.
- [ ] Console : vider l'historique (`s.historique.bluff = []`), recharger, puis suivre systématiquement les mises pendant 10 observations : « Style de l'IA : ne bluffe plus ».
- [ ] Console : `s.historique.bluff = [{ decisions: 'x' }]`, recharger, jouer : aucune erreur.
- [ ] Recharger la page : le style de l'IA est conservé (il vient de l'historique sauvegardé).
