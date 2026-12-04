import { Link } from 'react-router-dom';

/** Bouton commun des pages d'information pour revenir à la planète (page d'accueil). */
export default function RetourPlanete({ className = '' }: Readonly<{ className?: string }>) {
  return (
    <Link to="/" className={`jouet-bouton px-4 py-2 font-semibold no-underline ${className}`}>
      <span aria-hidden="true">← </span>Retour à la planète
    </Link>
  );
}
