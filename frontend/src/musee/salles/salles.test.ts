import { describe, expect, it } from 'vitest';
import { definirOeuvre } from './definir';
import { SALLES, configSalle } from './index';

describe('registre des salles', () => {
  it('retrouve une salle par son slug', () => {
    expect(configSalle('explorer-l-univers')?.salle.nom).toBe("Explorer l'Univers");
    expect(configSalle('inconnue')).toBeUndefined();
    expect(configSalle(undefined)).toBeUndefined();
  });

  it.each(SALLES.map((s) => [s.slug, s] as const))('la salle %s est cohérente', (slug, config) => {
    const slugs = new Set(config.oeuvres.map((o) => o.slug));
    expect(slugs.size).toBe(config.oeuvres.length);
    expect(config.salle.slug).toBe(slug);
    for (const place of [...config.mur, ...config.objets3D]) {
      expect(slugs.has(place.slug), `${place.slug} absente des œuvres`).toBe(true);
    }
    for (const place of config.mur) {
      expect(place.colonne + (place.largeur ?? 1) - 1).toBeLessThanOrEqual(config.colonnesMur);
    }
    expect(config.oeuvres.every((o) => o.salle?.slug === slug)).toBe(true);
  });
});

describe('definirOeuvre', () => {
  it('complète les champs manquants', () => {
    const oeuvre = definirOeuvre(
      { slug: 's', nom: 'S' },
      { slug: 'o', titre: 'O', annee: null, resume: '', description: '' },
    );
    expect(oeuvre).toMatchObject({ domaine: null, origine: null, imageUrl: null, rare: false, salle: { slug: 's' } });
  });
});
