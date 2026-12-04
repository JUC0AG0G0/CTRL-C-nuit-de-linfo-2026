import { describe, expect, it } from 'vitest';
import type { Carte } from '../types';
import {
  carteDepuisCode,
  comparerCartes,
  COULEURS,
  nomCarte,
  paquetComplet,
  rang,
  rarete,
  SYMBOLES,
  VALEURS,
  valeurCourte,
} from './cartes';

describe('cartes', () => {
  it('le paquet compte 52 codes uniques, dont 36 communes, 12 rares et 4 légendaires', () => {
    const paquet = paquetComplet();
    expect(paquet).toHaveLength(52);
    expect(new Set(paquet.map((c) => c.code)).size).toBe(52);
    const compte = (r: string) => paquet.filter((c) => rarete(c.valeur) === r).length;
    expect([compte('commune'), compte('rare'), compte('legendaire')]).toEqual([36, 12, 4]);
  });

  it('range le paquet dans l’ordre COULEURS × VALEURS', () => {
    const paquet = paquetComplet();
    expect(paquet[0]).toEqual({ valeur: '2', couleur: 'pique', code: '2-pique' });
    expect(paquet[13].couleur).toBe(COULEURS[1]);
    expect(paquet[51]).toEqual({ valeur: 'as', couleur: 'trefle', code: 'as-trefle' });
  });

  it('carteDepuisCode inverse le code', () => {
    expect(carteDepuisCode('10-coeur')).toEqual({ valeur: '10', couleur: 'coeur', code: '10-coeur' });
    for (const carte of paquetComplet()) expect(carteDepuisCode(carte.code)).toEqual(carte);
  });

  it('ordonne 2 < 10 < valet < dame < roi < as', () => {
    expect(['2', '10', 'valet', 'dame', 'roi', 'as'].map((v) => rang(v as Carte['valeur']))).toEqual([
      2, 10, 11, 12, 13, 14,
    ]);
    expect(VALEURS.map(rang)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
  });

  it('compare deux cartes par leur rang, sans tenir compte de la couleur', () => {
    const c = carteDepuisCode;
    expect(comparerCartes(c('roi-pique'), c('as-coeur'))).toBe(-1);
    expect(comparerCartes(c('as-pique'), c('2-coeur'))).toBe(1);
    expect(comparerCartes(c('7-pique'), c('7-trefle'))).toBe(0);
  });

  it('nomme les cartes en français, avec un symbole par couleur', () => {
    expect(nomCarte(carteDepuisCode('as-pique'))).toBe('as de pique');
    expect(nomCarte(carteDepuisCode('10-coeur'))).toBe('10 de cœur');
    expect(nomCarte(carteDepuisCode('dame-trefle'))).toBe('dame de trèfle');
    expect(SYMBOLES).toEqual({ pique: '♠', coeur: '♥', carreau: '♦', trefle: '♣' });
  });

  it('abrège les figures et l’as, garde le chiffre des autres cartes', () => {
    expect(VALEURS.slice(-5).map(valeurCourte)).toEqual(['10', 'V', 'D', 'R', 'A']);
  });
});
