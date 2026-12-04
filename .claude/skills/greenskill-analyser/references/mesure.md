# Mesurer avant et après

Règle : **même commande, même machine, mêmes données**, avant et après. Pour un chiffre qui varie (temps, débit), faire 3 essais et garder la médiane. Noter la commande exacte dans le rapport pour que le gain puisse être rejoué.

Choisir la mesure la plus proche de la ressource touchée par le constat.

## CPU d'une fonction (F-JS, B-DB en mémoire)

Banc d'essai Vitest, déjà installé :
```ts
// frontend/src/xxx.bench.ts
import { bench, describe } from 'vitest';
describe('jointure salles/musées', () => {
  bench('avant : find dans map', () => { /* ancienne version */ });
  bench('après : Map', () => { /* nouvelle version */ });
});
```
```bash
npx vitest bench --run src/xxx.bench.ts
```
Relever les opérations par seconde (`hz`). Utiliser des données de taille réaliste, par exemple le seed JSON du back. Supprimer le fichier `.bench.ts` après la mesure, ou le garder hors de la couverture.

## Nombre d'appels (N+1, `localStorage`, `fetch`, rendus React)

Compter dans un test Vitest, ce qui donne un chiffre exact et reproductible :
```ts
const setItem = vi.spyOn(Storage.prototype, 'setItem');
// … jouer 10 tours de casino …
expect(setItem).toHaveBeenCalledTimes(1);           // après correction
```
- `fetch` : `vi.spyOn(globalThis, 'fetch')`.
- Requêtes SQL : activer temporairement `logging: ['query']` avec un logger personnalisé qui incrémente un compteur, appeler le service, puis lire le compteur. Résultat attendu : 1 + N avant, 1 ou 2 après.
- Rendus React : un composant enfant qui incrémente un compteur à chaque rendu, ou le Profiler de React DevTools (« Highlight updates »).

## Poids du front (F-BUILD)

```bash
cd frontend && npx vite build                 # Vite affiche la taille de chaque bloc et sa taille gzip
npx vite-bundle-visualizer                     # carte visuelle de ce que contient chaque bloc
```
Relever la taille gzip du bloc d'entrée et la taille totale. Pour F-BUILD-02, le bloc d'entrée doit être nettement plus léger après la correction.

Page complète (après `docker compose up` ou `vite preview`) :
```bash
npx lighthouse http://localhost:8080 --only-categories=performance --output=json --output-path=./lh.json --quiet --chrome-flags="--headless"
```
Relever `total-byte-weight`, `total-blocking-time` et le score de performance.

## Rendu 3D (F-3D)

- Ouvrir la page avec `?perf` et relever les appels de dessin et les triangles affichés.
- Ou, dans la console : `renderer.info.render.calls`, `renderer.info.render.triangles`.
- **Fuite GPU** (F-3D-04) : relever `renderer.info.memory.geometries` et `.textures`, entrer puis sortir 5 fois d'un musée, et relever de nouveau. Avant correction, le chiffre grimpe ; après, il reste stable.
- **Charge en continu** (F-3D-06, F-3D-07) : dans Chrome DevTools, onglet Performance, enregistrer 10 s scène immobile et relever le temps CPU passé dans les scripts et le GPU. Après le passage au rendu à la demande, il doit être proche de zéro.
- **Ratio de pixels** (F-3D-03) : sur un écran haute densité, `renderer.getDrawingBufferSize(new THREE.Vector2())` donne le nombre de pixels réellement calculés.

## Réseau (F-NET, B-API-03, I-NGX)

```bash
# taille transférée, avec et sans compression
curl -s -o /dev/null -w '%{size_download}\n' -H 'Accept-Encoding: gzip' http://localhost:8080/assets/index-XXXX.js
curl -s -o /dev/null -w '%{size_download}\n' http://localhost:8080/assets/index-XXXX.js
# en-têtes de cache
curl -sI http://localhost:8080/index.html | grep -i -E 'cache-control|etag|content-encoding'
```
Pour les requêtes du navigateur, l'onglet Réseau de DevTools donne le nombre de requêtes et les octets transférés au chargement de la page.

## Back et base (B-DB, B-API)

Débit et latence d'une route :
```bash
npx autocannon -c 20 -d 10 http://localhost:3000/api/musees
```
Relever les requêtes par seconde et la latence p99.

Plan d'exécution (B-DB-05) :
```bash
docker compose exec postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  -c "EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM salle WHERE musee_id = 1;"
```
Avant : `Seq Scan`. Après : `Index Scan` ou `Bitmap Index Scan`, avec un temps et un nombre de buffers plus bas. Les noms de tables et de colonnes sont à adapter aux entités.

## Infra (I-DOCK, I-CI)

```bash
docker image ls --format '{{.Repository}}:{{.Tag}} {{.Size}}'
gh run list --workflow <fichier.yml> --limit 10 --json createdAt,updatedAt,conclusion
```
Relever la taille des images, et la durée moyenne des exécutions avant et après (cache npm, `concurrency`, filtres `paths`).
