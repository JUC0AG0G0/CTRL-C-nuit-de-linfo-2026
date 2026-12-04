import { Outlet } from 'react-router-dom';
import { CasinoProvider } from '../casino/sauvegarde/CasinoContext';
import PiedDePage from './PiedDePage';

export default function Layout() {
  return (
    <CasinoProvider>
      <main>
        <Outlet />
      </main>
      <PiedDePage />
    </CasinoProvider>
  );
}
