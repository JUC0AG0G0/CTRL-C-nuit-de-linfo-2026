# Plan 06 : la Fusée, bot de référence, bilan et coach

> **Pour les agents :** sous-skill requis : superpowers:subagent-driven-development (recommandé) ou superpowers:executing-plans. Les étapes utilisent des cases à cocher (`- [ ]`).

**Objectif :** le joueur compare ses résultats à ceux d'un bot qui encaisse toujours à ×1.5, voit un bilan tous les 10 vols, et le coach repère la tentation de se refaire.

**Architecture :** `fusee.bilan.ts` contient les fonctions pures (gain du bot, courbes cumulées). `fusee.coach.ts` lit l'historique `fusee`, filtré par un garde de type. `Fusee.tsx` affiche le repère du bot, le bilan et le coach, et propose de choisir le visuel de la fusée parmi la collection.

**Stack :** TypeScript pur, React 19, SVG.

**Spec :** `cgi-casino.md` §10.2, points 1, 5, 6 et 7.

**Branche :** `feat/casino-fusee-bilan` · **Titre de la PR :** `feat(casino): bot de référence, bilan et coach de la Fusée`

## Contraintes

Voir `docs/casino/README.md`. Constantes ajoutées (défaut) : `FUSEE_CIBLE_BOT = 1.5`, `FUSEE_FENETRE_REFAIRE = 5`, `FUSEE_VOLS_BILAN = 10`.

**Interprétation à faire valider par l'équipe** (la spec dit seulement « si l'objectif d'encaissement moyen augmente après les pertes ») : sur les `FUSEE_FENETRE_REFAIRE` derniers vols, on compare les multiplicateurs encaissés **juste après une perte** à ceux encaissés **juste après un gain**. Le déclencheur `refaire` s'active si les deux groupes ne sont pas vides et que la moyenne après une perte est strictement supérieure. Un vol explosé n'a pas d'objectif connu : il compte comme une perte, mais pas comme un objectif.

## Points de vigilance (couverts par les tests ci-dessous)

1. Historique `fusee` modifié à la main (`decisions: "x"`, `explosion` manquant) : ces manches sont ignorées et le coach ne plante pas.
2. Moins de `FUSEE_VOLS_BILAN` vols : pas de bilan, sans erreur.
3. Le bot avec une explosion à exactement 1.5 : il perd (règle stricte `m < explosion`, comme le joueur).
4. Une carte de la collection choisie comme visuel, puis absente après « Recommencer » : retour au visuel par défaut.
5. Fenêtre de « refaire » avec seulement des gains ou seulement des pertes : pas de message.

---

### Tâche 1 : bot de référence, bilan et coach (logique pure)

**Fichiers :**
- Créer `frontend/src/casino/jeux/fusee/fusee.bilan.ts` (+ `.test.ts`)
- Créer `frontend/src/casino/jeux/fusee/fusee.coach.ts` (+ `.test.ts`)
- Modifier `frontend/src/casino/coach/messages.ts` : ajouter un bloc `MESSAGES_FUSEE` à la fin du fichier
- Modifier `frontend/src/casino/economie.config.ts`

**Interfaces :**
- Consomme : `ResumeManche`, `DecisionsFusee` (plan 05), `formater`, `pourcentage`.
- Produit :

```ts
// fusee.bilan.ts
export function lireDecisionsFusee(manche: ResumeManche): DecisionsFusee | null;  // garde de type
export function gainBot(mise: number, explosion: number): number;  // FUSEE_CIBLE_BOT < explosion ? floor(mise × 1.5) : 0
export interface PointBilan { vol: number; joueur: number; bot: number }   // soldes cumulés (gain − mise) depuis 0
export function courbesBilan(manches: readonly ResumeManche[]): PointBilan[];   // ignore les manches illisibles
// fusee.coach.ts
export function coachRefaire(manches: readonly ResumeManche[]): MessageCoach | null;
export function coachEsperance(nbVols: number): MessageCoach | null;   // tous les FUSEE_VOLS_BILAN vols
```

Gabarits (`MESSAGES_FUSEE`) :
- `refaire` : « Après une perte, tu vises en moyenne ×{apresPerte}, contre ×{apresGain} après un gain. Viser plus haut pour te refaire ne change rien : chaque vol est indépendant. »
- `esperance` : « Quel que soit ton objectif, tu as {chance} de chances d'atteindre ×m (0,99 / m) : l'espérance reste de −1 % par vol. Sur tes {n} derniers vols : {joueur} tokens, contre {bot} pour le bot. »

- [ ] **Étape 1 : écrire les tests**

```ts
it('gainBot : encaisse ×1.5 si l\'explosion est au-dessus, perd sinon', () => {
  expect(gainBot(10, 2)).toBe(15); expect(gainBot(10, 1.5)).toBe(0);
});
it('courbesBilan cumule les gains nets du joueur et du bot sur les mêmes vols', () => {
  // vols (mise 10) : explosion 2 encaissé 1.8 (gain 18) ; explosion 1.2 explosé (gain 0)
  // → [{vol:1, joueur:8, bot:5}, {vol:2, joueur:-2, bot:-5}]
});
it('ignore les manches illisibles');
it('détecte la tentation de se refaire', () => {
  // gain à ×1.5, perte, encaisse ×3, gain à ×1.5, perte, encaisse ×4 → code 'refaire'
});
it('ne dit rien si la fenêtre ne contient que des gains');
it('coachEsperance parle tous les 10 vols seulement', () => {
  expect(coachEsperance(9)).toBeNull(); expect(coachEsperance(10)?.code).toBe('esperance');
});
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent** : `docker compose exec frontend npx vitest run src/casino/jeux/fusee`
- [ ] **Étape 3 : implémenter**
- [ ] **Étape 4 : lancer les tests et vérifier qu'ils passent**
- [ ] **Étape 5 : commit** `feat(casino): bot de référence et coach de la Fusée`

---

### Tâche 2 : affichage du bot, du bilan, du coach et du visuel

**Fichiers :**
- Modifier `frontend/src/casino/jeux/fusee/Fusee.tsx` (+ son test)
- Créer `frontend/src/casino/jeux/fusee/BilanFusee.tsx` (+ `.test.tsx`) : deux polylignes SVG (joueur et bot), une légende textuelle et un `<table>` caché visuellement (`sr-only`) qui reprend les valeurs, pour les lecteurs d'écran

**Interfaces :**
- Consomme : `courbesBilan`, `coachRefaire`, `coachEsperance`, `useCasino().historique.fusee` et `collection`, le composant `Carte`.
- Produit : `BilanFusee({ points }: { points: PointBilan[] })`.

Dans `Fusee.tsx` :
- une ligne horizontale « bot ×1.5 » sur la courbe du vol ;
- après chaque vol, `coachRefaire(historique)`, puis `coachEsperance(nbVols)` en second ;
- quand `nbVols % FUSEE_VOLS_BILAN === 0`, le bilan des 10 derniers vols. `nbVols` compte les vols de la visite (un `useState` du composant), et **pas** `historique.fusee.length` : l'historique plafonne à `HISTORIQUE_MAX = 50`, sa longueur cesse donc d'augmenter, et le bilan s'afficherait à chaque vol ;
- le bouton « Règles » (`BoutonRegles`) reste en haut du panneau ; ajouter au besoin une étape sur le repère du bot dans `REGLES_JEUX.fusee` ;
- avant le décollage, un `<select>` « Visuel de la fusée » : « Fusée par défaut », puis les cartes de `collection`. Si la carte choisie n'est plus dans la collection, retour à « Fusée par défaut ».

- [ ] **Étape 1 : écrire les tests**

```ts
it('affiche le repère du bot pendant le vol');
it('affiche le bilan après le 10e vol de la visite, pas au 11e', () => {
  /* historique pré-rempli de 50 vols (plafond atteint) : jouer 10 vols → bilan ; un 11e → plus de bilan */
});
it('affiche le message « refaire » quand l\'historique le justifie');
it('propose les cartes de la collection comme visuel, avec un défaut si la collection est vide');
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent**
- [ ] **Étape 3 : implémenter**
- [ ] **Étape 4 : vérifications complètes** : `typecheck`, `test:ci` et `build`, tout est vert.
- [ ] **Étape 5 : commit** `feat(casino): bilan tous les 10 vols et visuel de la Fusée`

---

## Recette manuelle

- [ ] Pendant un vol, une ligne « bot ×1.5 » est visible sur la courbe.
- [ ] Après le 10e vol, le bilan affiche deux courbes (joueur et bot) et le message sur l'espérance de −1 %.
- [ ] Encaisser bas après les gains, et de plus en plus haut après les pertes : le message « te refaire » apparaît.
- [ ] Console : `s.historique.fusee = [{ decisions: 'x' }]`, recharger, jouer un vol : aucune erreur.
- [ ] Collection vide : le sélecteur ne propose que « Fusée par défaut ».
