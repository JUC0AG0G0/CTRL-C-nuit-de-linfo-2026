import { Outlet } from 'react-router-dom';
import { CasinoProvider } from '../casino/sauvegarde/CasinoContext';

export default function Layout() {
  return (
    <CasinoProvider>
      <main>
        <Outlet />
      </main>
    </CasinoProvider>
  );
}
