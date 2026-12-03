import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import TransitionNuages, { dureeNuages } from '../components/TransitionNuages';
import './Home.css';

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
      <div aria-hidden="true" className="accueil__planete" />
      <button
        type="button"
        onClick={() => setDepart(true)}
        disabled={depart}
        className="accueil__bouton relative rounded-full px-16 py-7 text-4xl font-extrabold tracking-wide text-indigo-950 md:px-24 md:py-9 md:text-6xl"
      >
        Explorer
      </button>
      {depart && <TransitionNuages phase="entree" />}
    </div>
  );
}
