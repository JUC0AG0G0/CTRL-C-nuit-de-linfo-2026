import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { Repository } from 'typeorm';
import { fauxQueryBuilder } from '../test-utils';
import { ParcoursController } from './parcours.controller';
import { Parcours } from './parcours.entity';
import { ParcoursService } from './parcours.service';

const express = { slug: 'express', titre: 'Express', description: '', dureeMinutes: 15 };

function service(findOne = vi.fn()) {
  const qb = fauxQueryBuilder({ many: [{ ...express, nbEtapes: 2 }] });
  return new ParcoursService({ createQueryBuilder: vi.fn(() => qb), findOne } as unknown as Repository<Parcours>);
}

describe('ParcoursService', () => {
  it('liste les parcours avec leur nombre d’étapes', async () => {
    await expect(service().lister()).resolves.toEqual([{ ...express, nbEtapes: 2 }]);
  });

  it('renvoie un parcours et ses étapes, ou 404', async () => {
    const findOne = vi
      .fn()
      .mockResolvedValueOnce({
        ...express,
        etapes: [{ ordre: 1, commentaire: 'Début', oeuvre: { slug: 'vaccin', salle: null } }],
      })
      .mockResolvedValueOnce(null);
    const s = service(findOne);

    await expect(s.parSlug('express')).resolves.toMatchObject({
      nbEtapes: 1,
      etapes: [{ ordre: 1, commentaire: 'Début', oeuvre: { slug: 'vaccin' } }],
    });
    await expect(s.parSlug('inconnu')).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('ParcoursController', () => {
  it('délègue au service', async () => {
    const svc = { lister: vi.fn().mockResolvedValue([]), parSlug: vi.fn().mockResolvedValue('parcours') };
    const controller = new ParcoursController(svc as unknown as ParcoursService);
    await expect(controller.lister()).resolves.toEqual([]);
    await expect(controller.parSlug('express')).resolves.toBe('parcours');
  });
});
