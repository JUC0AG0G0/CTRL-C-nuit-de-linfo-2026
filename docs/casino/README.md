# Casino : feuille de route

Ce dossier rassemble tout ce qui concerne le défi casino. Le `README.md` à la racine du dépôt ne change pas.

| Document | Rôle |
|---|---|
| [`cgi-casino.md`](cgi-casino.md) | Spécification : règles des jeux, économie, architecture. **Elle fait foi**, sauf pour les décisions listées plus bas. |
| `Défi casino — Les jeux et les concepts expliqués.pdf` | Présentation des jeux pour un public non technique. |
| [`plans/`](plans/) | Un plan par pull request, à réaliser dans l'ordre. |

## État actuel (à lire avant les décisions ci-dessous)

Les décisions et les plans racontent comment le casino a été construit. Depuis :

- la planète est sur `/` (`/exploration` redirige vers `/`), et un jeu non débloqué renvoie vers `/` ;
- l'aéroglisseur n'a pas été intégré : on ouvre la fiche d'un musée depuis la liste des continents ou en cliquant sur la planète ;
- dans la fiche, le jeu se présente sous « Le jeu du musée » avec les boutons « Jouer (gratuit) », « Débloquer le jeu (N tokens) » puis « Jouer » ; « Visiter le musée en 3D » mène à l'intérieur 3D, distinct du jeu ;
- la page `/musees/:slug` reste en 2D : son titre est le nom du jeu, et le nom du musée vient en sous-titre ;
- la barre du casino propose « Boutique », « Regagner des tokens » (secours) et « Remettre à zéro ».

## Décisions qui complètent la spec

1. **Les musées se visitent sur la planète 3D.** La page `/exploration` (déjà sur `main`, three.js brut) affiche 5 continents, et chaque continent accueille un musée. On ne crée donc pas de page de liste `/musees` (contrairement aux §7 et §11). Quand on choisit un continent, un panneau présente son musée : nom, prix, bouton « Entrer », mention « Bientôt »… La page `/musees/:slug` reste, et un musée non débloqué renvoie vers `/exploration`.
2. **Attribution des continents (défaut)**, modifiable dans `casino/musees.ts` : bonneteau → `europe`, fusée → `amerique-nord`, blackjack → `asie`, bluff → `afrique`, dés menteurs → `amerique-sud`. Le nom de chaque musée du casino est celui du musée réel de la planète sur ce continent (`components/planete/musees.ts`) : on ne le recopie pas, on le lit.
3. **Marqueurs 3D des musées sur la planète : hors de ces plans.** Ce travail appartient à l'équipe 3D (`components/planete/`). Le casino lui fournit `museeDuContinent(id)`. L'intégration avec la branche de l'aéroglisseur est décrite dans « Coordination avec la branche 3D » ci-dessous.
4. **Le socle passe en deux PR** (plans 01 et 02) au lieu d'une (§12). Les deux sont mergées avant le premier jeu.
5. **Chaque jeu passe en deux PR** : une version « jouable », puis le coach et l'IA avancée. Le jeu est `disponible: true` dès la première, pour pouvoir le recetter à la main. Il n'est « fini » au sens de la §13 qu'après la seconde.
6. **Les gains sont arrondis à l'entier inférieur** (`Math.floor`) : un blackjack naturel sur une mise de 5 rapporte `Math.floor(12.5) = 12`.
7. **Pas de lien dans `Layout.tsx`** : `Layout` n'est pas une barre de navigation, il se contente d'englober le site avec `CasinoProvider`. On accède au casino par la planète, et une `BarreCasino` (solde, collection, boutique, secours) s'affiche sur `/exploration` et sur les pages du casino.
8. **À terme, on entre physiquement dans le musée en 3D.** « Entrer » lancera une animation qui fait entrer le visiteur dans une salle 3D, où le jeu est une table avec un croupier, des cartes, des gobelets… Cette salle n'est pas encore codée et appartient à l'équipe 3D. **On commence par une version basique** : `/musees/:slug` est une page 2D qui affiche le jeu avec des composants HTML simples. Pour que la salle 3D puisse remplacer cette page sans réécrire les jeux :
   - `/musees/:slug` reste le point d'entrée unique d'un musée : la planète y mène et le garde de déblocage y vit. Plus tard, cette page affichera la salle 3D à la place de la mise en page 2D, sans changer d'URL ;
   - chaque jeu est découpé en trois couches (voir « Contraintes valables pour tous les plans ») : les règles pures, un hook contrôleur `use<Jeu>`, et une vue 2D. La table 3D sera une deuxième vue branchée sur le même hook.

## Coordination avec la branche 3D

La branche `feature/exploration-3d-reprise` (l'aéroglisseur qui roule sur la planète) modifie aussi `Planete.tsx` et `Exploration.tsx`. Décisions prises avec l'équipe :

1. **Le casino n'attend plus la 3D.** La branche de l'aéroglisseur n'étant pas encore sur `main`, le plan 01 s'est branché sur ce qui existe : la fiche du musée (`FicheMusee`), ouverte par un clic dans la liste ou sur la planète, affiche le jeu du casino.
2. **Deux façons d'ouvrir le panneau d'un musée**, qui alimentent le même état `choisi` de `Exploration.tsx` :
   - l'aéroglisseur arrive sur un continent : `Planete` appelle `onContinent(id)` ;
   - le joueur clique sur un continent dans la liste `<nav aria-label="Continents">`.
3. **Le clic dans la liste n'ouvre que le panneau** : il ne déplace pas l'aéroglisseur. Le casino n'a donc pas besoin de `allerVers`.
4. **Quand l'aéroglisseur quitte un continent** (`onContinent(null)`), le panneau se ferme.
5. **Emplacement** : `BarreCasino` en haut à droite ; `PanneauMusee` dans la fiche du musée, sous sa présentation (la fiche occupe déjà la droite de l'écran).

**Ce que l'équipe 3D fournit plus tard, sans bloquer le casino :**

- une prop facultative sur `Planete` : `onContinent?: (id: ContinentId | null) => void`, appelée seulement quand le continent sous l'aéroglisseur **change** (pas à chaque image) ;
- les marqueurs 3D des musées, placés grâce à `museeDuContinent(id)`.

## Ordre des plans

Un plan = une branche `feat/casino-<sujet>` = une PR. Un plan représente 30 à 60 min de travail (Heijunka, voir `AGENTS.md`).

| # | Plan | Dépend de | Ce qu'on peut tester à la main après le merge |
|---|---|---|---|
| 00 | PR `docs(casino): spécification et plans d'implémentation` (ce dossier) | - | - |
| 01 | [Sauvegarde, solde et musées sur la planète](plans/01-socle-sauvegarde-musees.md) | 00 et la branche 3D | Solde affiché, sauvegarde conservée, panneau de musée par continent |
| 02 | [Briques communes des jeux et page d'un musée](plans/02-socle-briques-jeu.md) | 01 | `/musees/:slug` : redirection et exposition |
| 03 | [Blackjack jouable](plans/03-blackjack-jouable.md) | 02 | Une main complète, solde mis à jour |
| 04 | [Blackjack : risque et coach](plans/04-blackjack-risque-coach.md) | 03 | Risque affiché, messages du coach |
| 05 | [Fusée : le vol](plans/05-fusee-vol.md) | 02 | Décoller, encaisser, exploser |
| 06 | [Fusée : bot, bilan et coach](plans/06-fusee-bot-bilan-coach.md) | 05 | Bilan après 10 vols, message « te refaire » |
| 07 | [Bluff jouable](plans/07-bluff-jeu.md) | 02 | Les 5 séquences, carte de l'IA révélée |
| 08 | [Bluff : adaptation et coach](plans/08-bluff-adaptation-coach.md) | 07 | L'IA bluffe davantage contre un joueur qui se couche |
| 09 | [Bonneteau jouable](plans/09-bonneteau-jeu.md) | 02 | Garder ou changer ; le Blackjack passe à 100 |
| 10 | [Bonneteau : coach et simulation](plans/10-bonneteau-coach-simulation.md) | 09 | Histogramme de 1 000 parties |
| 11 | [Mini-jeu de secours](plans/11-secours.md) | 02 | Plus haut ou plus bas, plafond à 20 |
| 12 | [Dés menteurs jouables](plans/12-des-menteurs-jeu.md) | 02 | Une partie complète contre l'IA |
| 13 | [Dés menteurs : indice et coach](plans/13-des-menteurs-indice-coach.md) | 12 | Indice payant, messages du coach |
| 14 | [Boutique et boosters](plans/14-boutique-boosters.md) | 02 | Acheter et ouvrir un booster |
| 15 | [Collection](plans/15-collection.md) | 14 | Les 52 cartes et le nombre de boosters restants |

Une fois le 02 mergé, les blocs `03-04`, `05-06`, `07-08`, `09-10`, `11`, `12-13` et `14-15` peuvent avancer en parallèle : une personne (ou un agent) par bloc. Le §12 de la spec donne les priorités : Blackjack, puis Fusée, puis Bluff, puis le reste.

**Fichiers partagés, sources de conflits faciles à résoudre :** `economie.config.ts`, `coach/messages.ts`, `musees.ts`, `jeux/index.ts`, `router.tsx`. Chaque plan **ajoute un bloc à la fin** de ces fichiers et ne modifie jamais celui d'un autre jeu.

## Contraintes valables pour tous les plans

- Tout le casino tourne dans le front. Pas de module `casino` dans `backend/`, et aucune donnée ne quitte le navigateur.
- Le hasard passe toujours par l'interface `Hasard` (`casino/commun/hasard.ts`), reçue en paramètre par les règles. **Jamais de `Math.random`** : c'est un « security hotspot » Sonar.
- Le hasard, les débits et les crédits se font **dans les gestionnaires d'événements**, jamais dans un reducer ni dans une fonction passée à `setState` (`StrictMode` les exécute deux fois).
- Les règles d'un jeu (`<jeu>.regles.ts`, `<jeu>.ia.ts`, `<jeu>.coach.ts`) sont des fonctions pures : pas de React, pas de `localStorage`, pas de solde.
- **Un jeu = règles + hook contrôleur + vue** (décision 8). Le hook `use<Jeu>.ts` (dans `casino/jeux/<jeu>/`) porte tout ce qui n'est pas de l'affichage : l'état de la manche (`useEtatJeu`), le hasard, les débits et crédits (`useCasino`) et la protection contre le double clic. Il expose l'état et des actions (`distribuer(mise)`, `tirer()`…). La vue (`<Jeu>.tsx`) ne fait qu'afficher cet état et appeler ces actions : aucun `debiter`, `crediter` ni tirage au hasard dans une vue. La future table 3D réutilisera le hook tel quel.
- Aucun nombre magique : chaque valeur d'économie ou de réglage est une constante exportée de `casino/economie.config.ts`.
- Tous les noms sont en français (types, fonctions, composants). Messages de commit au format `feat(casino): …` ou `test(casino): …`.
- Aucune nouvelle dépendance : React, Tailwind et SVG suffisent.
- Accessibilité : de vrais `<button>`, un `aria-label` sur les cartes et les dés, `aria-live="polite"` sur le coach et les résultats, et `motion-reduce:` sur les animations.
- La couverture reste ≥ 80 % : `npm run test:ci` échoue en dessous. Les tests sont posés à côté du code.

## Points de vigilance communs

Les tests qui les couvrent sont répartis dans les plans indiqués.

1. **Double clic rapide** : deux clics avant le re-rendu ne doivent ni débiter ni créditer deux fois. Le contexte lit le solde dans une ref (plan 01) et les jeux lisent leur état avec `useEtatJeu` (plan 02).
2. **`localStorage` indisponible ou plein** (navigation privée, quota dépassé) : le casino continue de fonctionner, en mémoire (plan 01).
3. **Sauvegarde modifiée à la main** (solde négatif, `NaN`, historique au mauvais format) : la sauvegarde est remplacée par une neuve, et un coach ignore les manches illisibles au lieu de planter (plan 01, puis le garde `lire<Jeu>Decisions` de chaque coach).
4. **Solde insuffisant** pour miser, doubler, suivre ou acheter : le bouton est désactivé et le joueur voit pourquoi (plans 02, 03, 07, 09, 14).
5. **Quitter la page pendant une animation** : les minuteurs et les `requestAnimationFrame` sont annulés au démontage, et aucun crédit n'arrive après coup (plans 05, 09, 14).

## Vérifier un plan

### Tests automatiques (avant d'ouvrir la PR)

```bash
docker compose up -d
docker compose exec frontend npm run typecheck
docker compose exec frontend npm run test:ci     # couverture ≥ 80 % obligatoire
docker compose exec frontend npm run build
```

### Recette manuelle

1. Ouvrir http://localhost:5173/exploration.
2. Pour voir la sauvegarde : DevTools > Application > Local Storage > `http://localhost:5173` > clé `ctrlc-casino`.
3. Pour modifier la sauvegarde, coller dans la console puis recharger la page :

```js
// Changer le solde
const s = JSON.parse(localStorage.getItem('ctrlc-casino')); s.solde = 3;
localStorage.setItem('ctrlc-casino', JSON.stringify(s));

// Débloquer un musée sans payer
const s = JSON.parse(localStorage.getItem('ctrlc-casino')); s.museesDebloques.push('bluff');
localStorage.setItem('ctrlc-casino', JSON.stringify(s));

// Simuler une sauvegarde corrompue
localStorage.setItem('ctrlc-casino', '{oups');
```

Chaque plan se termine par sa propre checklist de recette. On coche toutes les cases avant d'ouvrir la PR.

## Définition de « fini » (rappel du §13)

- Jouable de bout en bout au clavier comme à la souris.
- Impossible de miser plus que son solde ; un double clic ne joue pas et ne crédite pas deux fois.
- Recharger la page conserve le solde, les musées et la collection ; une sauvegarde corrompue est remplacée sans erreur.
- Au moins un déclencheur du coach fonctionne.
- Tests Vitest pour les règles, l'IA, le coach et le composant ; couverture ≥ 80 % ; aucun test désactivé ; aucun `Math.random`.
- PR mergée uniquement quand la CI est verte (Backend, Frontend, SonarCloud). Jamais de push sur `main`.
