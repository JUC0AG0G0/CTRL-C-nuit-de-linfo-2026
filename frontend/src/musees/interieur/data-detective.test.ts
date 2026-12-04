import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OEUVRES_LOUVRE } from '../louvre/oeuvres';
import { OEUVRES_METROPOLITAN } from '../metropolitan/oeuvres';
import { OEUVRES_PALAIS } from '../musee-du-palais/oeuvres';
import { OEUVRES as OEUVRES_CAIRE } from '../egypte-caire/oeuvres';
import { OEUVRES_MASP } from '../masp/oeuvres';
import { creerEnquete, enregistrerDecision, lireDecision, verifierPreuve } from './data-detective';

const MUSEES = [
  { id: 'louvre', prefixe: 'LUV', oeuvres: OEUVRES_LOUVRE, cible: 'jeux-olympiques-multicontinentaux' },
  { id: 'metropolitan', prefixe: 'MET', oeuvres: OEUVRES_METROPOLITAN, cible: 'esport-milliard-spectateurs' },
  { id: 'musee-du-palais', prefixe: 'PAL', oeuvres: OEUVRES_PALAIS, cible: 'monde-virtuel-millions-joueurs' },
  { id: 'musee-egyptien', prefixe: 'CAI', oeuvres: OEUVRES_CAIRE, cible: 'reconstruction-ecosystemes-disparus' },
  { id: 'masp', prefixe: 'MAS', oeuvres: OEUVRES_MASP, cible: 'fresque-histoire-humanite' },
] as const;

describe('scénarios Data Detective des musées visitables', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.useRealTimers());

  it.each(MUSEES)('$id : génère un catalogue stable et une cible qui varie parmi les œuvres', ({ id, prefixe, oeuvres, cible }) => {
    const enquete = creerEnquete(id, oeuvres);
    expect(enquete).not.toBeNull();
    if (!enquete) return;

    expect(enquete.catalogue).toHaveLength(oeuvres.length);
    expect(enquete.nombreInitial).toBe(oeuvres.length - 1);
    expect(enquete.nombrePropose).toBe(oeuvres.length);
    expect(enquete.cibleSlug).toBe(cible);
    expect(oeuvres.findIndex(({ slug }) => slug === cible)).toBeGreaterThan(0);
    expect(new Set(enquete.catalogue.map(({ reference }) => reference)).size).toBe(oeuvres.length);
    expect(enquete.catalogue.every(({ reference }) => reference.startsWith(`${prefixe}-INV-`))).toBe(true);
    expect(enquete.catalogue.every(({ reference }) => /^\w+-INV-\d{10}$/.test(reference))).toBe(true);

    const catalogueInverse = creerEnquete(id, [...oeuvres].reverse())?.catalogue;
    expect(catalogueInverse?.find(({ slug }) => slug === cible)?.reference).toBe(enquete.referenceCible);
  });

  it('utilise une œuvre cible différente dans chaque musée et ignore les musées sans scénario', () => {
    const cibles = MUSEES.map(({ id, oeuvres }) => creerEnquete(id, oeuvres)?.cibleSlug);
    expect(new Set(cibles).size).toBe(MUSEES.length);
    expect(creerEnquete('inconnu', OEUVRES_LOUVRE)).toBeNull();
    expect(creerEnquete('louvre', [])).toBeNull();
  });

  it('accepte la référence présente au catalogue et rejette une preuve incorrecte', () => {
    const enquete = creerEnquete('louvre', OEUVRES_LOUVRE)!;
    const autreReference = enquete.catalogue.find(({ slug }) => slug !== enquete.cibleSlug)!.reference;
    expect(verifierPreuve(enquete.referenceCible, enquete)).toBe(true);
    expect(verifierPreuve(autreReference, enquete)).toBe(false);
    expect(verifierPreuve('', enquete)).toBe(false);
  });

  it('conserve le choix, le motif, la preuve et la date dans la clé propre au musée', () => {
    const enquete = creerEnquete('louvre', OEUVRES_LOUVRE)!;
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-04T10:00:00.000Z'));
    const decision = enregistrerDecision(localStorage, enquete, 'verification-demandee', 'Je souhaite une source supplémentaire.');

    expect(decision).toEqual({
      etatInitial: 9,
      correctionProposee: 10,
      choix: 'verification-demandee',
      motif: 'Je souhaite une source supplémentaire.',
      date: '2026-12-04T10:00:00.000Z',
      preuve: enquete.referenceCible,
    });
    expect(lireDecision(localStorage, enquete)).toEqual(decision);

    const autreEnquete = creerEnquete('masp', OEUVRES_MASP)!;
    expect(lireDecision(localStorage, autreEnquete)).toBeNull();
  });

  it('ignore les données enregistrées invalides sans faire planter la lecture', () => {
    const enquete = creerEnquete('louvre', OEUVRES_LOUVRE)!;
    localStorage.setItem(enquete.cleStockage, '{');
    expect(lireDecision(localStorage, enquete)).toBeNull();
    expect(lireDecision({ getItem: () => { throw new Error('stockage indisponible'); } }, enquete)).toBeNull();
  });
});
