# Catalogue back : NestJS 11, TypeORM 0.3, PostgreSQL 17, serveur MCP

Format de chaque entrée : **ce que c'est → pourquoi ça consomme → correctif**.
`[scanner]` : le script le signale comme candidat, à confirmer en lisant le code.
`[vérif. manuelle]` : à chercher soi-même.

Dans le back, le chemin chaud est **chaque requête HTTP** et **chaque appel d'outil MCP**. Les entrées F-JS-01 à F-JS-05 du catalogue front valent aussi ici.

## Base de données (B-DB)

### B-DB-01 Requêtes N+1 `[scanner]`
`findOne`, `findOneBy`, `find` ou `query` appelé dans une boucle, souvent pour charger la relation de chaque élément (les salles de chaque musée, les œuvres de chaque salle) → 1 + N allers-retours avec PostgreSQL →
charger en une requête :
```ts
// avant
for (const m of musees) m.salles = await salleRepo.findBy({ musee: { id: m.id } });
// après : jointure
const musees = await museeRepo.find({ relations: { salles: true } });
// ou : une requête IN puis regroupement en mémoire
const salles = await salleRepo.findBy({ musee: { id: In(musees.map((m) => m.id)) } });
```

### B-DB-02 Liste sans pagination `[scanner]`
`repo.find()` ou `getMany()` sans `take` sur un point d'API de liste → toute la table est lue, sérialisée en JSON et envoyée →
pagination `take`/`skip` avec une limite par défaut et un maximum validé dans le DTO (`@IsInt() @Min(1) @Max(100)`). Pour les longues listes, préférer la pagination par curseur (`where id > dernierId`).
À juger : une table de référence de quelques dizaines de lignes (les musées) peut rester sans pagination, mais doit alors être mise en cache (B-API-01).

### B-DB-03 Relations `eager: true` `[scanner]`
Une relation déclarée `eager: true` est chargée à **chaque** `find`, même quand l'appelant n'en a pas besoin → des jointures et des données en trop →
retirer `eager` et demander la relation explicitement (`relations: { … }`) là où elle sert.

### B-DB-04 Colonnes chargées sans être utilisées `[vérif. manuelle]`
`find()` qui ramène tous les champs (longues descriptions, URL d'images) pour une liste qui n'affiche que nom et id →
`select: { id: true, nom: true }`, ou un DTO de liste plus léger que le DTO de détail.

### B-DB-05 Clés étrangères et filtres sans index `[scanner]`
PostgreSQL **n'indexe pas automatiquement** les colonnes de clé étrangère. Une entité avec `@ManyToOne` sans `@Index` sur cette colonne → parcours complet de la table à chaque jointure ou filtre →
ajouter `@Index()` sur la colonne de jointure et sur les colonnes filtrées ou triées souvent. Vérifier avec `EXPLAIN (ANALYZE, BUFFERS)` (`mesure.md`) que le plan passe de `Seq Scan` à `Index Scan`.

### B-DB-06 Comptage séparé de la liste `[vérif. manuelle]`
`count()` puis `find()` pour paginer → deux requêtes →
`findAndCount()` avec `take`/`skip`.

### B-DB-07 Écritures une par une `[scanner]`
`save()` dans une boucle (le seed, par exemple) → une transaction et un aller-retour par ligne →
`repo.save(tableau)` ou `insert(tableau)` en un appel, éventuellement par paquets (`{ chunk: 500 }`).

### B-DB-08 `synchronize` actif en production `[scanner]`
`DB_SYNC` vaut `true` par défaut → au démarrage, TypeORM compare tout le schéma à la base et peut le modifier sans migration. Cela coûte à chaque redémarrage, et c'est aussi un risque de perte de données (voir l'audit sécurité) →
`synchronize: false` en prod, et migrations TypeORM générées et versionnées.

### B-DB-09 Journal SQL actif en production `[scanner]`
`logging: true` → chaque requête est écrite dans les journaux, ce qui produit des E/S et du volume de logs →
`logging: ['error', 'warn']` en prod, `true` seulement en dev.

### B-DB-10 Seed rejoué à chaque démarrage `[vérif. manuelle]`
Le seed JSON est relu et réinséré à chaque boot → E/S et écritures inutiles →
ne semer que si la table est vide, ou utiliser une commande dédiée lancée une fois.

## API et serveur (B-API)

### B-API-01 Données de référence recalculées à chaque requête `[vérif. manuelle]`
Musées, œuvres, salles et parcours viennent d'un seed et changent rarement, mais chaque `GET` interroge la base →
`CacheInterceptor` de `@nestjs/cache-manager` sur ces routes, avec un TTL, et un en-tête `Cache-Control: public, max-age=…` pour que le navigateur et nginx n'aient même plus à appeler. Express envoie déjà un ETag, donc une réponse 304 évite de retransférer le corps.

### B-API-02 Entrées/sorties synchrones dans un gestionnaire `[scanner]`
`readFileSync`, `writeFileSync` ou `existsSync` dans un service appelé par requête → le fil d'exécution unique de Node est bloqué pour tous les clients →
charger le fichier une fois au démarrage (`onModuleInit`) et le garder en mémoire, ou passer à `fs/promises`.

### B-API-03 Réponses non compressées `[vérif. manuelle]`
JSON volumineux envoyé brut → plus d'octets sur le réseau →
compresser **une seule fois, dans nginx** (voir I-NGX-01) plutôt que dans Nest **et** nginx. Ne pas ajouter le middleware `compression` à Nest si nginx compresse déjà.

### B-API-04 Absence de limite de débit `[vérif. manuelle]`
Aucune limite sur `/api` ni `/api/mcp` → un client en boucle, un robot ou une IA mal réglée peut faire tourner le serveur et la base sans fin →
`@nestjs/throttler` (`ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }])`), plus strict sur `/api/mcp`. C'est un gain pour la sobriété **et** pour la sécurité.

### B-API-05 Contrôle de santé trop fréquent ou trop lourd `[vérif. manuelle]`
`/api/health` qui lance une vraie requête lourde, appelé toutes les quelques secondes par Docker →
`SELECT 1` suffit ; intervalle de 30 s ou plus dans le `healthcheck`.

## Serveur MCP (B-MCP)

Chaque octet renvoyé par un outil MCP est lu par un modèle d'IA, donc il coûte aussi en calcul de l'autre côté.

### B-MCP-01 Outils qui renvoient des collections entières `[vérif. manuelle]`
Un outil « lister les œuvres » qui renvoie tout, avec tous les champs →
paramètre `limit` validé par Zod (`z.number().int().min(1).max(50).default(20)`), des champs résumés par défaut et un outil « détail » séparé.

### B-MCP-02 JSON indenté dans les réponses `[scanner]`
`JSON.stringify(x, null, 2)` dans la réponse d'un outil → des espaces facturés en tokens à chaque appel →
`JSON.stringify(x)` sans indentation.
