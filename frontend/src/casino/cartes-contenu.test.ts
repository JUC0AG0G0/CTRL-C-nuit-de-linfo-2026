import { describe, expect, it } from 'vitest';
import { OEUVRES as OEUVRES_EGYPTE } from '../musees/egypte-caire/oeuvres';
import { OEUVRES_LOUVRE } from '../musees/louvre/oeuvres';
import { OEUVRES_MASP } from '../musees/masp/oeuvres';
import { OEUVRES_METROPOLITAN } from '../musees/metropolitan/oeuvres';
import { OEUVRES_PALAIS } from '../musees/musee-du-palais/oeuvres';
import type { Oeuvre } from '../musees/interieur/types';
import { CONTENU_CARTES } from './cartes-contenu';
import { paquetComplet } from './commun/cartes';
import type { CodeCarte, Couleur } from './types';

const NUMEROTEES = ['as', '2', '3', '4', '5', '6', '7', '8', '9', '10'] as const;
const MUSEES: [Couleur, string, readonly Oeuvre[]][] = [
  ['pique', 'louvre', OEUVRES_LOUVRE],
  ['coeur', 'metropolitan', OEUVRES_METROPOLITAN],
  ['carreau', 'musee-du-palais', OEUVRES_PALAIS],
  ['trefle', 'egypte-caire', OEUVRES_EGYPTE],
];

const contenus = () => Object.values(CONTENU_CARTES);

describe('CONTENU_CARTES', () => {
  it('illustre 50 des 52 cartes, avec un titre, une description et une image distincte', () => {
    expect(contenus()).toHaveLength(50);
    for (const contenu of contenus()) {
      expect(contenu.titre).not.toBe('');
      expect(contenu.description).not.toBe('');
      expect(contenu.image).toMatch(/\.webp$/);
    }
    expect(new Set(contenus().map((c) => c.image)).size).toBe(50);
  });

  it.each(MUSEES)('les cartes numérotées de %s montrent les œuvres de %s, dans l’ordre', (couleur, dossier, oeuvres) => {
    NUMEROTEES.forEach((valeur, rang) => {
      const contenu = CONTENU_CARTES[`${valeur}-${couleur}`];
      expect(contenu?.titre).toBe(oeuvres[rang].titre);
      expect(contenu?.description).toBe(oeuvres[rang].resume);
      expect(contenu?.image).toContain(`/illustrations/${dossier}-${rang + 1}.webp`);
    });
  });

  it('les figures montrent les œuvres du MASP, les deux dernières restent sans illustration', () => {
    const figures: CodeCarte[] = paquetComplet()
      .filter((c) => ['valet', 'dame', 'roi'].includes(c.valeur))
      .map((c) => c.code);
    figures.slice(0, 10).forEach((code, rang) => {
      expect(CONTENU_CARTES[code]?.titre).toBe(OEUVRES_MASP[rang].titre);
      expect(CONTENU_CARTES[code]?.image).toContain(`/illustrations/masp-${rang + 1}.webp`);
    });
    expect(figures.slice(10)).toEqual(['dame-trefle', 'roi-trefle']);
    expect(CONTENU_CARTES['dame-trefle']).toBeUndefined();
    expect(CONTENU_CARTES['roi-trefle']).toBeUndefined();
  });

  it('ne publie aucune note de l’équipe', () => {
    for (const { titre, description } of contenus()) {
      expect(`${titre} ${description}`).not.toMatch(/à préciser|devra être|il faudra/i);
    }
  });
});
