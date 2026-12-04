# Catalogue front : React 19, TypeScript, Vite 7, Three.js, navigateur

Format de chaque entrée : **ce que c'est → pourquoi ça consomme → correctif**.
`[scanner]` : le script le signale comme candidat, à confirmer en lisant le code.
`[vérif. manuelle]` : à chercher soi-même, le scanner ne le voit pas.

## TypeScript générique (F-JS)

### F-JS-01 Concaténation de chaînes dans une boucle `[scanner]`
`s += …` répété dans une boucle → chaque `+=` peut recréer une chaîne intermédiaire, ce qui alloue de la mémoire et donne du travail au ramasse-miettes →
accumuler dans un tableau puis faire un `join` une seule fois.
```ts
// avant
let html = ''; for (const o of oeuvres) html += `<li>${o.titre}</li>`;
// après
const html = oeuvres.map((o) => `<li>${o.titre}</li>`).join('');
```

### F-JS-02 Recherche linéaire dans une boucle (O(n²)) `[scanner]`
`.find`, `.includes`, `.indexOf` ou `.filter` sur un tableau, appelé à chaque itération d'une autre boucle → n × m comparaisons →
construire une `Map` ou un `Set` une fois avant la boucle.
```ts
// avant
salles.map((s) => ({ ...s, musee: musees.find((m) => m.id === s.museeId) }));
// après
const parId = new Map(musees.map((m) => [m.id, m]));
salles.map((s) => ({ ...s, musee: parId.get(s.museeId) }));
```
À juger : ce n'est pas rentable sous une dizaine d'éléments.

### F-JS-03 `await` séquentiel dans une boucle `[scanner]`
`for (…) { await fetch(…) }` sur des appels indépendants → le temps total est la somme des latences, et la connexion reste ouverte plus longtemps →
un seul appel groupé si l'API le permet, sinon `Promise.all` (avec une limite de concurrence si la liste est longue).

### F-JS-04 `JSON.parse` / `JSON.stringify` dans une boucle `[scanner]`
Sérialisation ou désérialisation répétée, souvent pour cloner un objet → beaucoup de CPU et d'allocations →
sortir l'appel de la boucle, ou utiliser `structuredClone` une fois, ou mieux, ne pas cloner du tout.

### F-JS-05 Chaînes de méthodes qui parcourent plusieurs fois `[vérif. manuelle]`
`.filter().map().filter()` sur un grand tableau, sur un chemin chaud → plusieurs passes et des tableaux intermédiaires →
une seule passe (`reduce` ou une boucle `for…of`), seulement si le tableau est grand et le code chaud.

## React 19 (F-REACT)

### F-REACT-01 Valeur de contexte recréée à chaque rendu `[scanner]`
`<Ctx value={{ etat, setEtat }}>` → un nouvel objet à chaque rendu du fournisseur, donc **tous** les consommateurs re-rendent (le contexte du casino en premier) →
mémoriser la valeur avec `useMemo`, ou séparer en deux contextes : l'état d'un côté, les actions stables de l'autre.
```tsx
const valeur = useMemo(() => ({ solde, miser }), [solde, miser]);
return <CasinoContext value={valeur}>{children}</CasinoContext>;
```

### F-REACT-02 Effet sans nettoyage `[scanner]`
`setInterval`, `addEventListener`, `requestAnimationFrame` ou un `ResizeObserver` créés dans un `useEffect` sans la fonction de retour qui les arrête → la tâche continue de tourner après le changement de page, et les écouteurs s'empilent à chaque montage →
retourner le nettoyage : `clearInterval`, `removeEventListener`, `cancelAnimationFrame`, `observer.disconnect()`.

### F-REACT-03 Calcul coûteux à chaque rendu `[vérif. manuelle]`
Un tri, un filtre ou un calcul sur une grande liste dans le corps du composant → il est refait à chaque frappe ou survol →
`useMemo` avec les bonnes dépendances, ou déplacer le calcul là où les données changent.

### F-REACT-04 Clés de liste instables `[vérif. manuelle]`
`key={index}` sur une liste qui change d'ordre, ou `key={Math.random()}` → React démonte et remonte les éléments au lieu de les réutiliser →
une clé métier stable (`oeuvre.id`).

### F-REACT-05 Timers qui tournent dans un onglet caché `[vérif. manuelle]`
`setInterval` d'animation ou de sondage actif même quand la page n'est pas visible →
écouter `visibilitychange` et suspendre quand `document.hidden` vaut vrai.

### F-REACT-06 Animations sans `prefers-reduced-motion` `[vérif. manuelle]`
Animations CSS infinies, ou animations sur des propriétés qui recalculent la mise en page (`top`, `width`, `margin`) → travail continu de mise en page et de peinture →
animer `transform` et `opacity`, couper les animations décoratives sous `@media (prefers-reduced-motion: reduce)`, et arrêter celles qui sont hors écran. Gain double : sobriété et accessibilité.

## Three.js (F-3D)

Mesurer avec le mode `?perf` du projet ou `renderer.info` (voir `mesure.md`).

### F-3D-01 `THREE.Clock` déprécié `[scanner]`
`new THREE.Clock()` → déprécié depuis r183 →
`THREE.Timer` : appeler `timer.update(timestamp)` en début d'image, puis `timer.getDelta()`. `timer.connect(document)` utilise l'API Page Visibility et évite un saut de temps énorme au retour sur l'onglet.
```ts
const timer = new THREE.Timer();
timer.connect(document);
renderer.setAnimationLoop((t) => { timer.update(t); const dt = timer.getDelta(); /* … */ });
```

### F-3D-02 Création d'objets dans la boucle de rendu `[scanner]`
`new THREE.Vector3()`, `new Matrix4()`, une géométrie ou un matériau créés dans la boucle d'animation → des allocations 60 fois par seconde, et des à-coups du ramasse-miettes →
créer ces objets une fois hors de la boucle et les réutiliser (`v.set(…)`, `.copy(…)`).

### F-3D-03 Ratio de pixels non plafonné `[scanner]`
`renderer.setPixelRatio(window.devicePixelRatio)` → sur un écran 3×, on calcule 9 fois plus de pixels qu'en 1× →
`renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))`, voire 1,5 pour les scènes lourdes.

### F-3D-04 Ressources GPU non libérées `[scanner]`
Un fichier crée un `WebGLRenderer`, des géométries, des matériaux ou des textures sans appeler `.dispose()` au démontage → la mémoire GPU fuit à chaque visite d'un musée →
au nettoyage : parcourir la scène (`scene.traverse`) et appeler `dispose()` sur chaque géométrie, matériau et texture, puis `renderer.dispose()`. Arrêter la boucle (`renderer.setAnimationLoop(null)`) et retirer les écouteurs. Vérifier que `renderer.info.memory` revient à 0.

### F-3D-05 Maillages répétés au lieu d'instances `[scanner]`
`new THREE.Mesh(…)` dans une boucle avec la même géométrie et le même matériau (arbres, bâtiments, cadres de tableaux) → un appel de dessin par objet →
`InstancedMesh` (un seul appel de dessin pour N objets), ou fusion des géométries statiques avec `mergeGeometries` de `three/addons/utils/BufferGeometryUtils.js`.

### F-3D-06 Rendu continu d'une scène immobile `[vérif. manuelle]`
La boucle redessine à 60 images par seconde même quand rien ne bouge → GPU et batterie sollicités en permanence →
rendre à la demande : dessiner seulement quand la caméra, les contrôles ou une animation changent (évènement `change` des contrôles), sinon ne rien faire.

### F-3D-07 Rendu quand le canvas est invisible `[vérif. manuelle]`
Canvas hors écran, masqué par une modale ou dans un onglet de fond →
mettre la boucle en pause avec un `IntersectionObserver` sur le canvas et l'évènement `visibilitychange`.

### F-3D-08 Ombres, antialiasing et lumières en trop `[vérif. manuelle]`
`shadowMap.enabled`, des ombres sur chaque objet, plusieurs lumières dynamiques → plusieurs passes de rendu supplémentaires →
ombres sur quelques objets seulement, `shadowMap.autoUpdate = false` pour une scène statique (puis `needsUpdate = true` au besoin), lumière précalculée dans les textures quand c'est possible.

### F-3D-09 Textures trop lourdes `[vérif. manuelle]`
Textures PNG ou JPG en 4K pour des objets petits à l'écran →
réduire la définition à la taille affichée, compresser en KTX2 (Basis) ou au moins en WebP, et partager les textures entre matériaux.

### F-3D-10 Géométries trop détaillées `[vérif. manuelle]`
`SphereGeometry(1, 128, 128)` pour une planète vue de loin → des triangles inutiles →
réduire les segments, ou utiliser des niveaux de détail (`THREE.LOD`).

## Build et chargement (F-BUILD)

### F-BUILD-01 Limite d'avertissement relevée au lieu de découper `[scanner]`
`chunkSizeWarningLimit` relevé dans `vite.config` → cela masque l'avertissement sans rien alléger →
découper le code ; ne relever la limite que pour un bloc déjà isolé et chargé à la demande (Three.js).

### F-BUILD-02 Three.js aspiré dans le bloc principal `[vérif. manuelle]`
Un module partagé (utilitaire, constante, type importé comme valeur) importe `three` et est utilisé par une page chargée d'emblée → toute la 3D est téléchargée sur l'accueil →
vérifier avec le visualiseur de blocs (`mesure.md`) que `three` n'apparaît que dans les blocs lazy, utiliser `import type` pour les types seuls, et déplacer les utilitaires 3D dans le dossier de la page 3D.

### F-BUILD-03 Modules complémentaires importés sans être utilisés `[vérif. manuelle]`
Imports `three/addons/...` (OrbitControls, loaders, post-traitement) restés après un essai →
supprimer les imports morts ; Sonar signale aussi les collections inutilisées.

### F-BUILD-04 Police chargée en entier `[vérif. manuelle]`
Plusieurs graisses de Fredoka importées (`@fontsource/fredoka/300.css`, `400`, `500`, `700`…) alors que deux suffisent →
n'importer que les graisses utilisées, ou une seule police variable (`@fontsource-variable/fredoka`).

### F-BUILD-05 Images sans chargement différé `[scanner]`
`<img>` sans `loading="lazy"`, sans dimensions, en PNG lourd →
`loading="lazy"` sous la ligne de flottaison, `width`/`height` pour éviter les sauts de mise en page, formats AVIF ou WebP.

## Réseau et stockage navigateur (F-NET, F-STORE)

### F-NET-01 API GitHub appelée à chaque visite `[scanner]`
`fetch('https://api.github.com/...contributors')` à chaque affichage de la page « À propos » → une requête réseau et une limite de 60 requêtes/h sans jeton →
mieux : générer la liste au build (script qui écrit un JSON statique servi avec les assets). Sinon : cache `localStorage` ou `sessionStorage` avec une date d'expiration (par exemple 24 h), et requête conditionnelle `If-None-Match` avec l'ETag reçu (réponse 304 sans corps).

### F-NET-02 Mêmes données demandées plusieurs fois `[vérif. manuelle]`
Plusieurs composants appellent le même point `/api/musees` au montage →
un seul chargement remonté dans un contexte ou un cache de requêtes ; profiter de l'en-tête `Cache-Control` renvoyé par le back.

### F-NET-03 Sondage périodique `[vérif. manuelle]`
`setInterval(fetch, …)` pour rafraîchir des données qui ne changent pas (musées et œuvres viennent d'un seed) →
charger une fois ; rafraîchir seulement sur une action de l'utilisateur.

### F-STORE-01 Écriture `localStorage` à chaque changement d'état `[scanner]`
`localStorage.setItem(clé, JSON.stringify(sauvegarde))` dans un effet qui se déclenche à chaque mise, chaque tour ou chaque image → sérialisation et écriture disque **synchrones** sur le fil principal →
regrouper les écritures (anti-rebond d'environ 500 ms, ou écriture sur `visibilitychange`/`pagehide`), et n'écrire que si la valeur a changé.

### F-STORE-02 Lecture `localStorage` répétée `[vérif. manuelle]`
`JSON.parse(localStorage.getItem(…))` dans le corps d'un composant → relu et re-parsé à chaque rendu →
lire une fois à l'initialisation (`useState(() => lire())`) et garder la valeur en mémoire.
