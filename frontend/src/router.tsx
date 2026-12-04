import { createBrowserRouter } from 'react-router-dom';
import Layout from './components/Layout';
import APropos from './pages/APropos';
import Confidentialite from './pages/Confidentialite';
import Connexion from './pages/Connexion';
import Home from './pages/Home';
import MentionsLegales from './pages/MentionsLegales';

// Une ligne par page : ajoute ta route ici.
export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'connexion', element: <Connexion /> },
      { path: 'a-propos', element: <APropos /> },
      { path: 'mentions-legales', element: <MentionsLegales /> },
      { path: 'confidentialite', element: <Confidentialite /> },
      // Chargée à la demande : Three.js reste hors du bundle principal.
      {
        path: 'exploration',
        lazy: () => import('./pages/Exploration').then((m) => ({ Component: m.default })),
      },
      // Intérieurs des musées, chargés à la demande eux aussi.
      {
        path: 'musee/louvre',
        lazy: () => import('./pages/MuseeLouvre').then((m) => ({ Component: m.default })),
      },
      {
        path: 'musee/metropolitan',
        lazy: () => import('./pages/MuseeMetropolitan').then((m) => ({ Component: m.default })),
      },
      {
        path: 'musee/musee-du-palais',
        lazy: () => import('./pages/MuseeDuPalais').then((m) => ({ Component: m.default })),
      },
    ],
  },
]);
