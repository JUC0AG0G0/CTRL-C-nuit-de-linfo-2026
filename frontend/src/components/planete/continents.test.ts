import { describe, expect, it } from 'vitest';
import { CONTINENTS, centreContinent, continentEn } from './continents';

describe('continents', () => {
  it('compte exactement les sept continents', () => {
    expect(CONTINENTS.map((c) => c.nom).sort((a, b) => a.localeCompare(b))).toEqual(
      ['Afrique', 'Amérique du Nord', 'Amérique du Sud', 'Asie', 'Europe', 'Océanie', 'Antarctique'].sort((a, b) => a.localeCompare(b)),
    );
  });

  it.each([
    ['Paris', 2.35, 48.85, 'europe'],
    ['Nairobi', 36.8, -1.3, 'afrique'],
    ['Le Cap', 18.6, -33.9, 'afrique'],
    ['Delhi', 77.2, 28.6, 'asie'],
    ['Pékin', 116.4, 39.9, 'asie'],
    ['Chicago', -87.6, 41.9, 'amerique-nord'],
    ['Mexico', -99.1, 19.4, 'amerique-nord'],
    ['Brasilia', -47.9, -15.8, 'amerique-sud'],
    ['Buenos Aires', -60, -34, 'amerique-sud'],
    ['Australie', 134, -25, 'oceanie'],
    ['Nouvelle-Zélande', 171, -43, 'oceanie'],
    ['Nouvelle-Guinée', 143, -7, 'oceanie'],
    ['Antarctique', 0, -80, 'antarctique'],
    ['Pôle Sud', 0, -90, 'antarctique'],
    ['Antiméridien est', 180, -80, 'antarctique'],
    ['Antiméridien ouest', -180, -80, 'antarctique'],
  ])('%s est sur le bon continent', (_ville, lon, lat, attendu) => {
    expect(continentEn(lon, lat)?.id).toBe(attendu);
  });

  it.each([
    ['Atlantique', -30, 0],
    ['Pacifique', -150, 0],
    ['Océan Indien', 80, -20],
    ['Mer de Ross', 180, -72],
    ['Mer de Tasman', 160, -35],
  ])('%s reste de l’océan', (_nom, lon, lat) => {
    expect(continentEn(lon, lat)).toBeNull();
  });
});

describe('centre des continents', () => {
  it.each(CONTINENTS.map((c) => [c.nom, c] as const))('le centre de %s est sur ce continent', (_nom, c) => {
    const [lon, lat] = centreContinent(c);
    expect(continentEn(lon, lat)?.id).toBe(c.id);
  });
});
