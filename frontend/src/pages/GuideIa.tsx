import { type ReactNode, useState } from 'react';
import { Link } from 'react-router-dom';
import PageInfo, { Section } from '../components/PageInfo';
import { legalInfo } from '../legal-info';

// Version web de docs/guide-mcp.md : brancher un assistant IA sur le serveur MCP du musée.

export const URL_MCP = `${legalInfo.siteUrl}/api/mcp`;

const OUTILS: ReadonlyArray<{ nom: string; role: string; jeton: boolean }> = [
  { nom: 'lister_musees', role: 'Liste les musées de la planète', jeton: false },
  { nom: 'voir_musee', role: 'Montre un musée et ses salles', jeton: false },
  { nom: 'lister_salles', role: 'Liste les salles du musée et leur thème', jeton: false },
  { nom: 'voir_salle', role: 'Montre une salle et ses œuvres', jeton: false },
  { nom: 'chercher_oeuvre', role: 'Cherche des œuvres par mot, musée, salle ou année', jeton: false },
  { nom: 'voir_oeuvre', role: 'Donne la fiche complète d’une œuvre', jeton: false },
  { nom: 'proposer_visite', role: 'Compose une visite guidée selon des thèmes et une durée', jeton: false },
  { nom: 'enregistrer_visite', role: 'Publie une visite sur le site et renvoie son lien', jeton: true },
];

const CONFIG_VSCODE = `{
  "inputs": [{ "id": "jeton-musee", "type": "promptString", "description": "Jeton MCP du musée", "password": true }],
  "servers": {
    "musee": {
      "type": "http",
      "url": "${URL_MCP}",
      "headers": { "Authorization": "Bearer \${input:jeton-musee}" }
    }
  }
}`;

const CONFIG_CURSOR = `{
  "mcpServers": {
    "musee": {
      "url": "${URL_MCP}",
      "headers": { "Authorization": "Bearer <jeton>" }
    }
  }
}`;

const EXEMPLES = [
  'Quelles salles y a-t-il dans le musée ?',
  'Qu’est-ce que l’Humanité a réussi en 2015 ?',
  'Raconte-moi la première fusion nucléaire à gain net.',
  'Prépare-moi une visite de 20 minutes sur l’espace et la santé pour un enfant de 10 ans.',
  'Publie cette visite sur le site. (avec jeton)',
];

export default function GuideIa() {
  return (
    <PageInfo
      titre="Brancher une IA sur le musée"
      chapo={
        <>
          <p className="m-0 text-lg">
            Le musée a un serveur <strong>MCP</strong> : une fois branché, ton assistant IA (Claude, ChatGPT, VS Code,
            Cursor…) peut explorer le musée et composer des visites guidées pour toi.
          </p>
          <p className="m-0">Adresse du serveur :</p>
          <Code>{URL_MCP}</Code>
          <BoutonCopier texte={URL_MCP} />
          <p className="m-0 text-sm">
            Cette adresse sert aux clients MCP. Pour visiter le musée dans ton navigateur,{' '}
            <Link to="/">ouvre l’accueil du site</Link>.
          </p>
          <p className="m-0 text-sm">
            Claude et ChatGPT se connectent depuis leurs propres serveurs : donne-leur cette adresse en ligne, jamais{' '}
            <code>localhost</code>.
          </p>
        </>
      }
    >
      <Section titre="Ce que l’IA peut faire">
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {OUTILS.map((outil) => (
            <li key={outil.nom} className="flex flex-wrap items-center gap-2">
              <code className="jouet-pastille bg-white">{outil.nom}</code>
              <span>{outil.role}</span>
              {outil.jeton && <span className="jouet-pastille bg-[var(--soleil)]">jeton requis</span>}
            </li>
          ))}
        </ul>
        <Remarque>
          Une visite publiée par une IA a sa propre page, dont l’IA te donne le lien. Pour éviter le spam, elle
          n’apparaît pas dans la liste des{' '}
          <Link to="/parcours" className="underline">
            Visites guidées
          </Link>{' '}
          du musée.
        </Remarque>
      </Section>

      <Section titre="Claude">
        <Etapes>
          <li>
            Ouvre <strong>Customize &gt; Connectors</strong> et clique sur <strong>Add custom connector</strong>.
          </li>
          <li>
            Colle l’adresse du serveur, sans rien remplir côté OAuth, puis clique sur <strong>Add</strong>.
          </li>
          <li>
            Dans une conversation, active le connecteur avec le bouton <strong>+</strong>.
          </li>
        </Etapes>
        <Remarque>
          Avec cette configuration sans jeton, la lecture fonctionne ; pour publier une visite, il faut un client qui
          envoie l’en-tête <code>Authorization: Bearer &lt;jeton&gt;</code>.
        </Remarque>
      </Section>

      <Section titre="ChatGPT">
        <Etapes>
          <li>
            Active le mode développeur (abonnement payant) :{' '}
            <strong>Settings &gt; Connectors &gt; Advanced &gt; Developer mode</strong>.
          </li>
          <li>
            Crée un connecteur avec l’adresse du serveur et l’authentification <strong>No Authentication</strong>.
          </li>
          <li>Active-le dans une conversation.</li>
        </Etapes>
        <Remarque>
          Avec cette configuration sans jeton, la lecture fonctionne ; pour publier une visite, il faut un client qui
          envoie l’en-tête <code>Authorization: Bearer &lt;jeton&gt;</code>.
        </Remarque>
      </Section>

      <Section titre="VS Code (lecture et écriture)">
        <p className="m-0">
          Crée <code>.vscode/mcp.json</code>. Le jeton est demandé au lancement et n’est jamais écrit dans le fichier.
        </p>
        <Code>{CONFIG_VSCODE}</Code>
      </Section>

      <Section titre="Cursor (lecture et écriture)">
        <p className="m-0">
          Dans <code>.cursor/mcp.json</code> (ne le partage pas s’il contient le jeton) :
        </p>
        <Code>{CONFIG_CURSOR}</Code>
      </Section>

      <Section titre="Le jeton">
        <p className="m-0">
          Sans jeton, tous les outils de lecture marchent. Seule la publication de visites le demande : en local il
          vaut <code>dev</code>. En ligne, la personne chargée du déploiement configure <code>MCP_TOKEN</code> et peut
          te donner un accès si tu dois publier. Ce jeton n’est pas le mot de passe du VPS ; ne le partage jamais
          publiquement.
        </p>
      </Section>

      <Section titre="Exemples de demandes">
        <ul className="m-0 flex flex-col gap-1 pl-5">
          {EXEMPLES.map((exemple) => (
            <li key={exemple}>« {exemple} »</li>
          ))}
        </ul>
      </Section>

      <Section titre="En cas de problème">
        <ul className="m-0 flex flex-col gap-1 pl-5">
          <li>
            Ouvrir l’adresse MCP dans le navigateur affiche normalement « utilisez POST » (405). Cela confirme que la
            route répond. Pour tester les outils, connecte un client MCP et lance <code>lister_musees</code>.
          </li>
          <li>
            « Écriture refusée » : le client n’envoie pas un jeton valide, ou aucun jeton n’est configuré côté serveur.
            Demande à la personne chargée du déploiement de vérifier ce point.
          </li>
          <li>Claude ou ChatGPT ne se connectent pas : vérifie que tu as donné l’adresse en ligne.</li>
        </ul>
      </Section>

    </PageInfo>
  );
}

function Etapes({ children }: Readonly<{ children: ReactNode }>) {
  return <ol className="m-0 flex flex-col gap-1 pl-5">{children}</ol>;
}

function Remarque({ children }: Readonly<{ children: ReactNode }>) {
  return <p className="m-0 text-sm font-semibold">{children}</p>;
}

/** Copie l'adresse du serveur : le presse-papiers peut être refusé (http, permissions). */
function BoutonCopier({ texte }: Readonly<{ texte: string }>) {
  const [etat, setEtat] = useState<'repos' | 'copie' | 'echec'>('repos');

  const copier = () => {
    const presse = navigator.clipboard as Clipboard | undefined;
    if (!presse) {
      setEtat('echec');
      return;
    }
    presse.writeText(texte).then(
      () => setEtat('copie'),
      () => setEtat('echec'),
    );
  };

  const libelles = { copie: 'Adresse copiée', echec: 'Copie impossible : sélectionne l’adresse' };
  return (
    <div className="flex items-center gap-3">
      <button type="button" className="jouet-bouton px-4 py-1 text-sm" onClick={copier}>
        Copier l’adresse
      </button>
      <span className="text-sm" role="status">
        {etat === 'repos' ? '' : libelles[etat]}
      </span>
    </div>
  );
}

function Code({ children }: Readonly<{ children: string }>) {
  return (
    <pre className="m-0 overflow-x-auto rounded-xl bg-[var(--encre)] p-4 text-sm text-white">
      <code>{children}</code>
    </pre>
  );
}
