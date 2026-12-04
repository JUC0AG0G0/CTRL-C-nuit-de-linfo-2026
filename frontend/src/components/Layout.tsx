import { Outlet, ScrollRestoration } from 'react-router-dom';
import { CasinoProvider } from '../casino/sauvegarde/CasinoContext';
import PiedDePage from './PiedDePage';

export default function Layout() {
  return (
    <CasinoProvider>
      <main>
        <Outlet />
      </main>
      <PiedDePage />
      {/* Chaque nouvelle page s'ouvre en haut ; « Précédent » retrouve la position quittée. */}
      <ScrollRestoration />
    </CasinoProvider>
  );
}
