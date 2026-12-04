import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { Repository } from 'typeorm';
import { Oeuvre } from '../oeuvres/oeuvre.entity';
import { fauxQueryBuilder } from '../test-utils';
import { Salle } from './salle.entity';
import { SallesController } from './salles.controller';
import { SallesService } from './salles.service';

const soigner = {
  id: 'id-soigner',
  slug: 'soigner',
  nom: 'Soigner',
  theme: 'santé',
  description: '',
  ordre: 1,
  imageUrl: null,
  imageAlt: null,
} as unknown as Salle;

function service(findOne = vi.fn(), find = vi.fn()) {
  const qb = fauxQueryBuilder({ many: [{ ...soigner, nbOeuvres: 3 }] });
  const salles = { createQueryBuilder: vi.fn(() => qb), findOne } as unknown as Repository<Salle>;
  const oeuvres = { find } as unknown as Repository<Oeuvre>;
  return new SallesService(salles, oeuvres);
}

describe('SallesService', () => {
  it('liste les salles avec leur nombre d’œuvres', async () => {
    await expect(service().lister()).resolves.toEqual([
      expect.objectContaining({ slug: 'soigner', nbOeuvres: 3 }),
    ]);
  });

  it('renvoie une salle et ses œuvres, ou 404', async () => {
    const findOne = vi.fn().mockResolvedValueOnce(soigner).mockResolvedValueOnce(null);
    const find = vi.fn().mockResolvedValue([{ slug: 'vaccin', titre: 'Vaccin', salle: undefined }]);
    const s = service(findOne, find);

    const detail = await s.parSlug('soigner');
    expect(detail.nbOeuvres).toBe(1);
    expect(detail.oeuvres[0].salle).toEqual({ slug: 'soigner', nom: 'Soigner' });
    expect(detail.musee).toBeNull();
    expect(findOne).toHaveBeenCalledWith({ where: { slug: 'soigner' }, relations: { musee: true } });
    expect(find).toHaveBeenCalledWith(expect.objectContaining({ where: { salleId: 'id-soigner' } }));

    await expect(s.parSlug('inconnue')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('indique le musée de la salle et de ses œuvres', async () => {
    const louvre = { slug: 'louvre', nom: 'Le Louvre' };
    const findOne = vi.fn().mockResolvedValue({ ...soigner, musee: louvre });
    const find = vi.fn().mockResolvedValue([{ slug: 'vaccin', titre: 'Vaccin' }]);

    const detail = await service(findOne, find).parSlug('soigner');

    expect(detail.musee).toEqual(louvre);
    expect(detail.oeuvres[0].musee).toEqual(louvre);
  });
});

describe('SallesController', () => {
  it('délègue au service', async () => {
    const svc = { lister: vi.fn().mockResolvedValue([]), parSlug: vi.fn().mockResolvedValue('salle') };
    const controller = new SallesController(svc as unknown as SallesService);
    await expect(controller.lister()).resolves.toEqual([]);
    await expect(controller.parSlug('soigner')).resolves.toBe('salle');
  });
});
