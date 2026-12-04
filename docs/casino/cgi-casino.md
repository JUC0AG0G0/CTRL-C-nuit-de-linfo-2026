# Défi casino : spécification (Nuit de l'Info 2026, équipe CTRL+C)

## 0. Comment lire ce document

- Lire d'abord `AGENTS.md` à la racine (règles absolues, commandes, conventions). Ce document le complète, il ne le remplace pas.
- Le PDF du même dossier présente les jeux à un public non technique. En cas d'écart, **ce fichier fait foi**.
- **Le casino est entièrement dans le front** (React 19 + Vite + Tailwind v4). Il n'utilise ni le backend NestJS ni PostgreSQL : ne pas créer de module `casino` dans `backend/`. Voir la section 2 pour la justification.
- Jamais de `npm install` sur la machine hôte : `docker compose exec frontend npm install <paquet>`, et demander avant d'ajouter une dépendance.
- Une valeur marquée **(défaut)** est provisoire : l'implémenter telle quelle, via une constante nommée de `economie.config.ts`, pour pouvoir l'ajuster sans toucher à la logique.
- Un élément marqué **À DÉFINIR** ne doit PAS être inventé : utiliser le placeholder indiqué.
- **Le socle (étape 1 de la section 12) doit être mergé avant de commencer un jeu.** Chaque jeu réutilise les briques communes de la section 3 : ne jamais réimplémenter la sauvegarde, le solde ou le coach.
- Travailler dans l'ordre de la section 12. Un jeu est terminé quand il respecte la section 13.
- Tout le code est en **français** (types, fonctions, constantes, composants), comme le reste du projet.
- En cas de doute sur une règle, demander plutôt que choisir.

## 1. Contexte et concept

Le site est un **musée des réussites de l'Humanité 2026–2046** (sujet de la Nuit de l'Info 2026). Le défi « casino » demande une fonctionnalité inspirée du casino, intégrée au projet, avec une composante d'IA utile, sans argent réel.

- Le visiteur possède des **tokens** (aucun argent réel, les tokens ne s'achètent pas).
- Le site compte **5 musées**. Chaque musée contient **un jeu** inspiré du casino, qui rend intuitive une notion de probabilités.
- On entre dans un musée en payant **une seule fois** un prix d'entrée en tokens. Le musée reste ensuite débloqué définitivement. Les musées sont accessibles dans n'importe quel ordre, dès que le joueur a assez de tokens.
- Les tokens servent aussi à acheter des **boosters** de cartes pour compléter une **collection de 52 cartes**.

**Principe d'équilibrage (le détournement) :** contrairement à un vrai casino, **le joueur qui comprend les probabilités gagne des tokens en moyenne, celui qui joue au hasard en perd.** Exception volontaire : la Fusée, dont l'espérance est négative quelle que soit la stratégie. C'est justement sa leçon.

## 2. Principes techniques non négociables

1. **Tout dans le navigateur, assumé.** Il n'y a ni argent réel, ni classement, ni multijoueur : un joueur qui triche avec les DevTools (modifier son solde, lire la carte cachée) ne trompe que lui-même. On choisit donc la simplicité : pas de serveur, pas de compte, et **aucune donnée ne quitte le navigateur**. Ne pas présenter le casino comme « inviolable » ou « vérifiable ».
2. **Règles pures, séparées de React.** La logique de chaque jeu est dans `<jeu>.regles.ts` : des fonctions `(état, action, hasard) → nouvel état`, sans React, sans `localStorage`, sans notion de solde. Les composants se contentent d'afficher l'état et d'appeler ces fonctions. Elles se testent sans rendu, et pourraient passer dans le backend plus tard presque telles quelles.
3. **Hasard via Web Crypto.** Utiliser `crypto.getRandomValues` (tirage uniforme sans biais, mélange de Fisher-Yates), jamais `Math.random` : SonarCloud le signale comme « security hotspot », et le Quality Gate n'en tolère aucun. Le hasard passe par une interface `Hasard` (`casino/commun/hasard.ts`) **passée en paramètre** aux règles : les tests utilisent une implémentation déterministe.
4. **Le hasard est tiré dans les gestionnaires d'événements**, jamais dans un reducer ni dans une fonction passée à `setState` : `StrictMode` (actif dans `main.tsx`) exécute ces fonctions deux fois en dev. Même règle pour les débits et les crédits de tokens.
5. **Pas de double action.** Un bouton d'action est désactivé pendant une animation et dès que la manche est terminée. Une manche terminée ne peut créditer qu'une seule fois (vérifier son statut avant de créditer).
6. **Pas de LLM.** L'IA, ce sont des adversaires algorithmiques (Bluff, Dés menteurs) et un **coach à règles** (section 9).
7. **Rendu** : interface simple en Tailwind pour commencer (cartes, gobelets, courbe dessinés en CSS/SVG). Les visuels définitifs seront fournis par l'équipe. **À DÉFINIR plus tard : three.js brut ou React Three Fiber.** Ne rien installer pour la 3D d'ici là.
8. **Aucun nombre magique** : toutes les valeurs d'économie et de réglage vont dans `frontend/src/casino/economie.config.ts` (constantes nommées et exportées).

## 3. Architecture front

```
frontend/src/casino/
├── economie.config.ts     toutes les constantes (section 5)
├── types.ts               types partagés (Jeu, Carte, Sauvegarde, MessageCoach…)
├── commun/                hasard.ts, cartes.ts (paquet de 52, valeurs, comparaison), probabilites.ts (binomiale…)
├── sauvegarde/            stockage.ts (lecture / écriture localStorage), CasinoContext.tsx
├── musees.ts              liste des 5 musées
├── cartes-contenu.ts      contenu des 52 cartes (inventions, images), rempli par l'équipe
├── coach/                 messages.ts (modèles de messages), PanneauCoach.tsx
└── jeux/
    ├── blackjack/   fusee/   bluff/   bonneteau/   des-menteurs/   secours/

frontend/src/components/casino/   composants partagés : Carte, SelecteurMise, tokens…
frontend/src/pages/casino/        pages (section 11)
```

**Dans chaque dossier de jeu** (une personne ou un agent par dossier, pour limiter les conflits) :

| Fichier | Rôle |
|---|---|
| `<jeu>.regles.ts` | **Règles pures** : état initial, actions, résultat. |
| `<jeu>.ia.ts` | Décisions de l'adversaire (Bluff, Dés menteurs), fonctions pures elles aussi. |
| `<jeu>.coach.ts` | Déclencheurs du coach : `(historique, décision) → MessageCoach \| null`. |
| `<Jeu>.tsx` | Composant du jeu : affiche l'état, appelle les règles, débite et crédite via `CasinoContext`. |
| `*.test.ts(x)` | Tests à côté du code. |

```ts
// blackjack.regles.ts : uniquement la logique du jeu
export function tirer(etat: EtatBlackjack, hasard: Hasard): EtatBlackjack { ... }

// Blackjack.tsx : affichage et tokens
const { debiter, crediter } = useCasino();
function surTirer() {
  const suivant = tirer(etat, hasard);          // tiré dans le gestionnaire, pas dans un updater
  setEtat(suivant);
  if (suivant.statut === 'terminee') crediter(suivant.gain, 'blackjack', resume(suivant));
}
```

## 4. Sauvegarde locale (pas de compte)

- Tout l'état du joueur tient dans **une seule clé** `localStorage` : `ctrlc-casino`, en JSON, avec un numéro de `version` (section 11).
- `stockage.ts` lit et écrit cette clé. À la lecture, une valeur absente, illisible ou d'une autre version est remplacée par une sauvegarde neuve (solde `SOLDE_DEPART`). Une sauvegarde corrompue ne doit jamais faire planter le site.
- `CasinoContext.tsx` charge la sauvegarde au démarrage, l'expose à toutes les pages (`solde`, `museesDebloques`, `collection`, `historique`) et fournit les seules fonctions autorisées à la modifier : `debiter`, `crediter`, `debloquerMusee`, `ajouterCartes`, `recommencer`. Chaque modification est réécrite dans `localStorage`. `debiter` refuse (renvoie `false`) si le solde est insuffisant.
- **Une manche en cours n'est pas sauvegardée.** La mise est débitée au début de la manche : recharger la page pendant une manche fait perdre la mise. C'est accepté, et ça n'ouvre aucune triche.
- Deux onglets ouverts : le dernier qui écrit l'emporte. C'est accepté.
- Effacer les données du site, ou le bouton « Recommencer », remet le joueur à zéro.
- Mettre à jour la page **Politique de confidentialité** (`/confidentialite`) : la progression (solde, musées, collection, historique des parties) est enregistrée **uniquement dans le navigateur** (`localStorage`), n'est jamais envoyée au serveur, et peut être effacée à tout moment. Ce stockage est strictement nécessaire au service demandé : pas de bandeau de consentement.

## 5. Économie (`economie.config.ts`), valeurs par défaut

| Constante | Valeur (défaut) |
|---|---|
| `SOLDE_DEPART` | 100 |
| `PRIX_ENTREE_MUSEE` | voir section 7 |
| `MISE_MIN` / `MISE_MAX` | 5 / 50 (identiques pour tous les jeux pour l'instant) |
| `PRIX_BOOSTER` | 30 |
| `TAILLE_BOOSTER` | 5 |
| `TAUX_RARETE` | commune 0.80, rare 0.17, légendaire 0.03 |
| `REMBOURSEMENT_DOUBLON` | commune 2, rare 5, légendaire 20 |
| `SEUIL_SECOURS` | 5 (mini-jeu de secours accessible si solde < 5) |
| `GAIN_SECOURS` | 2 par bonne réponse |
| `PLAFOND_SECOURS` | 20 (le mini-jeu ne peut pas faire dépasser 20 tokens) |
| `HISTORIQUE_MAX` | 50 (manches conservées par jeu pour le coach) |

Les constantes propres à chaque jeu sont listées dans sa section.

## 6. Cartes, collection et boosters

### 6.1 Les 52 cartes : un jeu de cartes standard

- 4 couleurs (`pique`, `coeur`, `carreau`, `trefle`) × 13 valeurs (`2` à `10`, `valet`, `dame`, `roi`, `as`), **générées par le code** (`commun/cartes.ts`).
- Identifiant stable `code` = `<valeur>-<couleur>` : `as-pique`, `10-coeur`, `dame-trefle`… C'est la clé qui relie une carte à son contenu, et ce qui est enregistré dans la collection.
- **Rareté dérivée de la valeur** : 2 à 10 = commune (36 cartes), valet/dame/roi = rare (12), as = légendaire (4).
- **Contenu des cartes (inventions fictives, illustrations) : défini par l'équipe** dans `casino/cartes-contenu.ts` (correspondance `code → { titre, image, … }`). Les règles des jeux n'en dépendent jamais. Placeholder : la valeur et le symbole de la couleur (♠ ♥ ♦ ♣) dessinés en Tailwind. Images libres de droits ou faites maison ; aucune affiche, aucun logo, aucune photo de personne réelle.

### 6.2 Paquet de jeu ≠ collection (important)

- Le **paquet de jeu**, ce sont les 52 cartes, toujours complet. Il sert au blackjack, au bluff, au bonneteau et au mini-jeu de secours. **Il ne dépend PAS de ce que possède le joueur.**
- La **collection**, ce sont les cartes possédées par le joueur, obtenues dans les boosters. L'objectif à long terme est d'avoir les 52.

### 6.3 Boosters

- On les achète avec des tokens (`PRIX_BOOSTER`). **À DÉFINIR plus tard : autres façons d'en obtenir.**
- Un booster contient `TAILLE_BOOSTER` cartes. Pour chaque carte : tirer la rareté selon `TAUX_RARETE`, puis une carte uniformément au hasard dans cette rareté.
- Un doublon est automatiquement recyclé en tokens (`REMBOURSEMENT_DOUBLON`), et l'interface l'affiche.
- **Les taux de rareté sont affichés dans la boutique** (transparence : on reste dans la pédagogie des probabilités).
- Ouverture animée simple (CSS) : les cartes se retournent une à une.
- Coach de collection : « il te manque N cartes, il te faudra en moyenne X boosters ». X est estimé par simulation (1 000 tirages simulés), affiché arrondi.

## 7. Musées

| Musée | `slug` | Nom | Jeu | Prix d'entrée (défaut) |
|---|---|---|---|---|
| 1 | `bonneteau` | Musée du Louvre | Le Bonneteau | 0 |
| 2 | `fusee` | Metropolitan Museum of Art | La Fusée | 50 |
| 3 | `blackjack` | Musée du Palais (Cité interdite) | Le XXIe Siècle | **0 provisoire**, puis 100 |
| 4 | `bluff` | Musée égyptien du Caire | Le Bluff | 150 |
| 5 | `des-menteurs` | MASP, musée d’art de São Paulo | Les Dés menteurs | 250 |

- Le Blackjack est gratuit **tant que le Bonneteau n'est pas jouable** : sinon aucun musée gratuit n'est disponible pendant le développement. Quand le Bonneteau sera terminé, repasser le Blackjack à 100.
- Les 5 musées sont une liste fixe dans `casino/musees.ts` (slug, nom, jeu, ordre, `disponible`). Le nom n'y est pas recopié : c'est celui du musée réel posé sur le même continent de la planète (`components/planete/musees.ts`).
- Un musée dont le jeu n'est pas encore implémenté (`disponible: false`) est affiché « Bientôt » et ne peut pas être débloqué.
- Page d'accueil des musées : les 5 musées, débloqué ou verrouillé avec son prix, et un bouton « Entrer (X tokens) » si le solde suffit.
- Débloquer = `debiter` + enregistrement dans la sauvegarde. Ouvrir la page d'un musée non débloqué renvoie vers la liste des musées.
- Le contenu « exposition » de chaque musée est **À DÉFINIR**. Placeholder : un titre et un texte court.

## 8. L'IA du projet

Pas de LLM. Deux types d'IA :
1. **Des adversaires qui prennent des décisions** : l'IA du Bluff (stratégie de Kuhn adaptative) et l'IA des Dés menteurs (loi binomiale et bluff).
2. **Un coach à règles** (section 9). Il analyse les décisions et le comportement du joueur, puis choisit un message modèle dans lequel il insère les vrais chiffres calculés par le code. **Il ne commente jamais seulement « gagné / perdu »** : chaque message s'appuie sur une probabilité ou une statistique.

## 9. Coach (moteur commun)

- Chaque jeu enregistre un résumé de ses manches (décisions et résultat) dans l'historique de la sauvegarde, limité aux `HISTORIQUE_MAX` dernières par jeu.
- Les déclencheurs de `<jeu>.coach.ts` lisent cet historique et la décision courante, et renvoient `{ code, message } | null`.
- Les modèles de messages sont dans `casino/coach/messages.ts`, en français, avec des variables : « Tu as tiré à {total} avec {risque} % de risque de dépasser 21… ».
- Un composant `PanneauCoach` commun à tous les jeux affiche le dernier message.

## 10. Les jeux (dans l'ordre de réalisation)

### 10.1 Le XXIe Siècle (musée `blackjack`), blackjack et risque : jeu pilote

Premier jeu réalisé : il met en œuvre toute la base (mise, plusieurs actions par manche, carte cachée, coach). Les jeux suivants reprennent sa structure.

Règles (défaut) :
- 1 paquet de 52 cartes, **remélangé à chaque main**.
- Valeurs : 2 à 10 = valeur nominale ; valet, dame, roi = 10 ; as = 1 ou 11.
- Distribution : 2 cartes visibles pour le joueur ; pour le croupier, 1 visible et 1 cachée, retournée au tour du croupier.
- Blackjack naturel (as + carte de valeur 10 en 2 cartes) : payé 3 pour 2, sauf si le croupier en a un aussi (égalité).
- Actions : `tirer`, `rester`, `doubler` (uniquement sur les 2 premières cartes : mise doublée, exactement 1 carte, puis fin du tour). Pas de split, pas d'assurance.
- Croupier : tire tant que son total est inférieur à 17, reste à partir de 17, y compris un 17 « soft » (avec un as compté 11).
- Résultat : victoire = mise rendue × 2 ; égalité = mise rendue ; défaite = mise perdue.

**Risque affiché, recalculé avant chaque décision :**
- P(dépasser 21 si je tire) = nombre de cartes inconnues qui feraient dépasser 21 / nombre de cartes inconnues.
- Cartes inconnues = cartes restant dans le paquet **+ la carte cachée du croupier** : le joueur ne la connaît pas, le calcul doit refléter ce qu'il sait.
- Pour ce calcul, l'as compte 1. Une main « soft » affiche donc souvent 0 %.

**IA / coach :**
- Implémenter la **stratégie de base** pour ces règles (1 paquet, croupier reste sur soft 17, sans split), sous forme de tableau de données.
- Déclencheurs :
  - tirer avec un risque ≥ `BLACKJACK_SEUIL_ALERTE_RISQUE` (défaut 0.5) ;
  - rester alors que le risque était de 0 % ;
  - toute décision différente de la stratégie de base (« la stratégie optimale était de … »).

### 10.2 La Fusée (musée `fusee`), espérance et tentation de se refaire

1. **Mise.** Choix du visuel de la fusée parmi les cartes de la collection, purement esthétique. Collection vide : fusée par défaut.
2. **Tirage au décollage :** `explosion = FUSEE_FACTEUR_MAISON / (1 − U)`, avec U uniforme dans [0, 1[ (défaut 0.99). Si `explosion < 1` → 1.00 (explosion immédiate). Plafonner à `FUSEE_MULTIPLICATEUR_MAX` (défaut 100). Arrondir à 2 décimales vers le bas. On obtient P(explosion ≥ m) = 0.99 / m, donc une espérance de −1 % pour toute stratégie.
3. **Vol :** multiplicateur m(t) = e^(`FUSEE_CROISSANCE` × t), avec t en secondes depuis le décollage (défaut `FUSEE_CROISSANCE` = 0.06, soit ×2 en environ 11,5 s). Animation avec `requestAnimationFrame` ; le temps est mesuré avec `performance.now()`.
4. **Encaisser :** au clic, calculer m à cet instant. Si m < explosion : gain = mise × m (arrondi à l'entier inférieur). Sinon : mise perdue. Une seule résolution possible.
5. **Bot de référence :** il encaisse toujours à `FUSEE_CIBLE_BOT` (défaut 1.5), sur les mêmes vols. Son repère est visible sur la courbe. Le présenter comme un « bot de référence », pas comme une IA.
6. **Bilan tous les 10 vols :** courbe du solde du joueur et courbe virtuelle du bot, avec la même mise et le même départ.
7. **Coach :**
   - « tentation de te refaire » : si l'objectif d'encaissement moyen augmente après les pertes sur les `FUSEE_FENETRE_REFAIRE` derniers vols (défaut 5) ;
   - explication de l'espérance de −1 %, identique pour tout objectif fixe.

### 10.3 Le Bluff (musée `bluff`), poker de Kuhn

- Cartes : valet < dame < roi (tirés du paquet, couleur au hasard, simple illustration). Une carte par joueur, la troisième reste cachée.
- Unité de mise : `BLUFF_UNITE` (défaut 5 tokens). Chacun met 1 unité dans le pot au début de la manche.
- Le premier joueur à parler **alterne** à chaque manche.
- Actions : `passer` (check), `miser`, `suivre`, `se-coucher`. Séquences possibles (au maximum 3 actions) :
  - passer, passer → abattage (pot de 2 unités) ;
  - passer, miser, se coucher → celui qui a misé gagne le pot ;
  - passer, miser, suivre → abattage (pot de 4 unités) ;
  - miser, se coucher → celui qui a misé gagne le pot ;
  - miser, suivre → abattage.
- Abattage : la carte la plus forte gagne le pot.
- **La carte de l'IA est toujours révélée en fin de manche**, même si le joueur s'est couché.
- Le joueur enchaîne les manches et quitte quand il veut.

**Stratégie de l'IA : équilibre de Nash de Kuhn, puis adaptation au joueur.**
- IA premier à parler (paramètre α = `BLUFF_ALPHA`, défaut 1/6, valeur comprise entre 0 et 1/3) :
  - valet : mise avec probabilité α, sinon passe ; après passer puis mise adverse, se couche ;
  - dame : passe ; si l'adversaire mise, suit avec probabilité α + 1/3 ;
  - roi : mise avec probabilité 3α ; après passer puis mise adverse, suit.
- IA second à parler :
  - face à une mise : roi suit, dame suit avec probabilité 1/3, valet se couche ;
  - après un passe : roi mise, dame passe, valet mise (bluff) avec probabilité 1/3.
- **Adaptation**, après `BLUFF_ECHANTILLON_MIN` observations (défaut 10), calculée sur l'historique sauvegardé :
  - si le joueur se couche face à une mise plus de `BLUFF_SEUIL_COUCHE` fois (défaut 0.6), la probabilité de bluff avec le valet monte à `BLUFF_BLUFF_MAX` (défaut 0.8) ;
  - si le joueur suit plus de `BLUFF_SEUIL_SUIVI` fois (défaut 0.8), l'IA ne bluffe plus.

**Coach, toutes les 5 manches :** fréquence à laquelle le joueur se couche face à une mise, fréquence de ses bluffs, et ce que l'IA a changé en conséquence (« tu te couches 80 % du temps quand je mise, alors je bluffe plus »).

### 10.4 Le Bonneteau (musée `bonneteau`), le problème de Monty Hall

1. **Mise** (`MISE_MIN`–`MISE_MAX`).
2. **Placement :** une carte du paquet est montrée au joueur. **La lumière s'éteint** (scène noire). Pendant ce temps, la carte est posée sous un des 3 gobelets, position tirée au hasard. La lumière revient : 3 gobelets identiques. Le mélange animé pendant le noir est purement décoratif.
   - Pourquoi : si le joueur pouvait suivre la carte des yeux, Monty Hall ne servirait plus à rien.
3. **Choix :** le joueur désigne un gobelet.
4. **Révélation (règle stricte) :** le jeu soulève **un gobelet vide que le joueur n'a PAS choisi**. Si le joueur a choisi le bon gobelet, les deux autres sont vides : en soulever un au hasard. Ne jamais soulever un gobelet au hasard parmi les trois, sinon la probabilité de gagner en changeant tombe de 2/3 à 1/2.
5. **Décision :** `garder` ou `changer`. Option : doubler la mise une seule fois à ce moment (`BONNETEAU_AUTORISER_DOUBLE`, défaut true), si le solde suffit.
6. **Résultat :** une victoire rend la mise × `BONNETEAU_GAIN` (défaut 2). Une défaite fait perdre la mise.
   - Espérance attendue : changer = +1/3 de token par token misé, garder = −1/3.
7. **Coach :**
   - toutes les 5 manches : taux de victoire en changeant et en gardant, puis l'explication de « pourquoi changer gagne 2 fois sur 3 » ;
   - si le joueur garde 4 fois de suite : message sur le fait que garder ne gagne qu'une fois sur 3 ;
   - bouton « Simuler 1 000 parties » : histogramme garder / changer.

### 10.5 Les Dés menteurs (musée `des-menteurs`), loi binomiale

- **Mise de partie** au début. Victoire = mise rendue × `DES_GAIN` (défaut 2). Défaite = mise perdue.
- Chacun a 5 dés. **Les 1 ne sont PAS des jokers**, c'est une valeur normale. Valeurs de 1 à 6.
- Chaque manche, on relance tous les dés en cachette. Le joueur voit les siens, pas ceux de l'IA.
- Premier à annoncer : tiré au hasard à la manche 1, puis **le perdant de la manche précédente**.
- Annonce (q, v) = « au moins q dés sur toute la table montrent v », avec 1 ≤ q ≤ nombre total de dés en jeu.
- Surenchère valide : q' > q (n'importe quelle valeur), ou q' = q avec v' > v.
- Actions : `annoncer` (avec q et v), `menteur`, `indice`.
- « Menteur ! » : on révèle tous les dés. Si le nombre de dés montrant v est ≥ q, l'annonce était vraie et c'est l'accusateur qui perd 1 dé. Sinon, l'annonceur perd 1 dé.
- Celui qui n'a plus de dés perd la partie.

**Indice payant :** `DES_PRIX_INDICE` tokens (défaut 1). Affiche P(l'annonce est vraie) **du point de vue du joueur** : P(Binomiale(n, 1/6) ≥ q − k), avec n = nombre de dés de l'IA et k = nombre de dés du joueur montrant v. Si q − k ≤ 0, la probabilité vaut 100 %.

**IA**, même formule vue de son côté :
- Face à une annonce dont P(vraie) < `DES_SEUIL_MENTEUR` (défaut 0.35) : elle crie « Menteur ! ».
- Sinon, elle surenchérit : parmi les surenchères valides minimales, elle choisit celle dont la probabilité est la plus haute. Avec probabilité `DES_TAUX_BLUFF` (défaut 0.2), elle annonce plutôt une valeur qu'elle n'a pas (bluff).
- Ouverture : la valeur la plus présente dans ses dés, avec q = (nombre de ses dés montrant cette valeur) + floor(n / 6), où n = dés du joueur.

**Coach :**
- le joueur accuse une annonce qui avait P(vraie) ≥ 0.6 : « l'annonce avait X % de chances d'être vraie » ;
- le joueur fait une annonce dont P < 0.3 (de son propre point de vue).

### 10.6 Mini-jeu de secours : « Plus haut ou plus bas »

- Accessible uniquement si solde < `SEUIL_SECOURS`. Aucune mise, on ne peut rien perdre.
- Une carte est tirée du paquet. Le joueur parie que la suivante sera plus haute ou plus basse (`plus-haut`, `plus-bas` ; ordre : 2 < … < 10 < valet < dame < roi < as). En cas d'égalité, on retire une carte.
- Bonne réponse : + `GAIN_SECOURS` tokens, et on continue. Erreur : fin de la série. Le solde ne peut pas dépasser `PLAFOND_SECOURS` grâce à ce jeu.
- La probabilité « plus haut » et « plus bas » est affichée, calculée sur les cartes restantes.
- Plus tard, quand les cartes auront leur contenu : variante « Devine l'année ».

## 11. Sauvegarde, pages et navigation

### Format de la sauvegarde (`localStorage`, clé `ctrlc-casino`)

```ts
interface Sauvegarde {
  version: 1;                                // à incrémenter si le format change
  solde: number;
  museesDebloques: SlugMusee[];
  collection: CodeCarte[];                   // codes des cartes possédées, sans doublon
  historique: Partial<Record<Jeu, ResumeManche[]>>;  // HISTORIQUE_MAX dernières manches par jeu
}

interface ResumeManche {
  mise: number;
  gain: number;
  decisions: unknown;                        // propre à chaque jeu, lu par son coach
  termineeLe: string;                        // date ISO
}
```

### Pages (`frontend/src/pages/casino/`)

- `/musees` : liste des 5 musées et solde.
- `/musees/:slug` : exposition et jeu du musée (redirige vers `/musees` si non débloqué).
- `/collection` : les 52 cartes, possédées ou non, et le coach de collection.
- `/boutique` : prix, taux de rareté, achat et ouverture d'un booster.
- `/secours` : mini-jeu de secours.

Une ligne par route dans `router.tsx`. `CasinoProvider` englobe ces routes. Liens dans `components/Layout.tsx`, pour que le casino fasse partie de la navigation du site (critère « Intégration » du défi).

Pas de bibliothèque de gestion d'état supplémentaire.

## 12. Ordre de priorité

1. **Socle** (une PR, **à merger avant tout jeu**) : `economie.config.ts`, `types.ts`, `Hasard`, `commun/cartes.ts`, `stockage.ts`, `CasinoContext`, `musees.ts`, page des musées, composants `Carte` et `SelecteurMise`, `PanneauCoach`, routes et liens, mise à jour de la page de confidentialité.
2. **Le XXIe Siècle (blackjack)**, jeu pilote.
3. **La Fusée.**
4. **Le Bluff.**
5. Selon le temps restant : **Bonneteau** (puis repasser le Blackjack à 100, section 7), **mini-jeu de secours**, **Dés menteurs**, **boosters et collection**. Si le temps manque pour un jeu des étapes 3 et 4, le remplacer par un de ces jeux plus simples.
6. Bonus (+1 point chacun dans la notation du défi) : page 404 thématisée, sons, avatars, easter eggs, mode aléatoire, rendu 3D.

Une fois le socle mergé, les jeux peuvent avancer en parallèle : une personne (ou un agent) et une branche par dossier de jeu.

## 13. Définition de « fini » (pour chaque étape)

- Jouable de bout en bout dans le navigateur, au clavier comme à la souris (boutons accessibles, textes alternatifs, contrastes).
- Impossible de miser plus que son solde ; un double clic ne joue pas deux fois ni ne crédite deux fois.
- Recharger la page conserve le solde, les musées et la collection ; une sauvegarde corrompue est remplacée sans erreur.
- Au moins un déclencheur du coach fonctionne.
- Tests Vitest à côté du code (règles, IA, coach, et composant principal), **couverture ≥ 80 % sur le nouveau code**. Aucun test désactivé. Aucun `Math.random`.
- `npm run typecheck`, `npm test` et `npm run build` passent dans `frontend/`.
- Branche `feat/casino-<sujet>`, commits `feat(casino): …` en français, pull request, merge uniquement quand la CI est verte. Jamais de push sur `main`.

## 14. Récapitulatif de ce qui reste À DÉFINIR

- Le nom et le contenu « exposition » des 5 musées.
- Le contenu des 52 cartes (inventions fictives, illustrations).
- Les autres façons d'obtenir des boosters.
- Les chiffres définitifs de l'économie (à ajuster en testant).
- three.js brut ou React Three Fiber, et quand passer à la 3D.
