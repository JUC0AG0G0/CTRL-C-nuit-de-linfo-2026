import { Logger } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataSource, EntityManager } from 'typeorm';
import { Musee } from '../musees/musee.entity';
import { Oeuvre } from '../oeuvres/oeuvre.entity';
import { Salle } from '../salles/salle.entity';
import { SeedService } from './seed.service';

// Contenu minimal : seuls les champs obligatoires, aucune expo ni parcours.
vi.mock('./data/musees.json', () => ({
  default: [{ slug: 'louvre', nom: 'Le Louvre' }],
}));
vi.mock('./data/salles.json', () => ({
  default: [
    { slug: 'soigner', nom: 'Soigner', theme: 'santé' },
    { slug: 'perdue', nom: 'Perdue', theme: 'art', musee: 'inconnu' },
  ],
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

    expect(manager.upsert).toHaveBeenCalledTimes(3);
    expect(manager.upsert.mock.calls[0]).toEqual([
      Musee,
      [
        {
          slug: 'louvre',
          nom: 'Le Louvre',
          ville: '',
          pays: '',
          continent: '',
          description: '',
          ordre: 0,
          capacite: 10,
        },
      ],
      expect.anything(),
    ]);
    expect(manager.upsert.mock.calls[1][1]).toEqual([
      {
        slug: 'soigner',
        nom: 'Soigner',
        theme: 'santé',
        description: '',
        ordre: 0,
        imageUrl: null,
        imageAlt: null,
        museeId: null,
      },
      expect.objectContaining({ slug: 'perdue', museeId: null }),
    ]);
    expect(Logger.prototype.warn).toHaveBeenCalledWith(
      'Salle « perdue » : musée « inconnu » introuvable',
    );
    const [entite, oeuvres] = manager.upsert.mock.calls[2];
    expect(entite).toBe(Oeuvre);
    expect(oeuvres).toEqual([
      expect.objectContaining({ slug: 'sans-salle', annee: null, resume: '', rare: false, salleId: null }),
      expect.objectContaining({ slug: 'vaccin', salleId: 'id-soigner' }),
    ]);
    expect(manager.save).not.toHaveBeenCalled();
    expect(manager.createQueryBuilder).not.toHaveBeenCalled();
  });
});
