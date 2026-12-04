import { BadRequestException, NotFoundException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it, vi } from 'vitest';
import { In, IsNull, Not, Repository } from 'typeorm';
import { Oeuvre } from '../oeuvres/oeuvre.entity';
import { fauxQueryBuilder } from '../test-utils';
import { ParcoursController } from './parcours.controller';
import { Parcours } from './parcours.entity';
import { ParcoursService } from './parcours.service';
import { genererSlug, suffixeAleatoire } from './slug';
import { SuggestionParcoursQueryDto } from './suggestion-parcours.query.dto';

const express = { slug: 'express', titre: 'Express', description: '', dureeMinutes: 15 };

function service(findOne = vi.fn(), oeuvresExposees: unknown[] = []) {
  const qb = fauxQueryBuilder({ many: [{ ...express, nbEtapes: 2 }] });
  const oeuvres = { find: vi.fn().mockResolvedValue(oeuvresExposees) };
  return new ParcoursService(
    { createQueryBuilder: vi.fn(() => qb), findOne } as unknown as Repository<Parcours>,
    oeuvres as unknown as Repository<Oeuvre>,
  );
}

describe('ParcoursService', () => {
  it('liste les parcours avec leur nombre d’étapes', async () => {
    await expect(service().lister()).resolves.toEqual([{ ...express, nbEtapes: 2 }]);
  });

  it('ne liste que les parcours du musée, pas ceux créés par une IA', async () => {
    const qb = fauxQueryBuilder({ many: [] });
    const s = new ParcoursService(
      { createQueryBuilder: vi.fn(() => qb) } as unknown as Repository<Parcours>,
      {} as Repository<Oeuvre>,
    );
    await s.lister();
    expect(qb.andWhere).toHaveBeenCalledWith('p.source = :source', { source: 'musee' });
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

describe('ParcoursService.suggerer', () => {
  const espace = { id: 's1', slug: 'explorer-l-univers', nom: "Explorer l'Univers", theme: 'espace', ordre: 1 };
  const sante = { id: 's2', slug: 'soigner', nom: 'Soigner', theme: 'santé', ordre: 2 };
  const exposees = [
    { slug: 'trou-noir', titre: 'Trou noir', annee: 2019, resume: 'Une image.', salle: espace },
    { slug: 'arnm', titre: 'ARNm', annee: 2020, resume: 'Un vaccin.', salle: sante },
  ];
  const query = (champs: Partial<SuggestionParcoursQueryDto> = {}) =>
    Object.assign(new SuggestionParcoursQueryDto(), champs);

  it('compose une visite à partir des seules œuvres exposées dans une salle', async () => {
    const oeuvres = { find: vi.fn().mockResolvedValue(exposees) };
    const s = new ParcoursService({} as Repository<Parcours>, oeuvres as unknown as Repository<Oeuvre>);

    await expect(s.suggerer(query({ themes: ['Santé'], duree: 10 }))).resolves.toEqual({
      titre: 'Visite de 10 min : Soigner',
      dureeMinutes: 10,
      themes: ['Santé'],
      etapes: [
        {
          ordre: 1,
          commentaire: 'Bienvenue ! Commençons dans la salle « Soigner ». ARNm (2020) : Un vaccin.',
          oeuvre: expect.objectContaining({ slug: 'arnm', salle: { slug: 'soigner', nom: 'Soigner' } }),
        },
      ],
    });
    expect(oeuvres.find).toHaveBeenCalledWith({ where: { salleId: Not(IsNull()) }, relations: { salle: { musee: true } } });
  });

  it('prend tout le musée sans thème', async () => {
    const visite = await service(vi.fn(), exposees).suggerer(query());
    expect(visite.themes).toEqual([]);
    expect(visite.etapes.map((etape) => etape.oeuvre.slug)).toEqual(['trou-noir', 'arnm']);
  });

  it('liste les thèmes valides quand aucun ne correspond, pour que l’appelant corrige sa demande', async () => {
    await expect(service(vi.fn(), exposees).suggerer(query({ themes: ['cuisine'] }))).rejects.toThrow(
      new NotFoundException('Aucune salle ne correspond aux thèmes « cuisine ». Thèmes disponibles : espace, santé'),
    );
  });

  it('le signale quand aucune œuvre n’est exposée', async () => {
    await expect(service().suggerer(query())).rejects.toThrow(
      new NotFoundException('Aucune œuvre n’est exposée pour le moment'),
    );
  });
});

describe('SuggestionParcoursQueryDto', () => {
  async function lire(plain: Record<string, unknown>) {
    const dto = plainToInstance(SuggestionParcoursQueryDto, plain);
    return { dto, erreurs: (await validate(dto)).map((erreur) => erreur.property) };
  }

  it('vaut 20 minutes sur tout le musée par défaut', async () => {
    const { dto, erreurs } = await lire({});
    expect(dto).toMatchObject({ duree: 20, themes: undefined });
    expect(erreurs).toEqual([]);
  });

  it('découpe les thèmes séparés par des virgules ou répétés', async () => {
    expect((await lire({ themes: ' espace, santé ,,', duree: '45' })).dto).toMatchObject({
      themes: ['espace', 'santé'],
      duree: 45,
    });
    expect((await lire({ themes: ['espace', 'climat'] })).dto.themes).toEqual(['espace', 'climat']);
  });

  it.each([
    [{ duree: '4' }, 'duree'],
    [{ duree: '121' }, 'duree'],
    [{ duree: 'longue' }, 'duree'],
    [{ themes: Array.from({ length: 11 }, (_, i) => `t${i}`).join(',') }, 'themes'],
    [{ themes: 'x'.repeat(51) }, 'themes'],
  ])('refuse %o', async (plain, propriete) => {
    expect((await lire(plain)).erreurs).toEqual([propriete]);
  });
});

describe('ParcoursController', () => {
  it('délègue au service', async () => {
    const svc = {
      lister: vi.fn().mockResolvedValue([]),
      parSlug: vi.fn().mockResolvedValue('parcours'),
      suggerer: vi.fn().mockResolvedValue('proposition'),
    };
    const controller = new ParcoursController(svc as unknown as ParcoursService);
    const query = new SuggestionParcoursQueryDto();
    await expect(controller.lister()).resolves.toEqual([]);
    await expect(controller.parSlug('express')).resolves.toBe('parcours');
    await expect(controller.suggerer(query)).resolves.toBe('proposition');
    expect(svc.suggerer).toHaveBeenCalledWith(query);
  });
});

describe('ParcoursService.preparer et creer', () => {
  const salle = { slug: 'soigner', nom: 'Soigner' };
  const oeuvres = [
    { slug: 'arnm', titre: 'ARNm', annee: 2020, salle },
    { slug: 'crispr', titre: 'CRISPR', annee: 2012, salle },
  ];
  const nouveau = {
    titre: 'Ma visite santé',
    etapes: [{ oeuvre: 'crispr', commentaire: 'D’abord' }, { oeuvre: 'arnm' }],
  };

  function depots() {
    const parcours = {
      create: vi.fn((entite: object) => ({ ...entite })),
      save: vi.fn(async (entite: object) => ({ ...entite, id: 'p-1' })),
    };
    const depotOeuvres = { find: vi.fn().mockResolvedValue(oeuvres) };
    const s = new ParcoursService(
      parcours as unknown as Repository<Parcours>,
      depotOeuvres as unknown as Repository<Oeuvre>,
    );
    return { s, parcours, depotOeuvres };
  }

  it('prépare la visite dans l’ordre donné, 4 minutes par étape, sans l’enregistrer', async () => {
    const { s, parcours, depotOeuvres } = depots();

    const prepare = await s.preparer(nouveau, 'mcp');

    expect(depotOeuvres.find).toHaveBeenCalledWith({ where: { slug: In(['crispr', 'arnm']) }, relations: { salle: true } });
    expect(prepare).toMatchObject({
      titre: 'Ma visite santé',
      description: '',
      dureeMinutes: 8,
      source: 'mcp',
      etapes: [
        { ordre: 1, commentaire: 'D’abord', oeuvre: { slug: 'crispr' } },
        { ordre: 2, commentaire: '', oeuvre: { slug: 'arnm' } },
      ],
    });
    expect(prepare.slug).toMatch(/^ma-visite-sante-[0-9a-f]{6}$/);
    expect(parcours.save).not.toHaveBeenCalled();
  });

  it('liste les œuvres introuvables, sans doublon', async () => {
    const { s } = depots();

    await expect(
      s.preparer({ titre: 'X', etapes: [{ oeuvre: 'licorne' }, { oeuvre: 'arnm' }, { oeuvre: 'licorne' }] }, 'mcp'),
    ).rejects.toThrow(new BadRequestException('Œuvres introuvables : licorne'));
  });

  it('enregistre la visite et renvoie son détail', async () => {
    const { s, parcours } = depots();

    const cree = await s.creer({ ...nouveau, description: 'Pour Léo' }, 'mcp');

    expect(parcours.save).toHaveBeenCalledTimes(1);
    expect(cree).toMatchObject({
      titre: 'Ma visite santé',
      description: 'Pour Léo',
      source: 'mcp',
      nbEtapes: 2,
      etapes: [{ ordre: 1, oeuvre: { slug: 'crispr', salle: { slug: 'soigner' } } }, { ordre: 2 }],
    });
  });
});

describe('genererSlug', () => {
  it.each([
    ["L'espace & la santé !", 'l-espace-la-sante-abc123'],
    ['   ', 'visite-abc123'],
    ['Étape '.repeat(20), `${'etape-'.repeat(10).slice(0, 59)}-abc123`],
  ])('« %s » → %s', (titre, attendu) => {
    expect(genererSlug(titre, 'abc123')).toBe(attendu);
  });

  it('ajoute un suffixe aléatoire de 6 caractères hexadécimaux', () => {
    expect(suffixeAleatoire()).toMatch(/^[0-9a-f]{6}$/);
    expect(genererSlug('Visite')).toMatch(/^visite-[0-9a-f]{6}$/);
  });
});
