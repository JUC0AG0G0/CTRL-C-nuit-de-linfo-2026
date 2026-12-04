# Catalogue infra : nginx, Docker, GitHub Actions

Format de chaque entrée : **ce que c'est → pourquoi ça consomme → correctif**.
`[scanner]` : le script le signale comme candidat. `[vérif. manuelle]` : à chercher soi-même.

Ne jamais modifier `.github/workflows/appeler-tps-challenge.yml`, même si une entrée s'y appliquerait.

## nginx (I-NGX)

### I-NGX-01 Pas de compression `[scanner]`
Aucune directive `gzip` dans la configuration → JS, CSS, JSON et SVG partent bruts, souvent 3 à 5 fois plus lourds →
le meilleur choix est de **compresser une fois au build** et de servir les fichiers précompressés. Ajouter un plugin de compression à Vite (par exemple `vite-plugin-compression2`) qui produit des `.gz` à côté des assets, puis :
```nginx
gzip_static on;          # sert le .gz précompressé s'il existe (module présent dans l'image nginx officielle)
gzip on;                 # repli à la volée pour le reste, dont les réponses /api
gzip_comp_level 5;
gzip_min_length 1024;
gzip_types text/css application/javascript application/json image/svg+xml text/plain;
gzip_vary on;
```
Brotli compresse mieux, mais il exige le module `ngx_brotli`, absent de l'image nginx officielle. C'est à envisager seulement si l'image est changée.

### I-NGX-02 `index.html` sans règle de cache `[scanner]`
Les assets hachés sont en cache pour un an (correct), mais `index.html` n'a pas de règle → le comportement du navigateur est imprévisible : soit une version périmée, soit des retéléchargements →
```nginx
location = /index.html { add_header Cache-Control "no-cache"; }   # revalide via ETag, réponse 304 si inchangé
location /assets/ { add_header Cache-Control "public, max-age=31536000, immutable"; }
```
`immutable` évite même la revalidation des assets hachés.

### I-NGX-03 Réponses API non mises en cache par le proxy `[vérif. manuelle]`
Les `GET` de données de référence repassent à chaque fois par Nest puis PostgreSQL →
respecter le `Cache-Control` envoyé par le back (B-API-01). En option, `proxy_cache` de courte durée sur `/api/musees` et les routes du même genre (jamais sur `/api/mcp`).

### I-NGX-04 Journal d'accès des assets statiques `[vérif. manuelle]`
Chaque fichier statique est écrit dans le journal d'accès →
`access_log off;` sur `/assets/`, ou un tampon (`access_log … buffer=32k`).

## Docker (I-DOCK)

### I-DOCK-01 Image non épinglée `[scanner]`
`image: dpage/pgadmin4:latest` ou une image sans tag → retéléchargée à chaque changement en amont, et build non reproductible →
épingler une version, idéalement avec le digest (`image@sha256:…`).

### I-DOCK-02 Service de dev présent en prod `[vérif. manuelle]`
pgAdmin ou des volumes de rechargement à chaud dans le Compose de prod → un conteneur qui tourne pour rien →
pgAdmin seulement dans le Compose de dev (ou derrière un `profile`).

### I-DOCK-03 Contexte de build trop gros `[vérif. manuelle]`
Pas de `.dockerignore`, ou un `.dockerignore` incomplet → `node_modules`, `.git`, `coverage` envoyés au démon à chaque build →
`.dockerignore` avec au moins `node_modules`, `dist`, `coverage`, `.git`, `*.log`.

### I-DOCK-04 Dépendances de dev dans l'image finale `[vérif. manuelle]`
`npm install` sans `--omit=dev` dans l'étape finale → image plus lourde, donc plus de stockage et de transfert à chaque déploiement →
`npm ci --omit=dev` dans l'étape d'exécution, et copier uniquement `dist` depuis l'étape de build.

### I-DOCK-05 Ordre des couches qui casse le cache `[vérif. manuelle]`
`COPY . .` avant `npm ci` → toute modification de code relance l'installation complète →
`COPY package*.json ./`, puis `RUN npm ci`, puis `COPY . .`.

## GitHub Actions (I-CI)

Chaque minute de runner consomme de l'énergie, sur le runner auto-hébergé aussi.

### I-CI-01 Exécutions redondantes `[scanner]`
Pas de bloc `concurrency` → plusieurs pushes rapprochés sur une PR lancent autant de pipelines complets →
```yaml
concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true
```
Pas de `cancel-in-progress` sur le workflow de déploiement : un déploiement interrompu laisse la prod dans un état incohérent.

### I-CI-02 Dépendances retéléchargées à chaque exécution `[scanner]`
`actions/setup-node` sans `cache: npm` → `npm ci` retélécharge tout →
`cache: npm` et `cache-dependency-path: frontend/package-lock.json` (et pareil pour `backend`).

### I-CI-03 Tout est relancé pour n'importe quel changement `[scanner]`
Un changement dans `frontend/` relance aussi les tests et le build du back →
filtres `paths:` par workflow, ou des jobs conditionnés à un détecteur de changements (par exemple `dorny/paths-filter`, épinglé par SHA).
À juger : ce filtre ne doit pas empêcher la Quality Gate Sonar d'être exigée sur la PR.

### I-CI-04 Action sur l'environnement Node 20 déprécié `[scanner]`
L'alerte de dépréciation de Node 20 vient de l'**environnement d'exécution de l'action** `setup-node`, pas de la version de Node du projet →
monter `actions/setup-node` vers une version majeure qui tourne sous Node 24, toujours épinglée par SHA (règle Sonar). Ce point relève de l'entretien plus que de la sobriété, mais il se corrige en même temps que I-CI-02.
