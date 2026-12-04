import { describe, expect, it } from 'vitest';
import { CHAMP_INSPECTION, RAYON_INSPECTION, SANS_ENCOMBREMENT, cadrage, encombrement } from './cadrage';

describe('encombrement des panneaux', () => {
  it('range le cartel à droite et la liste à gauche sur ordinateur', () => {
    const e = encombrement(1280, 800, [
      { left: 876, right: 1255, top: 160, bottom: 640 }, // cartel
      { left: 16, right: 304, top: 55, bottom: 745 }, // liste
    ]);
    expect(e).toEqual({ gauche: 304, droite: 404, haut: 0, bas: 0 });
  });

  it('range le cartel et la liste en bas sur mobile, garde le plus haut', () => {
    const e = encombrement(375, 812, [
      { left: 12, right: 363, top: 440, bottom: 800 },
      { left: 0, right: 375, top: 650, bottom: 812 },
    ]);
    expect(e).toEqual({ gauche: 0, droite: 0, haut: 0, bas: 372 });
  });

  it('ignore un panneau rabattu hors de l’écran, et range un bandeau du haut', () => {
    const e = encombrement(1280, 800, [
      { left: -320, right: -10, top: 55, bottom: 745 },
      { left: 0, right: 1280, top: 0, bottom: 90 },
    ]);
    expect(e).toEqual({ ...SANS_ENCOMBREMENT, haut: 90 });
  });
});

describe('cadrage de l’œuvre inspectée', () => {
  const taillePixels = (distance: number, hauteur: number) =>
    (2 * RAYON_INSPECTION * hauteur) / (2 * distance * Math.tan((CHAMP_INSPECTION * Math.PI) / 360));

  it('sans panneau : au centre, l’œuvre occupe 70 % du plus petit côté', () => {
    const c = cadrage(1000, 800, SANS_ENCOMBREMENT);
    expect(c.decalageX).toBe(0);
    expect(c.decalageY).toBe(0);
    expect(taillePixels(c.distance, 800)).toBeCloseTo(560);
  });

  it('décale la vue vers le milieu de la place libre et recule pour y tenir', () => {
    const c = cadrage(1280, 800, { gauche: 304, droite: 404, haut: 0, bas: 0 });
    // Milieu de la place libre : 304 + 572 / 2 = 590, soit 50 px à gauche du centre.
    expect(c.decalageX).toBe(50);
    expect(taillePixels(c.distance, 800)).toBeCloseTo(0.7 * 572);
    const mobile = cadrage(375, 812, { gauche: 0, droite: 0, haut: 0, bas: 372 });
    expect(mobile.decalageY).toBe(186);
  });

  it('garde une place minimale au centre si les panneaux couvrent presque tout', () => {
    const c = cadrage(1000, 800, { gauche: 500, droite: 450, haut: 0, bas: 0 });
    expect(c.decalageX).toBe(0);
    expect(taillePixels(c.distance, 800)).toBeCloseTo(0.7 * 300);
  });
});
