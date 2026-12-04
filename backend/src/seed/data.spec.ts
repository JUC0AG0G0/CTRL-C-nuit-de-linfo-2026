import { describe, expect, it } from 'vitest';
import expositionsData from './data/expositions.json';
import museesData from './data/musees.json';
import oeuvresData from './data/oeuvres.json';
import parcoursData from './data/parcours.json';
import sallesData from './data/salles.json';
import { SeedMusee, SeedOeuvre, SeedSalle } from './seed.types';

const MUSEES: SeedMusee[] = museesData;
const SALLES: SeedSalle[] = sallesData;
const OEUVRES: SeedOeuvre[] = oeuvresData;

const slugs = (liste: { slug: string }[]) => liste.map((e) => e.slug);

describe('contenu du musée (src/seed/data)', () => {
  it.each([
    ['musées', MUSEES],
    ['salles', SALLES],
    ['œuvres', OEUVRES],
    ['expositions', expositionsData],
    ['parcours', parcoursData],
  ])('les slugs des %s sont uniques et au bon format', (_nom, liste) => {
    const tous = slugs(liste);
    expect(new Set(tous).size).toBe(tous.length);
    for (const slug of tous) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it('chaque salle et chaque œuvre désignent un parent qui existe', () => {
    const musees = new Set(slugs(MUSEES));
    const salles = new Set(slugs(SALLES));
    for (const salle of SALLES) if (salle.musee) expect(musees).toContain(salle.musee);
    for (const oeuvre of OEUVRES) if (oeuvre.salle) expect(salles).toContain(oeuvre.salle);
  });

  it('les œuvres datées sont entre 2006 et 2046', () => {
    const annees = OEUVRES.flatMap((o) => (o.annee == null ? [] : [o.annee]));
    expect(Math.min(...annees)).toBeGreaterThanOrEqual(2006);
    expect(Math.max(...annees)).toBeLessThanOrEqual(2046);
  });

  it('aucun musée ne dépasse sa capacité', () => {
    const museeDeSalle = new Map(SALLES.map((s) => [s.slug, s.musee]));
    for (const musee of MUSEES) {
      const nb = OEUVRES.filter((o) => o.salle && museeDeSalle.get(o.salle) === musee.slug).length;
      expect(nb).toBeLessThanOrEqual(musee.capacite ?? 10);
    }
  });
});
