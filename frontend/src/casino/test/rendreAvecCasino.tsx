import { render, type RenderResult } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { CasinoProvider } from '../sauvegarde/CasinoContext';
import { ecrireSauvegarde, sauvegardeNeuve } from '../sauvegarde/stockage';
import type { Sauvegarde } from '../types';

interface OptionsRendu {
  sauvegarde?: Partial<Sauvegarde>;
  chemin?: string;
}

/** Outil de test : écrit une sauvegarde de départ, puis rend `ui` dans un routeur et le CasinoProvider. */
export function rendreAvecCasino(ui: ReactElement, { sauvegarde, chemin = '/' }: OptionsRendu = {}): RenderResult {
  ecrireSauvegarde({ ...sauvegardeNeuve(), ...sauvegarde });
  return render(
    <MemoryRouter initialEntries={[chemin]}>
      <CasinoProvider>{ui}</CasinoProvider>
    </MemoryRouter>,
  );
}
