import { describe, expect, it } from 'vitest';
import { OEUVRES } from './oeuvres';

describe('œuvres du Musée égyptien du Caire', () => {
  it('contient dix réussites anticipées aux identifiants uniques', () => {
    expect(OEUVRES).toHaveLength(10);
    expect(new Set(OEUVRES.map(({ slug }) => slug)).size).toBe(10);
    expect(OEUVRES.map(({ slug }) => slug)).toEqual([
      'preuve-experimentale-matiere-noire',
      'nouvelle-particule-fondamentale',
      'unification-relativite-quantique',
      'organisme-vivant-artificiel',
      'nouvelle-vie-microscopique',
      'nouvelle-espece-animale',
      'reconstruction-ecosystemes-disparus',
      'traitement-cancers-incurables',
      'vaccin-maladie-incurable',
      'civilisation-humaine-ancienne',
    ]);
    expect(OEUVRES.every(({ annee }) => annee >= 2029 && annee <= 2040)).toBe(true);
  });

  it('retire les notes éditoriales et garde les précisions destinées au public', () => {
    expect(OEUVRES.flatMap(({ titre, resume, description }) => [titre, resume, description]).join(' ').toLowerCase()).not.toMatch(
      /à préciser|devra être/,
    );
    expect(OEUVRES.find(({ slug }) => slug === 'organisme-vivant-artificiel')?.description).toContain('documente les critères');
    expect(OEUVRES.find(({ slug }) => slug === 'traitement-cancers-incurables')?.description).toContain('durée du suivi');
    expect(OEUVRES.find(({ slug }) => slug === 'vaccin-maladie-incurable')?.description).toContain(
      'Un vaccin prévient généralement une maladie ; il ne la guérit pas.',
    );
  });
});
