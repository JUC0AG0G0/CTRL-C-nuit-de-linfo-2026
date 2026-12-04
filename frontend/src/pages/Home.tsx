import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import TransitionVitesse, { dureeTransition } from '../components/TransitionVitesse';
import { retenirIntroVue } from '../intro';
import './Home.css';

const ATTENTE_DEPART_MS = 2500;
const AstronauteAccueil = lazy(() => import('../components/planete/AstronauteAccueil'));

const ETOILES = Array.from({ length: 68 }, (_, index) => ({
  id: index,
  gauche: (7 + index * (73.37 + index * 1.37)) % 100,
  haut: (13 + index * 31.71) % 100,
  taille: index % 17 === 0 ? 3 : 1 + (index % 3) / 2,
}));

export default function Home() {
  const navigate = useNavigate();
  const [depart, setDepart] = useState(false);

  useEffect(() => {
    const minuteur = setTimeout(() => setDepart(true), ATTENTE_DEPART_MS);
    return () => clearTimeout(minuteur);
  }, []);

  useEffect(() => {
    if (!depart) return;
    const minuteur = setTimeout(
      () => {
        retenirIntroVue();
        void navigate('/', { replace: true, state: { arriveeVitesse: true } });
      },
      dureeTransition('depart'),
    );
    return () => clearTimeout(minuteur);
  }, [depart, navigate]);

  return (
    <div className={`accueil ${depart ? 'accueil--depart' : ''}`}>
      <div className="accueil__ciel" aria-hidden="true">
        {ETOILES.map(({ id, gauche, haut, taille }) => (
          <span
            key={id}
            className="accueil__etoile"
            style={{ left: `${gauche}%`, top: `${haut}%`, width: taille, height: taille }}
          />
        ))}
        <div className="accueil__horizon" />
      </div>
      <Link to="/connexion" className="jouet-bouton accueil__profil px-4 py-2 no-underline">
        Mon profil
      </Link>
      <div className="accueil__contenu">
        <h1 className="jouet-titre accueil__titre">Le musée des réussites de l’Humanité</h1>
        <div className="accueil__flottaison" role="img" aria-label="Un astronaute flotte dans l’espace">
          <div className="accueil__envol">
            <div className="accueil__astronaute">
              <Suspense fallback={null}>
                <AstronauteAccueil depart={depart} />
              </Suspense>
            </div>
          </div>
        </div>
      </div>
      {depart && <TransitionVitesse phase="depart" />}
    </div>
  );
}
