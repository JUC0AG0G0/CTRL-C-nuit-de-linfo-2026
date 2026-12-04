import { createBrowserRouter } from 'react-router-dom';
import Layout from './components/Layout';
import APropos from './pages/APropos';
import Confidentialite from './pages/Confidentialite';
import GuideIa from './pages/GuideIa';
import Connexion from './pages/Connexion';
import Accueil, { VersAccueil } from './pages/Accueil';
import MentionsLegales from './pages/MentionsLegales';
import Musee from './pages/casino/Musee';
import Boutique from './pages/casino/Boutique';
import Secours from './pages/casino/Secours';

// Une ligne par page : ajoute ta route ici.
export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      // Intro de l'astronaute à la première visite, puis la planète.
      { index: true, element: <Accueil /> },
      { path: 'connexion', element: <Connexion /> },
      { path: 'a-propos', element: <APropos /> },
      { path: 'mentions-legales', element: <MentionsLegales /> },
      { path: 'confidentialite', element: <Confidentialite /> },
      { path: 'musees/:slug', element: <Musee /> },
      { path: 'secours', element: <Secours /> },
      { path: 'boutique', element: <Boutique /> },
      // Ancienne adresse de la planète, devenue la page d'accueil.
      { path: 'exploration', element: <VersAccueil /> },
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
        path: 'parcours',
        lazy: () => import('./pages/ListeParcours').then((m) => ({ Component: m.default })),
      },
      {
        path: 'parcours/:slug',
        lazy: () => import('./pages/Parcours').then((m) => ({ Component: m.default })),
      },
      // Page inconnue : retour à l'accueil.
      { path: '*', element: <VersAccueil /> },
    ],
  },
]);
