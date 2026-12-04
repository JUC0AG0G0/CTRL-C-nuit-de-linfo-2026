import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { Repository } from 'typeorm';
import { Salle } from '../salles/salle.entity';
import { fauxQueryBuilder } from '../test-utils';
import { Musee } from './musee.entity';
import { MuseesController } from './musees.controller';
import { MuseesService } from './musees.service';

const louvre = {
  id: 'id-louvre',
  slug: 'louvre',
  nom: 'Le Louvre',
  ville: 'Paris',
  pays: 'France',
  continent: 'europe',
  description: 'Ancien palais.',
  ordre: 1,
  capacite: 10,
} as Musee;

const physique = {
  id: 'id-physique',
  slug: 'louvre-physique',
  nom: 'Physique',
  theme: 'physique',
  description: '',
  ordre: 1,
  imageUrl: null,
  imageAlt: null,
  nbOeuvres: 3,
};

function service(findOneBy = vi.fn()) {
  const qbMusees = fauxQueryBuilder({ many: [{ ...louvre, nbSalles: 6 }] });
  const qbSalles = fauxQueryBuilder({ many: [physique] });
  const musees = { createQueryBuilder: vi.fn(() => qbMusees), findOneBy } as unknown as Repository<Musee>;
  const salles = { createQueryBuilder: vi.fn(() => qbSalles) } as unknown as Repository<Salle>;
  return { svc: new MuseesService(musees, salles), qbSalles };
}

describe('MuseesService', () => {
  it('liste les musées avec leur nombre de salles', async () => {
    await expect(service().svc.lister()).resolves.toEqual([
      {
        slug: 'louvre',
        nom: 'Le Louvre',
        ville: 'Paris',
        pays: 'France',
        continent: 'europe',
        description: 'Ancien palais.',
        ordre: 1,
        capacite: 10,
        nbSalles: 6,
      },
    ]);
  });

  it('renvoie un musée et ses salles', async () => {
    const { svc, qbSalles } = service(vi.fn().mockResolvedValue(louvre));

    const detail = await svc.parSlug('louvre');

    expect(detail.nbSalles).toBe(1);
    expect(detail.salles).toEqual([
      expect.objectContaining({
        slug: 'louvre-physique',
        nbOeuvres: 3,
        musee: { slug: 'louvre', nom: 'Le Louvre' },
      }),
    ]);
    expect(qbSalles.andWhere).toHaveBeenCalledWith('s.museeId = :museeId', { museeId: 'id-louvre' });
  });

  it('lève une 404 pour un musée inconnu', async () => {
    const { svc } = service(vi.fn().mockResolvedValue(null));
    await expect(svc.parSlug('inconnu')).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('MuseesController', () => {
  it('délègue au service', async () => {
    const svc = { lister: vi.fn().mockResolvedValue([]), parSlug: vi.fn().mockResolvedValue('musee') };
    const controller = new MuseesController(svc as unknown as MuseesService);
    await expect(controller.lister()).resolves.toEqual([]);
    await expect(controller.parSlug('louvre')).resolves.toBe('musee');
  });
});
