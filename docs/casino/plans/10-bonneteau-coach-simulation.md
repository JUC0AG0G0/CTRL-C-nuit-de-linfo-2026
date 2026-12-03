# Plan 10 : le Bonneteau, coach et simulation de 1 000 parties

> **Pour les agents :** sous-skill requis : superpowers:subagent-driven-development (recommandé) ou superpowers:executing-plans. Les étapes utilisent des cases à cocher (`- [ ]`).

**Objectif :** le coach montre au joueur ses taux de victoire en gardant et en changeant, l'alerte s'il garde 4 fois de suite, et un bouton simule 1 000 parties pour afficher l'histogramme garder / changer.

**Architecture :** `bonneteau.coach.ts` lit l'historique `bonneteau` (avec un garde de type) et produit les messages. `bonneteau.simulation.ts` rejoue des parties avec les **vraies règles** du plan 09 : la simulation prouve donc aussi que la révélation est correcte. `HistogrammeBonneteau.tsx` dessine deux barres SVG.

**Stack :** TypeScript pur, React 19, SVG.

**Spec :** `cgi-casino.md` §10.4, point 7, et §9.

**Branche :** `feat/casino-bonneteau-coach` · **Titre de la PR :** `feat(casino): coach et simulation du Bonneteau`

## Contraintes

Voir `docs/casino/README.md`. Constantes ajoutées (défaut) : `BONNETEAU_COACH_FREQUENCE = 5`, `BONNETEAU_GARDES_ALERTE = 4`, `BONNETEAU_SIMULATIONS = 1000`.

« Toutes les 5 manches » se compte sur les manches de la visite (compteur du composant), pas avec la longueur de l'historique, qui plafonne à 50.

## Points de vigilance (couverts par les tests ci-dessous)

1. Historique modifié à la main (`decisions: null`, `decision: 'peut-etre'`) : la manche est ignorée et rien ne plante.
2. Aucune partie en gardant (ou en changeant) : le taux s'affiche « pas encore joué », jamais `NaN %`.
3. L'alerte « 4 fois de suite » ne regarde que les 4 **dernières** manches lisibles : garder, garder, garder, changer, garder ne déclenche rien.
4. Un double clic sur « Simuler 1 000 parties » : le résultat est simplement recalculé, il ne s'additionne pas au précédent.
5. La simulation n'utilise que `placer`, `choisir` et `decider` : pas de raccourci du genre « changer gagne si choix ≠ position ».

---

### Tâche 1 : coach et simulation (logique pure)

**Fichiers :**
- Créer `frontend/src/casino/jeux/bonneteau/bonneteau.coach.ts` (+ `.test.ts`)
- Créer `frontend/src/casino/jeux/bonneteau/bonneteau.simulation.ts` (+ `.test.ts`)
- Modifier `frontend/src/casino/coach/messages.ts` : ajouter un bloc `MESSAGES_BONNETEAU` à la fin du fichier
- Modifier `frontend/src/casino/economie.config.ts`

**Interfaces :**
- Consomme : `ResumeManche`, `DecisionsBonneteau`, `placer`, `choisir`, `decider` (plan 09), `Hasard`, `formater`, `pourcentage`.
- Produit :

```ts
// bonneteau.coach.ts
export function lireDecisionsBonneteau(manche: ResumeManche): DecisionsBonneteau | null;   // garde de type
export interface Taux { parties: number; victoires: number }
export function tauxVictoire(manches: readonly ResumeManche[]): Record<ChoixFinal, Taux>;
export function coachGardeRepetee(manches: readonly ResumeManche[]): MessageCoach | null;   // après chaque manche
export function coachBilan(manches: readonly ResumeManche[]): MessageCoach;                 // toutes les 5 manches
// bonneteau.simulation.ts
export interface ResultatSimulation { parties: number; victoiresGarder: number; victoiresChanger: number }
export function simuler(parties: number, hasard: Hasard): ResultatSimulation;
// pour chaque partie : placer, choisir un gobelet avec hasard.entier(3), puis decider 'garder' ET 'changer' sur le même état
```

Gabarits (`MESSAGES_BONNETEAU`) :
- `garde-repetee` : « Tu as gardé ton gobelet {n} fois de suite. Garder ne gagne qu'une fois sur 3 : ton premier choix avait 1 chance sur 3, et la révélation n'y change rien. »
- `bilan` : « En changeant : {changer}. En gardant : {garder}. Pourquoi changer gagne 2 fois sur 3 : ton premier choix est faux 2 fois sur 3, et dans ce cas le jeu soulève l'autre gobelet vide, donc changer tombe forcément sur la carte. »
- un taux s'écrit « 4 victoires sur 6 (67 %) », ou « pas encore joué ».

- [ ] **Étape 1 : écrire les tests**

```ts
it('calcule les taux de victoire en gardant et en changeant', () => {
  // changer gagné, changer perdu, garder perdu → { changer: { parties: 2, victoires: 1 }, garder: { parties: 1, victoires: 0 } }
});
it('ignore les manches illisibles');
it('alerte après 4 « garder » de suite', () => expect(coachGardeRepetee(gardes(4))?.code).toBe('garde-repetee'));
it('ne dit rien si un « changer » coupe la série', () => expect(coachGardeRepetee([...gardes(3), changer, garde])).toBeNull());
it('écrit « pas encore joué » sans partie en gardant', () => expect(coachBilan([changer]).message).toContain('pas encore joué'));
it('la simulation donne environ 2/3 en changeant et 1/3 en gardant', () => {
  const r = simuler(3000, hasardCrypto);
  expect(r.victoiresChanger / 3000).toBeGreaterThan(0.63); expect(r.victoiresGarder / 3000).toBeLessThan(0.37);
  expect(r.victoiresGarder + r.victoiresChanger).toBe(3000);   // exactement une des deux stratégies gagne
});
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent** : `docker compose exec frontend npx vitest run src/casino/jeux/bonneteau`
- [ ] **Étape 3 : implémenter**
- [ ] **Étape 4 : lancer les tests et vérifier qu'ils passent**
- [ ] **Étape 5 : commit** `feat(casino): coach et simulation du Bonneteau`

---

### Tâche 2 : histogramme et branchement dans le jeu

**Fichiers :**
- Créer `frontend/src/casino/jeux/bonneteau/HistogrammeBonneteau.tsx` (+ `.test.tsx`)
- Modifier `frontend/src/casino/jeux/bonneteau/Bonneteau.tsx` (+ son test)

**Interfaces :**
- Consomme : `simuler`, `coachGardeRepetee`, `coachBilan`, `PanneauCoach`, `useCasino().historique.bonneteau`.
- Produit : `HistogrammeBonneteau({ resultat }: { resultat: ResultatSimulation })` : deux barres SVG (« Garder », « Changer ») avec leur nombre de victoires et leur pourcentage écrits en clair. `<figure>` + `<figcaption>` « 1 000 parties simulées ». Les couleurs ne sont pas le seul moyen de distinguer les barres.

Dans `Bonneteau.tsx` :
- après chaque manche, `coachGardeRepetee` ; tous les `BONNETEAU_COACH_FREQUENCE` manches de la visite, `coachBilan` (l'alerte a la priorité si les deux tombent ensemble) ;
- un bouton « Simuler 1 000 parties », toujours disponible et gratuit : `simuler(BONNETEAU_SIMULATIONS, hasardCrypto)` dans le gestionnaire, puis affichage de l'histogramme (qui remplace le précédent).

- [ ] **Étape 1 : écrire les tests**

```ts
it('HistogrammeBonneteau écrit les deux résultats en texte', () => {
  // { parties: 1000, victoiresGarder: 334, victoiresChanger: 666 } → « 334 » et « 67 % » visibles
});
it('affiche l\'histogramme après « Simuler 1 000 parties », et le remplace au second clic');
it('affiche l\'alerte après 4 « garder » de suite');
it('affiche le bilan après la 5e manche de la visite');
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent**
- [ ] **Étape 3 : implémenter**
- [ ] **Étape 4 : vérifications complètes** : `typecheck`, `test:ci` et `build`, tout est vert.
- [ ] **Étape 5 : commit** `feat(casino): histogramme de simulation et coach dans le Bonneteau`

---

## Recette manuelle

- [ ] « Simuler 1 000 parties » : deux barres, environ 333 en gardant et 667 en changeant. Un second clic donne des chiffres légèrement différents, sans les additionner.
- [ ] Garder 4 fois de suite : l'alerte « Garder ne gagne qu'une fois sur 3 » apparaît.
- [ ] Après 5 manches : le bilan avec les deux taux et l'explication.
- [ ] Console : `s.historique.bonneteau = [{ decisions: null }]`, recharger, jouer : aucune erreur.
