import { cleanup, fireEvent, screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PRIX_ENTREE_MUSEE, SOLDE_DEPART } from '../../casino/economie.config';
import { museeParSlug, type Musee } from '../../casino/musees';
import { lireSauvegarde } from '../../casino/sauvegarde/stockage';
import { rendreAvecCasino } from '../../casino/test/rendreAvecCasino';
import type { Sauvegarde } from '../../casino/types';
import PanneauMusee from './PanneauMusee';

// Le catalogue simulé n'ouvre que la fusée et le bonneteau, quel que soit le catalogue réel
// (CasinoContext le relit au déblocage).
vi.mock('../../casino/musees', async (importOriginal) => {
  const original = await importOriginal<typeof import('../../casino/musees')>();
  const ouverts = new Set(['fusee', 'bonneteau']);
  const MUSEES = original.MUSEES.map((m) => ({ ...m, disponible: ouverts.has(m.slug) }));
  return { ...original, MUSEES, museeParSlug: (slug: string) => MUSEES.find((m) => m.slug === slug) };
});

const fusee = museeParSlug('fusee')!;
const bonneteau = museeParSlug('bonneteau')!;
const bientot = museeParSlug('bluff')!;

function afficher(musee: Musee | undefined, sauvegarde?: Partial<Sauvegarde>) {
  return rendreAvecCasino(
    <Routes>
      <Route path="/" element={<PanneauMusee musee={musee} />} />
      <Route path="/musees/:slug" element={<p>page du musée</p>} />
    </Routes>,
    { sauvegarde },
  );
}

describe('<PanneauMusee />', () => {
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);

  it("n'affiche rien sans musée", () => {
    afficher(undefined);
    expect(screen.queryByRole('region', { name: 'Jeu du musée' })).toBeNull();
  });

  it('affiche « Bientôt disponible » pour un musée indisponible', () => {
    afficher(bientot);
    expect(screen.getByRole('region', { name: 'Jeu du musée' })).toBeTruthy();
    expect(screen.getByText('Le Bluff')).toBeTruthy();
    expect(screen.getByText('Bientôt disponible')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('débloque le musée, débite le prix et navigue vers sa page', () => {
    afficher(fusee);
    fireEvent.click(screen.getByRole('button', { name: `Débloquer le jeu (${PRIX_ENTREE_MUSEE.fusee} tokens)` }));
    expect(lireSauvegarde().solde).toBe(SOLDE_DEPART - PRIX_ENTREE_MUSEE.fusee);
    expect(lireSauvegarde().museesDebloques).toEqual(['fusee']);
    expect(screen.getByText('page du musée')).toBeTruthy();
  });

  it('reste sur place si le déblocage est refusé', () => {
    // Le panneau croit le musée ouvert, mais le catalogue (relu par CasinoContext) le garde fermé.
    afficher({ ...museeParSlug('blackjack')!, disponible: true });
    fireEvent.click(screen.getByRole('button', { name: /^Débloquer le jeu/ }));
    expect(lireSauvegarde().solde).toBe(SOLDE_DEPART);
    expect(screen.queryByText('page du musée')).toBeNull();
  });

  it('annonce une entrée gratuite quand le prix est nul', () => {
    afficher(bonneteau);
    expect(screen.getByRole('button', { name: 'Jouer (gratuit)' })).toBeTruthy();
  });

  it('désactive « Débloquer le jeu » et affiche le manque si le solde est insuffisant', () => {
    afficher(fusee, { solde: 20 });
    const bouton = screen.getByRole('button', { name: /^Débloquer le jeu/ }) as HTMLButtonElement;
    expect(bouton.disabled).toBe(true);
    expect(screen.getByText(`Il te manque ${PRIX_ENTREE_MUSEE.fusee - 20} tokens : gagne-les dans les autres jeux.`)).toBeTruthy();
  });

  it('propose « Jouer » pour un jeu déjà débloqué', () => {
    afficher(fusee, { museesDebloques: ['fusee'] });
    expect(screen.getByRole('link', { name: 'Jouer' }).getAttribute('href')).toBe('/musees/fusee');
    expect(screen.queryByRole('button')).toBeNull();
  });
});
