import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { Repository } from 'typeorm';
import { fauxQueryBuilder } from '../test-utils';
import { Oeuvre } from './oeuvre.entity';
import { OeuvresController } from './oeuvres.controller';
import { OeuvresService } from './oeuvres.service';
import { RechercheOeuvresQueryDto } from './recherche-oeuvres.query.dto';

const salle = { slug: 'soigner', nom: 'Soigner' };
const vaccin = {
  slug: 'vaccin-arn',
  titre: 'Vaccin ARN',
  annee: 2020,
  resume: 'Résumé',
  description: 'Description',
  domaine: 'santé',
  origine: 'Monde',
  imageUrl: null,
  imageAlt: null,
  salle,
} as unknown as Oeuvre;

function service(qb = fauxQueryBuilder({ many: [vaccin], count: 1 }), findOne = vi.fn()) {
  const repo = { createQueryBuilder: vi.fn(() => qb), findOne } as unknown as Repository<Oeuvre>;
  return { service: new OeuvresService(repo), qb, findOne };
}

const query = (valeurs: Partial<RechercheOeuvresQueryDto> = {}) =>
  Object.assign(new RechercheOeuvresQueryDto(), valeurs);

describe('OeuvresService', () => {
  it('renvoie une page de résumés sans filtre', async () => {
    const { service: s, qb } = service();
    const page = await s.chercher(query());

    expect(page).toEqual({
      items: [expect.objectContaining({ slug: 'vaccin-arn', salle })],
      total: 1,
      page: 1,
      parPage: 20,
    });
    expect(qb.andWhere).not.toHaveBeenCalled();
    expect(qb.skip).toHaveBeenCalledWith(0);
  });

  it('applique tous les filtres et échappe les jokers LIKE', async () => {
    const { service: s, qb } = service();
    await s.chercher(query({ q: '  100%_sûr ', salle: 'soigner', musee: 'louvre', de: 2010, a: 2030 }));

    expect(qb.andWhere).toHaveBeenCalledWith(expect.stringContaining('unaccent'), {
      q: '%100\\%\\_sûr%',
    });
    expect(qb.andWhere).toHaveBeenCalledWith('s.slug = :salle', { salle: 'soigner' });
    expect(qb.andWhere).toHaveBeenCalledWith('m.slug = :musee', { musee: 'louvre' });
    expect(qb.andWhere).toHaveBeenCalledWith('o.annee >= :de', { de: 2010 });
    expect(qb.andWhere).toHaveBeenCalledWith('o.annee <= :a', { a: 2030 });
  });

  it('ignore une recherche vide', async () => {
    const { service: s, qb } = service();
    await s.chercher(query({ q: '   ' }));
    expect(qb.andWhere).not.toHaveBeenCalled();
  });

  it('renvoie la fiche complète, ou 404', async () => {
    const findOne = vi.fn().mockResolvedValueOnce({ ...vaccin, salle: null }).mockResolvedValueOnce(null);
    const { service: s } = service(undefined, findOne);

    await expect(s.parSlug('vaccin-arn')).resolves.toMatchObject({
      slug: 'vaccin-arn',
      description: 'Description',
      origine: 'Monde',
      salle: null,
      musee: null,
    });
    expect(findOne).toHaveBeenCalledWith({
      where: { slug: 'vaccin-arn' },
      relations: { salle: { musee: true } },
    });
    await expect(s.parSlug('inconnue')).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('OeuvresController', () => {
  it('délègue au service', async () => {
    const svc = { chercher: vi.fn().mockResolvedValue('page'), parSlug: vi.fn().mockResolvedValue('fiche') };
    const controller = new OeuvresController(svc as unknown as OeuvresService);

    await expect(controller.chercher(query())).resolves.toBe('page');
    await expect(controller.parSlug('vaccin-arn')).resolves.toBe('fiche');
    expect(svc.parSlug).toHaveBeenCalledWith('vaccin-arn');
  });
});
