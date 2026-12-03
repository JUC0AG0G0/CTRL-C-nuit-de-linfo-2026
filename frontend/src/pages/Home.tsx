import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import TransitionNuages, { dureeNuages } from '../components/TransitionNuages';
import './Home.css';

// Étoiles du ciel : [gauche %, haut %, taille px].
const ETOILES: ReadonlyArray<readonly [number, number, number]> = [
  [12, 18, 2],
  [28, 72, 3],
  [44, 30, 2],
  [63, 14, 4],
  [78, 46, 2],
  [90, 24, 3],
  [8, 58, 2],
  [54, 56, 2],
  [35, 8, 2],
  [70, 34, 2],
];

export default function Home() {
  const navigate = useNavigate();
  const [depart, setDepart] = useState(false);

  // Les nuages couvrent l'écran, puis on change de page derrière eux.
  useEffect(() => {
    if (!depart) return;
    const minuteur = setTimeout(() => navigate('/exploration', { state: { nuages: true } }), dureeNuages());
    return () => clearTimeout(minuteur);
  }, [depart, navigate]);

  return (
    <div className="accueil fixed inset-0 flex items-center justify-center overflow-hidden">
      <h1 className="sr-only">CTRL+C : le musée des réussites de l'Humanité</h1>
      <div aria-hidden="true">
        {ETOILES.map(([gauche, haut, taille]) => (
          <span
            key={`${gauche}-${haut}`}
            className="accueil__etoile"
            style={{ left: `${gauche}%`, top: `${haut}%`, width: taille, height: taille }}
          />
        ))}
        <div className="accueil__planete" />
      </div>
      <button
        type="button"
        onClick={() => setDepart(true)}
        disabled={depart}
        className="accueil__bouton relative rounded-full px-16 py-7 text-4xl font-extrabold tracking-wide text-indigo-950 md:px-24 md:py-9 md:text-6xl"
      >
        Explorer
      </button>
      <Link to="/connexion" className="jouet-bouton absolute top-3 right-3 px-4 py-2 no-underline">
        Mon profil
      </Link>
      {depart && <TransitionNuages phase="entree" />}
    </div>
  );
}
