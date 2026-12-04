import { Link, useLocation } from 'react-router-dom';

const LIENS = [
  { chemin: '/a-propos', texte: 'À propos' },
  { chemin: '/mentions-legales', texte: 'Mentions légales' },
  { chemin: '/confidentialite', texte: 'Confidentialité' },
  { chemin: '/guide-ia', texte: 'Guide IA' },
] as const;

/**
 * Liens vers les pages d'information, en bas de chaque page.
 * Sur la planète et dans les musées en 3D, ils laissent la place à la liste rabattable
 * (continents ou œuvres) sur petit écran.
 */
export default function PiedDePage() {
  const { pathname } = useLocation();
  const pleinEcran = pathname === '/' || pathname.startsWith('/musee/');
  const masqueSurMobile = pleinEcran ? 'hidden md:flex' : 'flex';

  return (
    <footer
      className={`${masqueSurMobile} fixed bottom-2 left-1/2 z-20 -translate-x-1/2 rounded-full border-2 border-[var(--encre)] bg-[var(--creme)] px-3 py-1 text-xs whitespace-nowrap`}
    >
      <nav aria-label="Informations sur le site">
        <ul className="m-0 flex list-none gap-3 p-0">
          {LIENS.map((lien) => (
            <li key={lien.chemin}>
              <Link to={lien.chemin} className="font-semibold underline">
                {lien.texte}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  );
}
