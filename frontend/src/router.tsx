import { createBrowserRouter } from 'react-router-dom';
import Layout from './components/Layout';
import APropos from './pages/APropos';
import Confidentialite from './pages/Confidentialite';
import Home from './pages/Home';
import MentionsLegales from './pages/MentionsLegales';

// Une ligne par page : ajoute ta route ici.
export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'a-propos', element: <APropos /> },
      { path: 'mentions-legales', element: <MentionsLegales /> },
      { path: 'confidentialite', element: <Confidentialite /> },
      // Chargée à la demande : Three.js reste hors du bundle principal.
      {
        path: 'exploration',
        lazy: () => import('./pages/Exploration').then((m) => ({ Component: m.default })),
      },
      { path: 'visite/:musee?', lazy: () => import('./pages/Visite').then((m) => ({ Component: m.default })) },
      { path: 'salles/:slug', lazy: () => import('./pages/Salle').then((m) => ({ Component: m.default })) },
    ],
  },
]);
