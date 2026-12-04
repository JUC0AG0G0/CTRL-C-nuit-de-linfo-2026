import { describe, expect, it, vi } from 'vitest';
import { museeDuContinent as museePlaneteDuContinent } from '../components/planete/musees';
import { PRIX_ENTREE_MUSEE } from './economie.config';
import { COMPOSANTS_JEUX } from './jeux';
import { MUSEES, museeDuContinent, museeParSlug } from './musees';

describe('musées du casino', () => {
  it('compte 5 musées sur 5 continents différents', () => {
    expect(MUSEES).toHaveLength(5);
    expect(new Set(MUSEES.map((m) => m.continent)).size).toBe(5);
  });

  it('reprend le nom du musée de la planète situé sur le même continent', () => {
    for (const musee of MUSEES) {
      expect(musee.nom).toBe(museePlaneteDuContinent(musee.continent)?.nom);
    }
    expect(museeParSlug('bonneteau')?.nom).toBe('Musée du Louvre');
  });

  it('retrouve un musée par slug et par continent', () => {
    expect(museeParSlug('fusee')?.continent).toBe('amerique-nord');
    expect(museeParSlug('x')).toBeUndefined();
    expect(museeDuContinent('europe')?.slug).toBe('bonneteau');
  });

  it("n'ouvre que les musées dont le jeu est jouable", () => {
    expect(MUSEES.filter((m) => m.disponible).map((m) => m.slug)).toEqual(['bonneteau', 'fusee', 'blackjack', 'bluff', 'des-menteurs']);
  });

  it('au moins un musée disponible est gratuit', () => {
    expect(MUSEES.some((m) => m.disponible && PRIX_ENTREE_MUSEE[m.slug] === 0)).toBe(true);
  });

  it('le Blackjack coûte 100 tokens une fois le Bonneteau jouable', () => {
    expect(PRIX_ENTREE_MUSEE.blackjack).toBe(100);
  });

  it('chaque musée disponible a un composant de jeu', () => {
    for (const musee of MUSEES.filter((m) => m.disponible)) expect(COMPOSANTS_JEUX[musee.slug]).toBeDefined();
  });

  it('signale clairement un continent sans musée sur la planète', async () => {
    vi.resetModules();
    vi.doMock('../components/planete/musees', () => ({ museeDuContinent: () => undefined }));
    await expect(import('./musees')).rejects.toThrow('Aucun musée de la planète sur le continent « europe »');
    vi.doUnmock('../components/planete/musees');
  });
});
