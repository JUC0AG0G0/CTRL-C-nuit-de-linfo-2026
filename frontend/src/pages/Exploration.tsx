import { Link } from 'react-router-dom';
import { CONTINENTS } from '../components/planete/continents';
import Planete from '../components/planete/Planete';

export default function Exploration() {
  return (
    <article className="mx-auto max-w-5xl p-4">
      <h1>Exploration</h1>
      <p>Faites glisser la planète pour la tourner et découvrir ses cinq continents.</p>
      <Planete />
      <ul aria-label="Continents" className="mt-4 flex flex-wrap gap-4">
        {CONTINENTS.map((c) => (
          <li key={c.id} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block h-4 w-4 rounded-sm"
              style={{ backgroundColor: `#${c.couleur.toString(16).padStart(6, '0')}` }}
            />
            {c.nom}
          </li>
        ))}
      </ul>
      <p className="mt-4">
        <Link to="/">Retour à l'accueil</Link>
      </p>
    </article>
  );
}
