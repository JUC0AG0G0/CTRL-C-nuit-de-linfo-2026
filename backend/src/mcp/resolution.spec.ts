import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MuseesService } from '../musees/musees.service';
import { OeuvresService } from '../oeuvres/oeuvres.service';
import { SallesService } from '../salles/salles.service';
import { choisir, ResolveurNoms } from './resolution';

const LOUVRE = { slug: 'louvre', nom: 'Le Louvre', ville: 'Paris' };
const MASP = { slug: 'masp', nom: 'MASP', ville: 'São Paulo' };
const PHYSIQUE_LOUVRE = { slug: 'louvre-physique', nom: 'Physique', theme: 'physique', musee: { slug: 'louvre', nom: 'Le Louvre' } };
const PHYSIQUE_MASP = { slug: 'masp-physique', nom: 'Physique', theme: 'physique', musee: { slug: 'masp', nom: 'MASP' } };
const UNIVERS = { slug: 'explorer-l-univers', nom: "Explorer l'Univers", theme: 'espace', musee: null };

function oeuvres(...titres: string[]) {
  return { items: titres.map((titre, i) => ({ slug: `o${i}`, titre })), total: titres.length, page: 1, parPage: 20 };
}

describe('choisir', () => {
  const noms = (texte: string) => [texte];

  it('préfère une correspondance exacte, sans accents ni majuscules', () => {
    expect(choisir(['Santé', 'Santé publique'], noms, 'sante')).toEqual(['Santé']);
  });

  it('accepte sinon un nom qui contient la recherche', () => {
    expect(choisir(['Santé publique', 'Sport'], noms, 'publique')).toEqual(['Santé publique']);
    expect(choisir(['Sport'], noms, 'musique')).toEqual([]);
  });
});

describe('ResolveurNoms', () => {
  const musees = { lister: vi.fn() };
  const salles = { lister: vi.fn() };
  const recherche = { chercher: vi.fn() };
  let noms: ResolveurNoms;

  beforeEach(() => {
    vi.resetAllMocks();
    musees.lister.mockResolvedValue([LOUVRE, MASP]);
    salles.lister.mockResolvedValue([PHYSIQUE_LOUVRE, PHYSIQUE_MASP, UNIVERS]);
    noms = new ResolveurNoms(
      musees as unknown as MuseesService,
      salles as unknown as SallesService,
      recherche as unknown as OeuvresService,
    );
  });

  it('retrouve un musée par son nom ou sa ville', async () => {
    await expect(noms.musee('le louvre')).resolves.toBe(LOUVRE);
    await expect(noms.musee('Sao Paulo')).resolves.toBe(MASP);
  });

  it('liste les musées disponibles quand aucun ne correspond', async () => {
    await expect(noms.musee('Prado')).rejects.toThrow(
      new NotFoundException('Aucun musée ne correspond à « Prado ». Musées disponibles : Le Louvre, MASP'),
    );
  });

  it('demande de préciser quand plusieurs musées correspondent', async () => {
    await expect(noms.musee('a')).rejects.toThrow('Plusieurs musées correspondent à « a » : Le Louvre, MASP. Précise le nom.');
  });

  it('retrouve une salle par son thème', async () => {
    await expect(noms.salle('espace')).resolves.toBe(UNIVERS);
  });

  it('demande le musée quand une salle porte le même nom dans plusieurs musées', async () => {
    await expect(noms.salle('Physique')).rejects.toThrow('(musées : Le Louvre, MASP). Précise le musée.');
    await expect(noms.salle('Physique', 'MASP')).resolves.toBe(PHYSIQUE_MASP);
  });

  it('cite le musée quand la salle n’y existe pas', async () => {
    await expect(noms.salle('espace', 'Le Louvre')).rejects.toThrow(
      'Aucune salle ne correspond à « espace » dans Le Louvre. Salles disponibles : Physique',
    );
  });

  it('signale une salle sans musée par un libellé lisible', async () => {
    salles.lister.mockResolvedValue([UNIVERS, { ...UNIVERS, slug: 'autre' }]);

    await expect(noms.salle('espace')).rejects.toThrow('(musées : sans musée)');
  });

  it('retrouve une œuvre par son titre exact parmi les résultats', async () => {
    recherche.chercher.mockResolvedValue(oeuvres('Les vaccins à ARN messager', 'Vaccins contre le paludisme'));

    await expect(noms.oeuvre('les vaccins a arn messager')).resolves.toMatchObject({ slug: 'o0' });
    expect(recherche.chercher.mock.calls[0][0]).toMatchObject({ q: 'les vaccins a arn messager', page: 1, parPage: 20 });
  });

  it('accepte le seul résultat de la recherche même si le titre diffère', async () => {
    recherche.chercher.mockResolvedValue(oeuvres('Découverte du boson de Higgs'));

    await expect(noms.oeuvre('Higgs boson')).resolves.toMatchObject({ slug: 'o0' });
  });

  it('explique quoi faire quand aucune ou plusieurs œuvres correspondent', async () => {
    recherche.chercher.mockResolvedValueOnce(oeuvres());
    await expect(noms.oeuvre('Atlantide')).rejects.toThrow('Utilise chercher_oeuvre pour trouver son titre exact.');

    recherche.chercher.mockResolvedValueOnce(oeuvres('Vaccin A', 'Vaccin B'));
    await expect(noms.oeuvre('vaccin')).rejects.toThrow('Plusieurs œuvres correspondent à « vaccin » : Vaccin A, Vaccin B. Précise le titre.');
  });
});
