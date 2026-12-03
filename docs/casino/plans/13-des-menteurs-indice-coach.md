# Plan 13 : les Dés menteurs, indice payant et coach

> **Pour les agents :** sous-skill requis : superpowers:subagent-driven-development (recommandé) ou superpowers:executing-plans. Les étapes utilisent des cases à cocher (`- [ ]`).

**Objectif :** le joueur peut payer 1 token pour connaître la probabilité que l'annonce de l'IA soit vraie, et le coach le prévient quand il accuse une annonce probable ou quand il fait une annonce improbable.

**Architecture :** tout repose sur `probaAnnonceVraie` (plan 12), calculée du point de vue du joueur : n = dés de l'IA, k = dés du joueur montrant la valeur. `des.coach.ts` transforme cette probabilité en messages. `DesMenteurs.tsx` gère le paiement de l'indice et affiche le coach.

**Stack :** TypeScript pur, React 19.

**Spec :** `cgi-casino.md` §10.5 (« Indice payant » et « Coach »), §9.

**Branche :** `feat/casino-des-menteurs-coach` · **Titre de la PR :** `feat(casino): indice payant et coach des Dés menteurs`

## Contraintes

Voir `docs/casino/README.md`. Constantes ajoutées (défaut) : `DES_PRIX_INDICE = 1`, `DES_SEUIL_COACH_ACCUSATION = 0.6`, `DES_SEUIL_COACH_ANNONCE = 0.3`.

Décisions propres à ce plan :
- L'indice porte sur **l'annonce en cours de l'IA**. Il se paie une fois par annonce : tant que l'annonce ne change pas, la probabilité reste affichée sans nouveau paiement.
- Le coach ne lit pas l'historique : il réagit à l'action qui vient d'être jouée, avec les dés **d'avant la révélation**.
- Seuils : accusation si P ≥ 0.6 (inclus), annonce si P < 0.3 (strict), comme dans la spec.

## Points de vigilance (couverts par les tests ci-dessous)

1. Double clic sur « Indice » : un seul débit de 1 token.
2. Nouvelle annonce de l'IA : l'ancienne probabilité disparaît, et l'indice redevient payant.
3. Solde de 0, aucune annonce de l'IA, ou annonce faite par le joueur : le bouton « Indice » est désactivé, avec la raison visible.
4. q − k ≤ 0 : l'indice affiche « 100 % », jamais une valeur au-delà ni `NaN %`.
5. Le coach d'accusation calcule P avec les dés d'avant l'accusation : `accuser` retire un dé, et un calcul fait après coup donnerait un autre chiffre.

---

### Tâche 1 : coach des Dés menteurs

**Fichiers :**
- Créer `frontend/src/casino/jeux/des-menteurs/des.coach.ts` (+ `.test.ts`)
- Modifier `frontend/src/casino/coach/messages.ts` : ajouter un bloc `MESSAGES_DES` à la fin du fichier
- Modifier `frontend/src/casino/economie.config.ts`

**Interfaces :**
- Consomme : `Annonce`, `probaAnnonceVraie` (plan 12), `formater`, `pourcentage`.
- Produit :

```ts
export function coachAccusation(annonce: Annonce, desJoueur: readonly number[], nbDesIa: number): MessageCoach | null;
// P ≥ DES_SEUIL_COACH_ACCUSATION → message, sinon null
export function coachAnnonce(annonce: Annonce, desJoueur: readonly number[], nbDesIa: number): MessageCoach | null;
// P < DES_SEUIL_COACH_ANNONCE → message, sinon null
```

Gabarits (`MESSAGES_DES`) :
- `accusation-probable` : « Tu as crié « Menteur ! » alors que l'annonce avait {proba} de chances d'être vraie. Tu avais déjà {k} dé(s) montrant {valeur}, et l'IA avait encore {n} dés cachés. »
- `annonce-improbable` : « Ton annonce n'avait que {proba} de chances d'être vraie, vu tes dés : il fallait que l'IA ait au moins {manque} dés montrant {valeur} sur {n}. »

- [ ] **Étape 1 : écrire les tests** (dés du joueur [3, 3, 1, 5, 6], IA à 5 dés)

```ts
it('prévient quand le joueur accuse une annonce probable', () => {
  // annonce (3, 3) : k = 2, manque 1 → P ≈ 0.598 < 0.6 → null
  // annonce (2, 3) : k = 2, manque 0 → P = 1 → code 'accusation-probable', message contenant « 100 % »
});
it('accepte une probabilité d\'exactement 0.6 pour l\'accusation', () => { /* vi.mock de probaAnnonceVraie → 0.6 → message */ });
it('prévient quand le joueur fait une annonce improbable', () => {
  // annonce (4, 3) : manque 2 → P ≈ 0.196 → code 'annonce-improbable', « 20 % »
});
it('ne dit rien pour une annonce à exactement 0.3', () => { /* mock → 0.3 → null */ });
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent** : `docker compose exec frontend npx vitest run src/casino/jeux/des-menteurs`
- [ ] **Étape 3 : implémenter**
- [ ] **Étape 4 : lancer les tests et vérifier qu'ils passent**
- [ ] **Étape 5 : commit** `feat(casino): coach des Dés menteurs (accusations et annonces risquées)`

---

### Tâche 2 : indice payant et coach dans le jeu

**Fichiers :**
- Modifier `frontend/src/casino/jeux/des-menteurs/DesMenteurs.tsx` (+ son test)

**Interfaces :**
- Consomme : `debiter`, `probaAnnonceVraie`, `coachAccusation`, `coachAnnonce`, `PanneauCoach`, `pourcentage`.
- Produit : rien de nouveau pour les autres plans.

Dans `DesMenteurs.tsx` :
- un bouton « Indice (1 token) » ; l'annonce pour laquelle l'indice est payé est mémorisée dans l'état lu par `useEtatJeu` (`indicePour: Annonce | null`). Au clic : si `indicePour` correspond déjà à l'annonce en cours, ne rien faire ; sinon `debiter(DES_PRIX_INDICE)`, et en cas de succès, mémoriser l'annonce ;
- l'indice affiché : « Probabilité que l'annonce soit vraie, vu tes dés : 60 % », dans une zone `aria-live="polite"` ;
- avant d'appeler `accuser` pour le joueur : `coachAccusation(etat.annonce, etat.desJoueur, etat.desIa.length)` ; après l'annonce du joueur : `coachAnnonce(…)`. Le message reste affiché jusqu'à la prochaine action du joueur.

- [ ] **Étape 1 : écrire les tests**

```ts
it('l\'indice débite 1 token et affiche la probabilité');
it('un double clic sur « Indice » ne débite qu\'une fois');
it('une nouvelle annonce de l\'IA efface l\'indice, qui redevient payant');
it('désactive l\'indice sans annonce de l\'IA, ou avec un solde de 0');
it('affiche « 100 % » quand le joueur a déjà assez de dés', () => { /* annonce (2, 3), dés du joueur [3, 3, …] */ });
it('le coach prévient après une accusation d\'une annonce probable');
it('le coach prévient après une annonce improbable du joueur');
```

- [ ] **Étape 2 : lancer les tests et vérifier qu'ils échouent**
- [ ] **Étape 3 : implémenter**
- [ ] **Étape 4 : vérifications complètes** : `typecheck`, `test:ci` et `build`, tout est vert.
- [ ] **Étape 5 : commit** `feat(casino): indice payant et coach dans les Dés menteurs`

---

## Recette manuelle

- [ ] Face à une annonce de l'IA : « Indice (1 token) » débite 1 token et affiche une probabilité. Un second clic ne débite rien.
- [ ] Surenchérir, laisser l'IA répondre : l'indice précédent disparaît, et le bouton redevient payant.
- [ ] Vérifier un indice à la main : avec 2 dés montrant 3 face à « au moins 3 dés montrent 3 », l'IA ayant 5 dés, l'indice affiche 60 %.
- [ ] Crier « Menteur ! » sur une annonce couverte par ses propres dés : le coach affiche 100 %.
- [ ] Annoncer « au moins 5 dés montrent 6 » sans aucun 6 : le coach signale une annonce improbable.
- [ ] Console : solde à 10, recharger, miser 10 (le solde tombe à 0) : face à une annonce de l'IA, « Indice » est désactivé et la raison est affichée.
