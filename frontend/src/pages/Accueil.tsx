import { lazy, Suspense } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { introDejaVue } from '../intro';
import Home from './Home';

// Chargée à la demande : Three.js reste hors du bundle principal.
const Exploration = lazy(() => import('./Exploration'));

/** Page « / » : l'intro de l'astronaute à la première visite, puis directement la planète. */
export default function Accueil() {
  // S'abonne à l'adresse : la fin de l'intro renvoie sur « / » et doit afficher la planète.
  useLocation();
  if (!introDejaVue()) return <Home />;
  return (
    <Suspense fallback={null}>
      <Exploration />
    </Suspense>
  );
}

/** Ancienne adresse « /exploration » (et toute page inconnue) : retour à l'accueil, en gardant l'état transmis. */
export function VersAccueil() {
  const { state } = useLocation();
  return <Navigate to="/" replace state={state} />;
}
