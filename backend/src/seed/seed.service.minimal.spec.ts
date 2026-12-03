import { Logger } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataSource, EntityManager } from 'typeorm';
import { Oeuvre } from '../oeuvres/oeuvre.entity';
import { Salle } from '../salles/salle.entity';
import { SeedService } from './seed.service';

// Contenu minimal : seuls les champs obligatoires, aucune expo ni parcours.
vi.mock('./data/salles.json', () => ({
  default: [{ slug: 'soigner', nom: 'Soigner', theme: 'santé' }],
}));
vi.mock('./data/oeuvres.json', () => ({
  default: [
    { slug: 'sans-salle', titre: 'Sans salle' },
    { slug: 'vaccin', titre: 'Vaccin', salle: 'soigner' },
  ],
}));
vi.mock('./data/expositions.json', () => ({ default: [] }));
vi.mock('./data/parcours.json', () => ({ default: [] }));

describe('SeedService avec un contenu minimal', () => {
  beforeEach(() => {
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  it('applique les valeurs par défaut et saute les collections vides', async () => {
    const manager = {
      upsert: vi.fn().mockResolvedValue(undefined),
      find: vi.fn(async (entite: unknown) =>
        entite === Salle ? [{ id: 'id-soigner', slug: 'soigner' }] : [],
      ),
      save: vi.fn(),
      insert: vi.fn(),
      createQueryBuilder: vi.fn(),
    };
    const dataSource = {
      query: vi.fn().mockResolvedValue(undefined),
      transaction: vi.fn(async (travail: (m: EntityManager) => Promise<void>) =>
        travail(manager as unknown as EntityManager),
      ),
    };

    await new SeedService(dataSource as unknown as DataSource).onApplicationBootstrap();

    expect(manager.upsert).toHaveBeenCalledTimes(2);
    expect(manager.upsert.mock.calls[0][1]).toEqual([
      {
        slug: 'soigner',
        nom: 'Soigner',
        theme: 'santé',
        description: '',
        ordre: 0,
        imageUrl: null,
        imageAlt: null,
      },
    ]);
    const [entite, oeuvres] = manager.upsert.mock.calls[1];
    expect(entite).toBe(Oeuvre);
    expect(oeuvres).toEqual([
      expect.objectContaining({ slug: 'sans-salle', annee: null, resume: '', rare: false, salleId: null }),
      expect.objectContaining({ slug: 'vaccin', salleId: 'id-soigner' }),
    ]);
    expect(manager.save).not.toHaveBeenCalled();
    expect(manager.createQueryBuilder).not.toHaveBeenCalled();
  });
});
