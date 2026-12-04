import { useEffect, useState } from 'react';
import { legalInfo } from '../legal-info';

type Contributor = { login: string; html_url: string; avatar_url: string; type: string; contributions?: number };

const COULEURS = ['#ffd84d', '#8fd3ff', '#ffb3c7', '#a7e8a1', '#d4b8ff'] as const;

/** « 1 contribution », « 12 contributions » ; rien si l'API ne donne pas le nombre. */
export function texteContributions(nombre?: number) {
  if (!nombre) return null;
  return `${nombre} contribution${nombre > 1 ? 's' : ''}`;
}

const CACHE_KEY = 'github-contributors';

// Liste des contributeurs du dépôt GitHub (le dépôt doit être public pour que l'API réponde).
export default function Contributors() {
  const [contributors, setContributors] = useState<Contributor[]>([]);

  useEffect(() => {
    try {
      const cached = sessionStorage.getItem(CACHE_KEY);
      if (cached) {
        setContributors(JSON.parse(cached) as Contributor[]);
        return;
      }
    } catch {
      // stockage indisponible : on interroge l'API
    }

    fetch(`https://api.github.com/repos/${legalInfo.repo}/contributors?per_page=100`)
      .then((response) => (response.ok ? response.json() : []))
      .then((data: Contributor[]) => {
        const users = data.filter((contributor) => contributor.type === 'User');
        setContributors(users);
        try {
          sessionStorage.setItem(CACHE_KEY, JSON.stringify(users));
        } catch {
          // ignoré
        }
      })
      .catch(() => {
        // pas de réseau ou limite de l'API atteinte : on n'affiche rien
      });
  }, []);

  if (contributors.length === 0) return null;

  return (
    <section aria-labelledby="titre-contributeurs" className="flex flex-col gap-3">
      <h3 id="titre-contributeurs" className="m-0 text-xl font-bold">
        L’équipe derrière le musée{' '}
        <span className="jouet-pastille bg-[var(--soleil)] align-middle text-sm">{contributors.length}</span>
      </h3>
      <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3">
        {contributors.map((contributor, rang) => (
          <li key={contributor.login}>
            <a
              href={contributor.html_url}
              target="_blank"
              rel="noreferrer"
              className="jouet-bouton flex h-full flex-col items-center gap-2 p-3 text-center no-underline"
            >
              <img
                src={contributor.avatar_url}
                alt=""
                width={64}
                height={64}
                loading="lazy"
                className="h-16 w-16 rounded-full border-[3px] border-[var(--encre)]"
                style={{ backgroundColor: COULEURS[rang % COULEURS.length] }}
              />
              <span className="font-bold break-all">{contributor.login}</span>
              {texteContributions(contributor.contributions) && (
                <span className="text-xs opacity-75">{texteContributions(contributor.contributions)}</span>
              )}
              <span className="sr-only">(profil GitHub, nouvel onglet)</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
