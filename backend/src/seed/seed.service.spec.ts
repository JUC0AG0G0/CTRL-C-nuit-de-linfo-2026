import { Logger } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DataSource, EntityManager } from 'typeorm';
import { Exposition } from '../expositions/exposition.entity';
import { Musee } from '../musees/musee.entity';
import { Oeuvre } from '../oeuvres/oeuvre.entity';
import { EtapeParcours } from '../parcours/etape-parcours.entity';
import { Parcours } from '../parcours/parcours.entity';
import { Salle } from '../salles/salle.entity';
import expositionsData from './data/expositions.json';
import museesData from './data/musees.json';
import oeuvresData from './data/oeuvres.json';
import parcoursData from './data/parcours.json';
import sallesData from './data/salles.json';
import { SeedService } from './seed.service';
import { SeedSalle } from './seed.types';

const SALLES: SeedSalle[] = sallesData;

type Ligne = { id: string; slug: string };

const lignes = (slugs: string[]): Ligne[] =>
  slugs.map((slug) => ({ id: `id-${slug}`, slug }));

/** Faux EntityManager : `find` renvoie les lignes « en base » par entité. */
function fauxManager(enBase: Map<unknown, Ligne[]>) {
  const execute = vi.fn().mockResolvedValue(undefined);
  const queryBuilder = {
    delete: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    execute,
  };
  const manager = {
    upsert: vi.fn().mockResolvedValue(undefined),
    find: vi.fn(async (entite: unknown) => enBase.get(entite) ?? []),
    save: vi.fn().mockResolvedValue(undefined),
    insert: vi.fn().mockResolvedValue(undefined),
    createQueryBuilder: vi.fn(() => queryBuilder),
  };
  return { manager, queryBuilder };
}

function fauxDataSource(manager: unknown) {
  return {
    query: vi.fn().mockResolvedValue(undefined),
    transaction: vi.fn(async (travail: (m: EntityManager) => Promise<void>) =>
      travail(manager as EntityManager),
    ),
  };
}

const toutEnBase = () =>
  new Map<unknown, Ligne[]>([
    [Musee, lignes(museesData.map((m) => m.slug))],
    [Salle, lignes(sallesData.map((s) => s.slug))],
    [Oeuvre, lignes(oeuvresData.map((o) => o.slug))],
    [Exposition, lignes(expositionsData.map((e) => e.slug))],
    [Parcours, lignes(parcoursData.map((p) => p.slug))],
  ]);

describe('SeedService', () => {
  let warn: ReturnType<typeof vi.spyOn>;
  let error: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    error = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('charge musées, salles, œuvres, expositions et parcours dans une transaction', async () => {
    const { manager, queryBuilder } = fauxManager(toutEnBase());
    const dataSource = fauxDataSource(manager);

    await new SeedService(dataSource as unknown as DataSource).onApplicationBootstrap();

    expect(dataSource.query).toHaveBeenCalledWith('CREATE EXTENSION IF NOT EXISTS unaccent');
    expect(dataSource.transaction).toHaveBeenCalledTimes(1);

    const entitesUpsert = manager.upsert.mock.calls.map(([entite]) => entite);
    expect(entitesUpsert).toEqual([Musee, Salle, Oeuvre, Exposition, Parcours]);

    const [, salles, options] = manager.upsert.mock.calls[1];
    expect(salles).toHaveLength(sallesData.length);
    expect(options).toEqual({ conflictPaths: ['slug'], skipUpdateIfNoValuesChanged: true });

    expect(manager.save).toHaveBeenCalledTimes(expositionsData.length);
    expect(queryBuilder.from).toHaveBeenCalledWith(EtapeParcours);
    expect(manager.insert).toHaveBeenCalledWith(EtapeParcours, expect.any(Array));
    expect(error).not.toHaveBeenCalled();
  });

  it("rattache chaque œuvre à l'id de sa salle", async () => {
    const { manager } = fauxManager(toutEnBase());
    await new SeedService(
      fauxDataSource(manager) as unknown as DataSource,
    ).onApplicationBootstrap();

    const [, oeuvres] = manager.upsert.mock.calls[2] as [unknown, { slug: string; salleId: string | null }[]];
    for (const oeuvre of oeuvres) {
      const source = oeuvresData.find((o) => o.slug === oeuvre.slug);
      expect(oeuvre.salleId).toBe(source?.salle ? `id-${source.salle}` : null);
    }
  });

  it("rattache chaque salle à l'id de son musée", async () => {
    const { manager } = fauxManager(toutEnBase());
    await new SeedService(
      fauxDataSource(manager) as unknown as DataSource,
    ).onApplicationBootstrap();

    const [, salles] = manager.upsert.mock.calls[1] as [unknown, { slug: string; museeId: string | null }[]];
    for (const salle of salles) {
      const source = SALLES.find((s) => s.slug === salle.slug);
      expect(salle.museeId).toBe(source?.musee ? `id-${source.musee}` : null);
    }
  });

  it('ignore les slugs inconnus avec un avertissement', async () => {
    // Rien en base : aucune salle ni œuvre ne peut être résolue.
    const { manager } = fauxManager(
      new Map<unknown, Ligne[]>([
        [Exposition, lignes(expositionsData.map((e) => e.slug))],
        [Parcours, lignes(parcoursData.map((p) => p.slug))],
      ]),
    );
    await new SeedService(
      fauxDataSource(manager) as unknown as DataSource,
    ).onApplicationBootstrap();

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('introuvable'));
    expect(manager.insert).not.toHaveBeenCalled();
    for (const [, expo] of manager.save.mock.calls) {
      expect((expo as { oeuvres: unknown[] }).oeuvres).toEqual([]);
    }
  });

  it("démarre quand même si l'extension unaccent est indisponible", async () => {
    const { manager } = fauxManager(toutEnBase());
    const dataSource = fauxDataSource(manager);
    dataSource.query.mockRejectedValueOnce(new Error('permission refusée'));

    await new SeedService(dataSource as unknown as DataSource).onApplicationBootstrap();

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('permission refusée'));
    expect(dataSource.transaction).toHaveBeenCalled();
  });

  it('accepte une erreur non standard pour unaccent', async () => {
    const { manager } = fauxManager(toutEnBase());
    const dataSource = fauxDataSource(manager);
    dataSource.query.mockRejectedValueOnce('hors service');

    await new SeedService(dataSource as unknown as DataSource).onApplicationBootstrap();

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('hors service'));
  });

  it('journalise et annule le chargement en cas d’erreur', async () => {
    const { manager } = fauxManager(toutEnBase());
    manager.upsert.mockRejectedValueOnce(new Error('contrainte violée'));
    const dataSource = fauxDataSource(manager);

    await expect(
      new SeedService(dataSource as unknown as DataSource).onApplicationBootstrap(),
    ).resolves.toBeUndefined();

    expect(error).toHaveBeenCalledWith(
      expect.stringContaining('annulé'),
      expect.stringContaining('contrainte violée'),
    );
  });

  it('journalise aussi une erreur non standard', async () => {
    const { manager } = fauxManager(toutEnBase());
    manager.upsert.mockRejectedValueOnce('panne');

    await new SeedService(
      fauxDataSource(manager) as unknown as DataSource,
    ).onApplicationBootstrap();

    expect(error).toHaveBeenCalledWith(expect.any(String), 'panne');
  });
});
