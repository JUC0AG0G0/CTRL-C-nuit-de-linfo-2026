import { BadRequestException, HttpStatus, NotFoundException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { QueryFailedError } from 'typeorm';
import { describe, expect, it } from 'vitest';
import { aujourdhui } from './dates';
import { normaliserErreur } from './erreurs';
import { decalage, paginer } from './page.dto';
import { PaginationQueryDto } from './pagination.dto';

function erreurPostgres(code?: string): QueryFailedError {
  return new QueryFailedError('SELECT 1', [], Object.assign(new Error('pg'), { code }));
}

describe('aujourdhui', () => {
  it('renvoie la date UTC au format AAAA-MM-JJ', () => {
    expect(aujourdhui(new Date('2026-12-03T23:30:00Z'))).toBe('2026-12-03');
    expect(aujourdhui()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('pagination', () => {
  it('calcule skip/take et construit la page', () => {
    const query = Object.assign(new PaginationQueryDto(), { page: 3, parPage: 10 });
    expect(decalage(query)).toEqual({ skip: 20, take: 10 });
    expect(paginer(['a'], 21, query)).toEqual({ items: ['a'], total: 21, page: 3, parPage: 10 });
  });

  it('applique les valeurs par défaut et refuse parPage > 50', async () => {
    const defaut = plainToInstance(PaginationQueryDto, {});
    expect(defaut).toMatchObject({ page: 1, parPage: 20 });
    expect(await validate(defaut)).toHaveLength(0);

    const tropGrand = plainToInstance(PaginationQueryDto, { page: '2', parPage: '51' });
    expect(tropGrand.page).toBe(2);
    expect(await validate(tropGrand)).not.toHaveLength(0);
  });
});

describe('normaliserErreur', () => {
  it('garde le message d’une HttpException', () => {
    expect(normaliserErreur(new NotFoundException('Salle « x » introuvable'))).toEqual({
      statusCode: 404,
      error: 'Not Found',
      message: 'Salle « x » introuvable',
      details: [],
    });
  });

  it('accepte une réponse sous forme de texte', () => {
    expect(normaliserErreur(new BadRequestException('texte')).message).toBe('texte');
    const brute = new NotFoundException();
    Object.defineProperty(brute, 'getResponse', { value: () => 'brut' });
    expect(normaliserErreur(brute).message).toBe('brut');
  });

  it('liste les erreurs du ValidationPipe dans details', () => {
    const erreur = normaliserErreur(new BadRequestException(['page doit être un entier', 42]));
    expect(erreur).toMatchObject({
      statusCode: 400,
      message: 'Paramètres invalides',
      details: ['page doit être un entier', '42'],
    });
  });

  it('se rabat sur le message de l’exception si le corps n’en a pas', () => {
    const exception = new BadRequestException({ autre: true });
    expect(normaliserErreur(exception).message).toBe(exception.message);
  });

  it('utilise « Error » pour un code HTTP inconnu', () => {
    const exception = new BadRequestException();
    Object.defineProperty(exception, 'getStatus', { value: () => 499 });
    expect(normaliserErreur(exception).error).toBe('Error');
  });

  it.each([
    ['23505', HttpStatus.CONFLICT],
    ['23503', HttpStatus.CONFLICT],
    ['22P02', HttpStatus.BAD_REQUEST],
    ['22007', HttpStatus.BAD_REQUEST],
    ['22008', HttpStatus.BAD_REQUEST],
  ])('traduit le code Postgres %s', (code, statut) => {
    expect(normaliserErreur(erreurPostgres(code)).statusCode).toBe(statut);
  });

  it('masque les erreurs inattendues derrière une 500', () => {
    expect(normaliserErreur(erreurPostgres('99999'))).toMatchObject({
      statusCode: 500,
      message: 'Erreur interne',
    });
    expect(normaliserErreur(erreurPostgres()).statusCode).toBe(500);
    expect(normaliserErreur(new Error('secret interne')).message).toBe('Erreur interne');
  });
});
