import { NotFoundException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Repository } from 'typeorm';
import { Exposition } from './exposition.entity';
import { estEnCours } from './exposition.mapper';
import { ExpositionsController } from './expositions.controller';
import { ExpositionsService } from './expositions.service';
import { ListeExpositionsQueryDto } from './liste-expositions.query.dto';

const expo = (slug: string, dateDebut: string, dateFin: string) =>
  ({ slug, titre: slug, description: '', dateDebut, dateFin, imageUrl: null, imageAlt: null, oeuvres: [] }) as unknown as Exposition;

const passee = expo('passee', '2020-01-01', '2020-12-31');
const ouverte = expo('ouverte', '2026-12-01', '2026-12-31');

function service(find = vi.fn().mockResolvedValue([passee, ouverte]), findOne = vi.fn()) {
  return new ExpositionsService({ find, findOne } as unknown as Repository<Exposition>);
}

const query = (enCours?: boolean) => Object.assign(new ListeExpositionsQueryDto(), { enCours });

describe('ExpositionsService', () => {
  afterEach(() => vi.useRealTimers());

  it('calcule enCours et filtre la liste', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-04T03:00:00Z'));
    const s = service();

    expect((await s.lister(query())).map((e) => e.slug)).toEqual(['passee', 'ouverte']);
    expect((await s.lister(query(true))).map((e) => e.slug)).toEqual(['ouverte']);
    expect((await s.lister(query(false))).map((e) => e.slug)).toEqual(['passee']);
  });

  it('renvoie une exposition et ses œuvres, ou 404', async () => {
    const findOne = vi
      .fn()
      .mockResolvedValueOnce({ ...ouverte, oeuvres: [{ slug: 'vaccin', salle: null }] })
      .mockResolvedValueOnce(null);
    const s = service(undefined, findOne);

    await expect(s.parSlug('ouverte')).resolves.toMatchObject({
      slug: 'ouverte',
      oeuvres: [{ slug: 'vaccin', salle: null }],
    });
    await expect(s.parSlug('inconnue')).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('estEnCours', () => {
  it('inclut les bornes', () => {
    expect(estEnCours(ouverte, '2026-12-01')).toBe(true);
    expect(estEnCours(ouverte, '2026-12-31')).toBe(true);
    expect(estEnCours(ouverte, '2027-01-01')).toBe(false);
  });
});

describe('ListeExpositionsQueryDto', () => {
  it.each([
    ['true', true],
    ['false', false],
  ])('convertit enCours=%s', async (brut, attendu) => {
    const dto = plainToInstance(ListeExpositionsQueryDto, { enCours: brut });
    expect(dto.enCours).toBe(attendu);
    expect(await validate(dto)).toHaveLength(0);
  });

  it('refuse une autre valeur', async () => {
    const dto = plainToInstance(ListeExpositionsQueryDto, { enCours: 'peut-être' });
    expect(await validate(dto)).not.toHaveLength(0);
  });
});

describe('ExpositionsController', () => {
  it('délègue au service', async () => {
    const svc = { lister: vi.fn().mockResolvedValue([]), parSlug: vi.fn().mockResolvedValue('expo') };
    const controller = new ExpositionsController(svc as unknown as ExpositionsService);
    await expect(controller.lister(query())).resolves.toEqual([]);
    await expect(controller.parSlug('ouverte')).resolves.toBe('expo');
  });
});
