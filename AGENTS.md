# Instructions pour les agents de code

Ce fichier est la **source unique** des consignes pour tous les agents IA (Claude Code, Codex, Copilot, Cursor, Gemini…). `CLAUDE.md`, `.github/copilot-instructions.md` et `.cursor/rules/` renvoient ici : modifie ce fichier, pas les copies.

Langue : réponds, commente et écris les messages de commit **en français**.

## Le projet

Nuit de l'Info 2026, équipe **CTRL+C**. Sujet : le musée des réussites de l'Humanité (2026 → 2046).

| Partie | Dossier | Techno |
| --- | --- | --- |
| Front | `frontend/` | React 19, React Router 7, TypeScript, Vite 7, Tailwind CSS v4 |
| Back | `backend/` | NestJS 11, TypeORM, `class-validator`, Swagger (dev), préfixe `/api` |
| Base | `docker-compose.yml` | PostgreSQL 17 (+ pgAdmin en dev) |
| Prod | `docker-compose.prod.yml` | nginx (front + proxy `/api`), déploiement GitHub Actions sur VPS |

## Règles absolues (ne jamais enfreindre)

1. **Ne JAMAIS modifier, renommer ni supprimer `.github/workflows/appeler-tps-challenge.yml`.** C'est l'appel à l'usine qualité du défi Toyota TPS : y toucher disqualifie l'équipe. Même pour « corriger » un avertissement.
2. **Aucun secret en dur** : pas de mot de passe, token, clé d'API ni URL avec identifiants dans le code, les Dockerfiles, les compose ou les tests. La prod lit tout depuis les secrets GitHub (variables d'environnement). Les fichiers `.env*` ne sont jamais commités.
3. **`main` est protégée** : pas de push direct, pas de force-push. Tout passe par une branche + une pull request, mergée seulement quand les checks « Backend (typage + tests + build) », « Frontend (typage + tests + build) » et « SonarCloud (Quality Gate de la PR) » sont verts.
4. **Conteneurs non-root** : le backend tourne avec `USER node`, le front avec `nginxinc/nginx-unprivileged` (port 8080). Tout nouveau Dockerfile doit finir sur un utilisateur non privilégié.
5. **Installation des dépendances** : toujours `npm ci --ignore-scripts` (CI, Dockerfiles, scripts). N'ajoute jamais de script `postinstall`.

## Qualité : défi Toyota TPS / SonarCloud

Le dépôt est noté en continu (Quality Gate SonarCloud, alertes de sécurité, régularité des livraisons).

- **Tests obligatoires** avec tout nouveau code : Vitest + `@vitest/coverage-v8`. **Couverture ≥ 80 % sur le nouveau code** (seuil du Quality Gate).
  - La CI lance `npm run test:ci`, qui échoue si la couverture globale (lignes, instructions, fonctions, branches) de `backend/` ou de `frontend/` passe sous **80 %**. Ne baisse jamais ce seuil.
  - Front : `frontend/src/**/*.test.{ts,tsx}` (jsdom, Testing Library).
  - Back : `backend/src/**/*.spec.ts` (environnement node, SWC pour les décorateurs).
- Zéro nouveau bug, vulnérabilité ou « security hotspot » Sonar ; pas de code dupliqué copié-collé.
- **Heijunka** : petits commits réguliers et petites PR (une idée par PR), mergées souvent (toutes les 30 à 60 min), plutôt qu'une grosse PR en fin de nuit.
- Ne désactive, ne saute (`.skip`) ni ne supprime jamais un test pour faire passer la CI : corrige le code.
- **Ne touche jamais aux réglages SonarCloud** (Quality Gate, profil de règles, exclusions, `sonar-project.properties`) : le règlement interdit toute exclusion et les organisateurs le vérifient.

### Barème et malus à éviter

Le score est recalculé toutes les 15 min à partir de `main` (`scoring/scoring.py` du dépôt Haingue/nuitdelinfo2026) :

| Ce qui est mesuré sur `main` | Effet | Comment l'éviter / le gagner |
| --- | --- | --- |
| Quality Gate rouge | 0/20 + malus −10 + équipe **non éligible** | ne merger que si le check SonarCloud de la PR est vert |
| Score d'un batch inférieur au précédent | malus −5 | jamais de PR qui fait baisser la couverture ou la note de sécurité |
| Run du workflow Toyota en échec | perte du bonus +5 « jamais rouge » | tests, typage et build verts avant chaque merge |
| Couverture globale | 10 pts à partir de 60 % | tests avec chaque PR |
| Sécurité / maintenabilité | A = 10 / 15 pts | zéro nouvelle alerte Sonar dans la PR |
| Moins de 20 commits sur `main` depuis 12h | équipe **non éligible** | petites PR mergées souvent (les merges comptent) |
| Heijunka : répartition des commits par heure | jusqu'à 10 pts | à peu près autant de commits chaque heure jusqu'à 8h, pas de rush final |
| Pente : qualité finale − qualité du premier scan | jusqu'à 20 pts | faire monter la qualité, ne jamais la laisser redescendre |

Le check « SonarCloud (Quality Gate de la PR) » (`.github/workflows/sonar-pr.yml`) analyse chaque PR avec le même Quality Gate que `main` : s'il est rouge, corrige la PR (le plus souvent, ajoute des tests) au lieu de forcer le merge.

## Amélioration continue qualité / Toyota TPS

À appliquer à **chaque** tâche, en plus des règles absolues.

**Interdits (disqualification ou malus)**

- Ne jamais modifier `.github/workflows/appeler-tps-challenge.yml` : son empreinte SHA-256 est vérifiée à chaque push.
- Ne jamais ajouter d'exclusion Sonar (`sonar.exclusions`, `sonar.coverage.exclusions`, `sonar.cpd.exclusions`…) ni toucher au Quality Gate ou au profil de règles.
- Les seuils de couverture restent en ligne de commande dans le script `test:ci`, **jamais** dans `vitest.config` : le workflow Toyota lance les tests avec couverture et un seuil non atteint ferait échouer son run (perte du bonus +5).
- Ne jamais casser `main` volontairement, ni pour « gagner » de la résilience.

**Avant chaque push** (dans `backend/` et `frontend/`)

1. `npm run typecheck` et `npm run build` ;
2. `npm run test:ci` : couverture globale ≥ 80 % (lignes, branches, fonctions, instructions) ;
3. toute nouvelle fonction ou ligne de code arrive avec ses tests (couverture du nouveau code ≥ 80 % pour le Quality Gate).

**Zéro nouvelle alerte Sonar**

- Aucun secret en dur ; actions GitHub épinglées par SHA complet (sauf `appeler-tps-challenge.yml`, imposé) ;
- `npm ci --ignore-scripts` ; conteneurs non-root ;
- pas de code mort, complexité cognitive faible (fonctions courtes, peu d'imbrications), pas de duplication.

**Boucle d'amélioration**

- À chaque tâche, corrige au moins une petite dette existante (issue Sonar, test manquant, branche non couverte) sans régression.
- Consulte les issues ouvertes du projet SonarCloud `JUC0AG0G0_CTRL-C-nuit-de-linfo-2026` (organisation `juc0ag0g0`) avant de commencer.

**Rythme (Heijunka)**

- Petits commits atomiques, réguliers dans le temps : le score mesure la répartition des commits par heure sur `main`.
- Jamais de gros lot, jamais de commit vide ou artificiel.

**Pull requests**

- Description minimale ou vide : le titre et les checks suffisent.
- Merge en « Create a merge commit » (pas de squash : chaque commit compte pour le rythme).
- Les 3 checks requis verts : « Backend (typage + tests + build) », « Frontend (typage + tests + build) », « SonarCloud (Quality Gate de la PR) ».

## Commandes

Tout tourne dans Docker. **Ne lance pas `npm install` sur la machine hôte** (binaires Linux/macOS mélangés) : passe par `docker compose exec`.

```bash
docker compose up -d                          # lancer le dev (hot reload)
docker compose exec backend npm run typecheck
docker compose exec backend npm test          # ou npm run test:cov
docker compose exec frontend npm run typecheck
docker compose exec frontend npm test         # ou npm run test:cov
docker compose exec backend npm install <paquet>   # ajouter une dépendance (commite le lockfile)
```

Hors Docker (CI, agent dans un conteneur Linux) : dans `backend/` ou `frontend/`, `npm ci --ignore-scripts` puis `npm run typecheck`, `npm test`, `npm run build`. Ce sont exactement les étapes de la CI (`.github/workflows/ci.yml`) : lance-les toutes avant de proposer une PR.

## Conventions

- **Branches** : `type/description-courte` (ex. `feat/page-salle`, `fix/seed-doublons`).
- **Commits** : `type(zone): description` en français. Types : `feat`, `fix`, `test`, `docs`, `refactor`, `chore`, `ci`. Zones : `front`, `back`, `infra`, `securite`…
- **Front** : une page = un fichier dans `frontend/src/pages/` + une ligne dans `router.tsx`. Tailwind dans le TSX, ou CSS classique / CSS Modules à côté du composant.
- **Back** : un module NestJS par domaine (`oeuvres/`, `salles/`, `expositions/`, `parcours/`, `visites/`…), importé dans `app.module.ts`. Valide les entrées avec des DTO `class-validator`, documente avec les décorateurs Swagger.
- **Base** : schéma généré depuis les entités TypeORM (`DB_SYNC=true`), pas de migrations. Données de départ dans `backend/src/seed/`.
- **Accessibilité** : textes alternatifs, navigation clavier, contrastes suffisants.
- **Pages légales** (`/mentions-legales`, `/confidentialite`, `/a-propos`) : si une fonctionnalité collecte des données, mets à jour la politique de confidentialité.

## Interface : style « jouet » et planète 3D

Le site doit ressembler à un jouet : rond, coloré, rassurant, très facile à prendre en main. Toute nouvelle page ou composant suit ce style.

### Style jouet

- **Police** : Fredoka (`@fontsource-variable/fredoka`, hébergée avec le site, chargée dans `main.tsx`). Jamais de police chargée depuis Google Fonts ou un autre CDN (RGPD).
- **Classes partagées** dans `frontend/src/jouet.css` (à réutiliser plutôt que de recréer le style) :
  - `jouet-panneau` : carte crème, bord épais couleur encre, coins très arrondis, ombre pleine en dessous.
  - `jouet-bouton` : gros bouton blanc à bord épais qui monte au survol et s'enfonce au clic ; jaune quand `aria-pressed="true"`.
  - `jouet-titre` : grand titre blanc cerné d'encre, façon autocollant.
  - `jouet-pastille` : petite étiquette arrondie (continent, année…).
  - `jouet-apparition` : arrivée avec un léger rebond.
- **Couleurs** (variables CSS) : `--encre` `#23265e` (textes, bords, ombres), `--creme` `#fff8e7` (fonds de panneaux), `--soleil` `#ffd84d` (sélection). Ciel de la scène : `#161a4d`. Chaque continent et chaque musée a sa couleur (`continents.ts`, `musees.ts`).
- **Ton des textes** : simple et chaleureux, tutoiement dans les consignes (« Fais tourner la planète… »).
- **Couches CSS** : `jouet.css` est rangé dans `@layer base` / `@layer components`, pour que les classes Tailwind gardent la priorité. Un nouveau fichier CSS global doit faire de même ; sinon il écrase les utilitaires Tailwind.
- **Sonar CSS** : pas de valeur à rallonge (par exemple une dizaine de `radial-gradient` empilés dans un `background`). L'analyseur CSS de Sonar abandonne et signale un bug bloquant (`css:S9424`), ce qui fait échouer le Quality Gate. Pour des décors répétés (étoiles…), utiliser de petits éléments positionnés en TSX.
- **Mouvement réduit** : toute animation (transition, rebond, rotation, saut spatial) est raccourcie ou coupée avec `prefers-reduced-motion: reduce`.

### Pages et composants

- `/` (`pages/Accueil.tsx`) : l'intro à la première visite seulement (repère `intro.ts` dans le `localStorage`), puis directement la planète. `/exploration` (ancienne adresse) et toute page inconnue redirigent vers `/`.
- Intro (`pages/Home.tsx`) : modèle Three.js de l’astronaute lunaire en apesanteur, avec une image de repli si WebGL est indisponible. Après 2,5 secondes, le demi-tour de l’astronaute lance le saut spatial (`components/TransitionVitesse.tsx`) qui dévoile la planète par un fondu.
- Planète (`pages/Exploration.tsx`, chargée à la demande) : planète plein écran, titre qui s'efface dès qu'on fait tourner la planète, liste des continents rabattable (à gauche sur ordinateur, en bas sur mobile), fiche du musée (`components/planete/FicheMusee.tsx`).
- `components/planete/` :
  - `continents.ts` : contours et couleurs des continents ; `musees.ts` : un musée par continent (nom, ville, coordonnées, description, dates).
  - `creerPlanete.ts` : scène Three.js (rendu, rotation au glisser, survol et clic des musées par raycast). `maquetteMusee.ts` : maquettes lumineuses. `relief.ts` et `orientation.ts` : calculs purs.
  - `Planete.tsx` : monte la scène et affiche un message de repli si WebGL est indisponible.
  - Surprises (`surprises.ts`, `CarteSurprise.tsx`) : la Lune (`lune.ts`, animée), le Soleil (`espace.ts`), et deux créatures marines (`creaturesMarines.ts`). Un clic dans le Pacifique fait sortir le kraken, un clic dans l'Atlantique la baleine, à l'endroit touché ; les zones de chaque océan sont des rectangles lon/lat dans `surprises.ts`, terres exclues.
- Fiche d'un musée : d'abord « Visiter le musée en 3D » (si le musée a un intérieur), puis le bloc « Le jeu du musée » (`components/casino/PanneauMusee.tsx`). Ne pas réutiliser le verbe « Entrer » pour le jeu : la visite et le jeu doivent se distinguer au premier coup d'œil.

### Règles pour la 3D

- **Séparer les calculs du rendu** : la logique (orientation, relief, données) va dans des fonctions pures testées sans WebGL ; le code qui crée le moteur de rendu reste fin.
- **Tests sans WebGL** : jsdom n'a pas WebGL. Dans les tests, on remplace seulement `THREE.WebGLRenderer` par un faux (voir `creerScenePlanete.test.ts`), et `Planete` par un double dans les tests de pages (voir `Exploration.test.tsx`).
- **Accessibilité** : le canvas est décoratif (`aria-hidden`). Tout ce qu'on peut faire sur la planète doit aussi être possible au clavier, hors du canvas : la liste des continents ouvre les fiches, la fiche prend le focus, Échap la ferme et le focus revient au bouton d'origine.
- **Ajouter un musée** : une entrée dans `musees.ts`, avec des coordonnées situées sur son continent (un test le vérifie) et des dates dans l'ordre. Vérifier les dates dans une source fiable avant de les publier.
- **Superposition sur la planète** : un panneau posé sur le canvas ne doit pas défiler lui-même (`overflow: auto`), sinon certains navigateurs n'affichent plus la planète dessous. Faire défiler un bloc intérieur (voir `FicheMusee.tsx`).

### Intérieurs de musées (`frontend/src/musees/`)

Les cinq musées se visitent en 3D : le Louvre (`/musee/louvre`), le Met (`/musee/metropolitan`), le Musée du Palais (`/musee/musee-du-palais`), le Musée égyptien du Caire (`/musee/musee-egyptien`) et le MASP (`/musee/masp`), depuis le bouton « Visiter le musée en 3D » de leur fiche (`musees/interieurs.ts` relie l'id du musée à son adresse et précharge son code). L'entrée se fait en trois temps :
1. la planète plonge sur le musée (`plongerVers`) ;
2. des nuages s'accumulent pendant que le code du musée se charge (`prechargerInterieur`) ;
3. le musée s'ouvre sous les nuages, qui s'écartent dès que la 3D est prête.

Le moteur et la page sont communs à tous les musées : pour en ajouter un, on n'écrit que ses données. Le héros est un petit astronaute.

- **Données** (`musees/<musee>/`) : `oeuvres.ts` (slug, année, domaine, titre, résumé, description), `plan.ts` (salles, portes, emplacements des œuvres, obstacles ronds, `blocs` rectangulaires, bancs, tableaux, `decors`, foule, `flanerie`, `perchoirChat`, point de départ), `sculptures.ts` (registre slug → modèle), `decor.ts` (décor propre au musée, optionnel) et `musee.ts`, qui réunit le tout dans un `InterieurMusee` (`interieur/definition.ts`). Les œuvres sont les réussites imaginées du tableur « Brainstorming contenus musées », avec les mêmes slugs, titres et années que le seed du backend. **Ne jamais publier les notes de l'équipe** (« à préciser », « devra être », « Il faudra ») : un test le vérifie.
- **Page** : `pages/Musee<Nom>.tsx` n'est qu'une enveloppe de `interieur/PageInterieur.tsx` (`<PageInterieur musee={MUSEE_…} />`), plus une route chargée à la demande dans `router.tsx`. Ne jamais copier une page de musée : tout se règle par les données.
- **Salles petites et remplies** : peu d'espace vide. Les petits éléments de décor (`colonne`, `buste`, `vase`, `plante`, `tapis`, `accueil`, `applique`, `potelet`) se déclarent dans `decors` du plan ; leur encombrement au sol est pris en compte automatiquement et ils se posent au sol de leur salle (étage compris).
- **Pas de vide autour** : un dallage, un brouillard et un fond de la même couleur pierre (`COULEUR_DEHORS`) entourent le musée.
- **Moteur** (`musees/interieur/`) :
  - logique pure, testée sans WebGL : `deplacement.ts` (collisions, chemins entre salles, étages et rampes, touches ZQSD/WASD/flèches), `camera.ts` (vue 3/4, murs abaissés, transitions), `evenements.ts` (chat, déambulateur, agent ; hasard à graine `creerHasard`), `inspection.ts` (rotation trackball, rotation automatique, zoom), `cadrage.ts` (œuvre inspectée centrée dans la place libre), `qualite.ts` (niveau « léger ») ;
  - rendu : `creerScene.ts`, qui reçoit le plan, le registre de sculptures et le décor du musée ; briques communes générées dans le code dans `modeles/` (`decor.ts` : sols, dallage extérieur, murs, socles, bancs, tableaux, petits décors, arcs, verrière, massifs ; `personnages.ts` ; `sculptures.ts` : types et `creerSculpture` ; `fusion.ts`) ;
  - interface : `PageInterieur.tsx` (nuages d'arrivée compris), `SceneMusee.tsx`, `CartelOeuvre.tsx`, `Joystick.tsx` ;
  - `verifierPlan.ts` : tests communs à tous les plans (chaque œuvre dans sa salle, visible depuis un point libre, atteignable depuis le départ).
- **Inspection d'une œuvre** : l'œuvre se centre dans la place que laissent les panneaux marqués `data-panneau` (cartel, liste) et tourne seule autour de la verticale. Elle s'arrête pendant un glisser ou une touche, puis repart ; avec `prefers-reduced-motion`, elle ne tourne pas seule. Pas de boutons de vue dans le cartel : glisser, molette ou pincement, et clavier (flèches, `+`, `-`, `0`).
- **Étages** : une salle a une `altitude` (0 au rez-de-chaussée) et peut avoir une `rampe` (`de`, `a`, `hauteur`, éventuellement négative pour descendre, `axe` `'z'` par défaut ou `'x'`). Les salles ne se superposent jamais en plan : l'étage est ailleurs, posé sur un socle plein. Pas de marche de part et d'autre d'une porte (un test le vérifie pour le Met).
- **Décor propre** : `decor(plan, mats)` renvoie des `ObjetDecor` rattachés à une salle (affichés seulement quand elle est visible : celle du héros et ses voisines) ; `toit: true` les masque aussi dans la salle du héros et sous la caméra. `murVitre` retire le mur opaque d'un côté d'une salle (verrière de l'aile Dendour).
- **Nouvelle œuvre** : son entrée dans `oeuvres.ts`, son emplacement dans `plan.ts` et sa sculpture dans le registre du musée (au plus deux maillages, posée en y = 0, rayon < 0,8 m ; `rayon` élargit le socle d'une œuvre large). **Pas de marque protégée** (anneaux olympiques, logos, manettes existantes, croix rouge) ni de drapeau national.
- **Vue spectateur** : la caméra regarde toujours vers le nord. Les murs côté caméra s'abaissent, et les toits se masquent près de la caméra. **On n'ajoute pas de plafond.**
- **Budget de rendu** (mesuré avec `?perf` dans l'adresse) : moins de 150 appels de dessin et de 150 000 triangles. Aujourd'hui : environ 22 appels et 11 000 triangles au Louvre, 15 à 26 appels et 11 000 triangles au plus au Met (mesuré sur ordinateur et téléphone).
  - Matériaux Lambert (plus légers que Standard), et peu de visiteurs.
  - Les obstacles sont calculés une seule fois par plan.
  - Ce qui se répète est instancié (`InstancedMesh`), le reste est fusionné en un maillage à couleurs par sommet (`fusionner`), avec des matériaux partagés.
  - Aucune ombre en temps réel : des disques au sol.
  - Boucle de rendu en pause quand l'onglet est caché ; en inspection, on ne redessine que si l'œuvre bouge.
- **Hasard** : jamais `Math.random`, que Sonar signale comme point chaud de sécurité. Utiliser `creerHasard(graine)`.

### Casino (`frontend/src/casino/`)

La spécification [`docs/casino/cgi-casino.md`](docs/casino/cgi-casino.md) fait foi, complétée par les décisions de [`docs/casino/README.md`](docs/casino/README.md).

- Chaque musée a un jeu : Bonneteau (Europe), Fusée (Amérique du Nord), XXIe Siècle, un blackjack (Asie), Bluff (Afrique), Dés menteurs (Amérique du Sud). La liste et les continents sont dans `casino/musees.ts` ; le nom du musée est lu dans `components/planete/musees.ts`, jamais recopié.
- Accès : la fiche du musée propose « Jouer (gratuit) » ou « Débloquer le jeu (N tokens) », puis « Jouer ». Le jeu s'ouvre sur `/musees/:slug` ; un jeu non débloqué renvoie vers `/`. `/boutique` vend des boosters de cartes, `/secours` permet de regagner des tokens sans risque quand le solde est presque vide.
- **Vocabulaire** : la monnaie s'appelle « tokens », partout. Le joueur est tutoyé, y compris dans les règles (`casino/regles-jeux.ts`).
- **Un jeu = règles + hook + vue** : règles pures (`<jeu>.regles.ts`, `.ia.ts`, `.coach.ts`, sans React ni stockage), hook contrôleur `use<Jeu>.ts` (état, hasard, débits et crédits), vue `<Jeu>.tsx` qui ne fait qu'afficher et appeler les actions.
- Toute valeur d'économie ou de réglage est une constante de `casino/economie.config.ts`. Le hasard passe par l'interface `Hasard` (`casino/commun/hasard.ts`, `hasardCrypto` en vrai, `hasardSequence` dans les tests), tiré dans les gestionnaires d'événements, jamais dans un reducer.
- Tout reste dans le navigateur (`casino/sauvegarde/`, `localStorage`) : rien n'est envoyé au serveur. Si cela change, mettre à jour la politique de confidentialité.
- Illustrations des cartes : `assets/cartes/illustrations/<musee>-<rang>.webp` (WebP, pas de PNG : 50 PNG pesaient 27 Mo).

## Avant d'ouvrir une PR

- [ ] typecheck, tests et build passent dans `backend/` et `frontend/`
- [ ] tests ajoutés pour le nouveau code (couverture ≥ 80 %)
- [ ] check « SonarCloud (Quality Gate de la PR) » vert (pas de nouvelle alerte, couverture du nouveau code ≥ 80 %)
- [ ] aucun secret, aucun `.env` dans le diff
- [ ] `.github/workflows/appeler-tps-challenge.yml` intact
- [ ] PR petite, titre au format des commits ; description courte ou vide (le titre et les checks suffisent)
