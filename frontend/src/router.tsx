import { createBrowserRouter } from 'react-router-dom';
import Layout from './components/Layout';
import APropos from './pages/APropos';
import Confidentialite from './pages/Confidentialite';
import GuideIa from './pages/GuideIa';
import Connexion from './pages/Connexion';
import Home from './pages/Home';
import MentionsLegales from './pages/MentionsLegales';
import Musee from './pages/casino/Musee';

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
      { path: 'musees/:slug', element: <Musee /> },
      // Chargée à la demande : Three.js reste hors du bundle principal.
      {
        path: 'exploration',
        lazy: () => import('./pages/Exploration').then((m) => ({ Component: m.default })),
      },
      // Intérieurs des musées, chargés à la demande eux aussi.
      {
        path: 'musee/musee-egyptien',
        lazy: () => import('./pages/MuseeEgyptien').then((m) => ({ Component: m.default })),
      },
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
      { path: 'guide-ia', element: <GuideIa /> },
      {
        path: 'musee/masp',
        lazy: () => import('./pages/MuseeMASP').then((m) => ({ Component: m.default })),
      },
      // Visite guidée publiée (par l'équipe ou par une IA via le serveur MCP).
      {
        path: 'parcours/:slug',
        lazy: () => import('./pages/Parcours').then((m) => ({ Component: m.default })),
      },
    ],
  },
]);
