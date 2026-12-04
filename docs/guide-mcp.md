# Brancher une IA sur le musée (MCP)

Le musée des réussites de l'Humanité expose un serveur **MCP** (Model Context Protocol). Une fois branché, un assistant IA (Claude, ChatGPT, VS Code, Cursor…) peut explorer le musée et composer des visites guidées en langage naturel.

Cette page existe aussi sur le site : `/guide-ia`.

## L'adresse du serveur

| Environnement | Adresse |
| --- | --- |
| En ligne | `https://ctrlc-ndi-2026.julescorneille.fr/api/mcp` |
| En local (dev) | `http://localhost:3000/api/mcp` |

Pour visiter le musée dans un navigateur, ouvre `https://ctrlc-ndi-2026.julescorneille.fr/`. L'adresse qui finit par `/api/mcp` sert à configurer un **client MCP** : ce n'est pas une page du site. L'ouvrir directement dans un navigateur envoie une requête `GET` et affiche normalement une erreur **405 « utilisez POST »**.

Claude et ChatGPT se connectent depuis leurs propres serveurs : ils ont besoin de l'adresse **en ligne**, pas de `localhost`.

## Ce que l'IA peut faire

| Outil | Rôle | Jeton |
| --- | --- | --- |
| `lister_musees` | Liste les musées de la planète | Non |
| `voir_musee` | Montre un musée et ses salles | Non |
| `lister_salles` | Liste les salles du musée et leur thème | Non |
| `voir_salle` | Montre une salle et ses œuvres | Non |
| `chercher_oeuvre` | Cherche des œuvres par mot, musée, salle ou année | Non |
| `voir_oeuvre` | Donne la fiche complète d'une œuvre | Non |
| `proposer_visite` | Compose une visite guidée selon des thèmes et une durée | Non |
| `enregistrer_visite` | Publie une visite sur le site et renvoie son lien | Oui |

L'IA désigne les musées, les salles et les œuvres par leur nom (« Le Louvre », « Physique », « Les vaccins à ARN messager »), accents et majuscules ignorés. Les réponses ne contiennent que le contenu du musée : aucun identifiant ni champ technique de notre base.

## Claude

1. Ouvre **Customize > Connectors** et clique sur **Add custom connector**.
2. Colle l'adresse en ligne du serveur, sans rien remplir côté OAuth, puis clique sur **Add**.
3. Dans une conversation, active le connecteur avec le bouton **+**.

Avec cette configuration sans jeton, les outils de lecture fonctionnent et `enregistrer_visite` est refusé. Pour publier, il faut un client configuré pour envoyer l'en-tête `Authorization: Bearer <jeton>`.

## ChatGPT

1. Active le **mode développeur** (abonnement payant) : **Settings > Connectors > Advanced > Developer mode**.
2. Crée un connecteur avec l'adresse en ligne du serveur et l'authentification **No Authentication**.
3. Active-le dans une conversation.

Avec cette configuration sans jeton, les outils de lecture fonctionnent et `enregistrer_visite` est refusé. Pour publier, il faut un client configuré pour envoyer l'en-tête `Authorization: Bearer <jeton>`.

## VS Code (lecture et écriture)

Crée `.vscode/mcp.json`. Le jeton est demandé au lancement et n'est jamais écrit dans le fichier :

```json
{
  "inputs": [{ "id": "jeton-musee", "type": "promptString", "description": "Jeton MCP du musée", "password": true }],
  "servers": {
    "musee": {
      "type": "http",
      "url": "https://ctrlc-ndi-2026.julescorneille.fr/api/mcp",
      "headers": { "Authorization": "Bearer ${input:jeton-musee}" }
    }
  }
}
```

## Cursor (lecture et écriture)

Dans `.cursor/mcp.json` (ne le commite pas s'il contient le jeton) :

```json
{
  "mcpServers": {
    "musee": {
      "url": "https://ctrlc-ndi-2026.julescorneille.fr/api/mcp",
      "headers": { "Authorization": "Bearer <jeton>" }
    }
  }
}
```

## MCP Inspector (pour tester)

1. Lance `npx @modelcontextprotocol/inspector`.
2. Ajoute un serveur **Streamable HTTP** avec l'adresse du serveur.
3. Pour l'écriture, ajoute l'en-tête `Authorization` = `Bearer <jeton>` dans **Custom Headers**.
4. Connecte-le, puis ouvre l'onglet **Tools** et lance `lister_musees` pour vérifier que le serveur répond réellement.

## Les visites publiées

Quand l'utilisateur confirme, `enregistrer_visite` crée la visite et renvoie son lien, de la forme `https://ctrlc-ndi-2026.julescorneille.fr/parcours/<slug>`. La page affiche les étapes, la durée et le badge **« Composée par une IA »**.

Pour éviter le spam, ces visites ne sont pas listées sur `/parcours`, qui ne montre que les visites préparées par l'équipe du musée : on y accède par leur lien.

## Le jeton

- **En local** : il vaut `dev` (en-tête `Authorization: Bearer dev`).
- **En ligne** : le back lit `MCP_TOKEN` dans les variables d'environnement du serveur (fichier `.env` à côté de `docker-compose.prod.yml`), pas dans le secret GitHub, qui ne sert qu'à la CI. Après un changement, il faut recréer le conteneur du back : `docker compose -f docker-compose.prod.yml up -d backend`. La personne chargée du déploiement peut vérifier sa présence avec `docker compose -f docker-compose.prod.yml exec backend printenv MCP_TOKEN`. Si tu as besoin de publier une visite depuis un client MCP, demande-lui comment obtenir un accès ; ne partage jamais le jeton publiquement.

Le jeton MCP n'est pas le mot de passe du VPS. Sans jeton, tous les outils de lecture marchent ; seul `enregistrer_visite` est refusé. Si aucun `MCP_TOKEN` n'est configuré côté serveur, la publication reste désactivée.

## Exemples de demandes

- « Quelles salles y a-t-il dans le musée ? »
- « Qu'est-ce que l'Humanité a réussi en 2015 ? »
- « Raconte-moi la première fusion nucléaire à gain net. »
- « Prépare-moi une visite de 20 minutes sur l'espace et la santé pour un enfant de 10 ans. »
- « Publie cette visite sur le site. » (avec jeton) : l'IA montre d'abord un récapitulatif, puis publie la visite après ton accord et renvoie son lien.

## En cas de problème

- **L'adresse `/api/mcp` affiche 405 « utilisez POST » dans le navigateur** : c'est attendu, car le navigateur envoie `GET`. Cela confirme que la route répond, mais ne teste ni les outils ni le jeton. Pour tester la lecture, connecte un client MCP et lance `lister_musees`.
- **« Écriture refusée »** : le client n'envoie pas un jeton valide, ou le back n'a pas reçu `MCP_TOKEN` (absent du `.env` du serveur, ou conteneur non recréé depuis l'ajout). Vérifie aussi que tu as collé la valeur seule, sans `MCP_TOKEN=` ni guillemets.
- **Claude ou ChatGPT n'arrivent pas à se connecter** : vérifie que tu as donné l'adresse en ligne, pas `localhost`.
