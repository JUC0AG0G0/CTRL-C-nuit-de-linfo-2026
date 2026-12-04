import { describe, expect, it } from 'vitest';
import { OEUVRES_MASP } from './oeuvres';

describe('œuvres du MASP', () => {
  it('contient dix réussites anticipées aux identifiants uniques', () => {
    expect(OEUVRES_MASP).toHaveLength(10);
    expect(new Set(OEUVRES_MASP.map(({ slug }) => slug)).size).toBe(10);
    expect(OEUVRES_MASP.every(({ annee }) => annee >= 2026 && annee <= 2046)).toBe(true);
  });

  it('ne publie pas de notes éditoriales', () => {
    const textes = OEUVRES_MASP.flatMap(({ titre, resume, description }) => [titre, resume, description]).join(' ').toLowerCase();
    expect(textes).not.toMatch(/à préciser|devra être/);
  });
});
