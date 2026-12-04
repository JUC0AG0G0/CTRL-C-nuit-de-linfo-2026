---
name: greenskill-analyser
description: Éco-conception du code. Détecte et corrige les structures qui surconsomment CPU, mémoire, GPU, réseau ou entrées/sorties dans le front React/Three.js, le back NestJS/TypeORM et l'infra nginx/Docker/CI. À utiliser sur "/greenskill-analyser", "réduis la consommation de…", "rends ce code plus sobre", ou une demande d'audit éco-conception ou de surconsommation.
---

# GreenSkill : analyser et corriger la surconsommation

Ce skill repère les **eco-smells**, c'est-à-dire les structures de code qui font travailler la machine plus que nécessaire. Il les classe, puis les corrige en **prouvant** le gain par une mesure avant/après.

Notion centrale : le **chemin chaud**. C'est le code qui s'exécute souvent : à chaque image (boucle de rendu Three.js), à chaque rendu React, à chaque requête HTTP, à chaque itération d'une boucle sur des données. Un défaut sur un chemin chaud coûte des milliers de fois plus qu'un défaut exécuté une seule fois au démarrage. Chaque constat est situé par rapport au chemin chaud.

## Choisir la branche

- **Analyse** : l'utilisateur tape `/greenskill-analyser [zone]` ou demande un audit. On produit un rapport et on ne modifie aucun code.
- **Correction** : l'utilisateur dit « réduis la consommation de [code] », ou choisit des constats dans un rapport. On corrige en mesurant.
  Une demande de correction sans rapport préalable commence par l'analyse de la zone visée (étapes 1 à 4), puis enchaîne.

## Contraintes du projet (s'appliquent aux deux branches)

- `.github/workflows/appeler-tps-challenge.yml` reste intact : on n'y touche jamais.
- Une correction garde `npm run test:ci` vert, couverture ≥ 80 % (lignes, branches, fonctions), et `tsc --noEmit` sans erreur.
- Une correction respecte les règles Sonar déjà rencontrées : complexité cognitive basse, aucun ternaire imbriqué, promesses toujours gérées (`await` ou `.catch`), aucune API dépréciée, aucune collection inutilisée.
- Les conventions écrites du dépôt (`AGENTS.md`, `CLAUDE.md`, `.cursor/rules`) priment sur les catalogues de ce skill.

## Analyse

### 1. Délimiter la zone

Prendre la zone donnée en argument : un fichier, un dossier (`frontend`, `backend`, `nginx`, `.github`…) ou une référence Git. Pour une référence Git, on n'analyse que les fichiers modifiés depuis `<ref>`. Sans argument, prendre tout le dépôt.
Terminé quand la liste des fichiers à analyser est connue.

### 2. Lancer le scanner

```bash
node <dossier-du-skill>/scripts/scan.mjs <dossier-ou-fichier...> [--since <ref-git>] [--json]
# exemples : scan.mjs .   |   scan.mjs frontend backend   |   scan.mjs . --since main
```

Le scanner applique des règles par expressions régulières et sort des **candidats** au format `fichier:ligne [ID] message`. C'est un tri grossier et peu coûteux : il évite de lire tout le dépôt. Il se trompe parfois dans les deux sens.
Terminé quand la sortie du scanner est en main.

### 3. Confirmer avec les catalogues

Ouvrir uniquement les catalogues des piles présentes dans la zone :

- front (React, Vite, Three.js, navigateur) : [`references/catalogue-front.md`](references/catalogue-front.md)
- back (NestJS, TypeORM, PostgreSQL, MCP) : [`references/catalogue-back.md`](references/catalogue-back.md)
- infra (nginx, Docker, GitHub Actions) : [`references/catalogue-infra.md`](references/catalogue-infra.md)

Pour chaque candidat du scanner, lire le code autour et trancher entre **confirmé** et **faux positif**, en indiquant la raison. Ensuite, parcourir les entrées du catalogue marquées « vérif. manuelle » : le scanner ne sait pas les voir.
Terminé quand chaque candidat a un verdict et chaque entrée « vérif. manuelle » des catalogues ouverts a été examinée.

### 4. Classer

Pour chaque constat confirmé, noter :

- la **ressource** touchée : CPU, mémoire, GPU, réseau, E/S disque, base de données, CI ;
- la **fréquence** : chemin chaud (par image, par rendu, par requête, par itération) ou exécution unique ;
- la **certitude** : *certain* (le défaut est mécanique, par exemple `THREE.Clock` déprécié) ou *à juger* (dépend du volume réel de données ou d'usage) ;
- la **priorité** : P1 si le constat est sur un chemin chaud et certain, P2 si un seul des deux critères est rempli, P3 sinon.

### 5. Rédiger le rapport

Écrire `greenskill-rapport.md` à la racine du dépôt, sauf si l'utilisateur indique un autre emplacement, au format de [`references/rapport.md`](references/rapport.md). Dans la réponse, résumer en trois lignes : le nombre de constats par priorité et les trois P1 les plus coûteux. Proposer ensuite de corriger.
Terminé quand le rapport est écrit et chaque constat porte un ID de catalogue, un emplacement `fichier:ligne`, une priorité et un correctif proposé.

## Correction

Un constat à la fois, dans l'ordre des priorités. Pour chacun :

1. **Filet de sécurité.** Vérifier qu'un test Vitest couvre le comportement du code visé. Sinon, en écrire un qui fige le comportement actuel, et le voir passer *avant* toute modification. Une optimisation qui change le résultat est un bug.
2. **Mesure avant.** Choisir la mesure adaptée dans [`references/mesure.md`](references/mesure.md), la lancer et noter le chiffre exact avec la commande utilisée.
3. **Corriger** en suivant le correctif de l'entrée du catalogue. Garder le changement minimal et limité à ce constat.
4. **Vérifier.** Lancer le test du filet, `tsc --noEmit` et `npm run test:ci` dans le paquet touché. Tout doit être vert.
5. **Mesure après.** Relancer exactement la même mesure. Si le gain est nul ou négatif, annuler la correction et le noter dans le rapport : elle n'apporte rien.
6. **Consigner** dans la section « Corrections » du rapport : constat, avant, après, gain en %, et commande de mesure.

Terminé quand chaque constat retenu est soit corrigé avec un gain mesuré et des tests verts, soit annulé ou laissé avec sa raison écrite. Proposer un message de commit par constat, par exemple : `perf(front): limiter le ratio de pixels du rendu planète (F-3D-03)`.

## Sobriété de l'analyse elle-même

Un audit éco-conception doit lui-même consommer peu :

- scanner d'abord, puis lire seulement les fichiers signalés et ceux qu'exigent les entrées « vérif. manuelle » ;
- lancer chaque mesure lourde (build, Lighthouse, banc de charge) une fois avant et une fois après, pas en boucle ;
- exclure `node_modules`, `dist`, `coverage` et les fichiers générés (le scanner le fait déjà).
