import { describe, expect, it } from 'vitest';
import { Salle } from '../salles/salle.entity';
import {
  choisirOeuvres,
  commenter,
  nombreEtapes,
  normaliser,
  OeuvreEnSalle,
  salleCorrespond,
  suggererParcours,
  titrer,
} from './suggestion';

function salle(id: string, nom: string, theme: string, ordre: number): Salle {
  return { id, slug: `salle-${id}`, nom, theme, ordre } as Salle;
}

const espace = salle('espace', "Explorer l'Univers", 'espace', 1);
const sante = salle('sante', 'Soigner', 'santé', 2);
const climat = salle('climat', 'Énergie et climat', 'climat', 3);

function oeuvre(slug: string, annee: number | null, lieu: Salle, resume = `Résumé ${slug}.`) {
  return { slug, titre: slug, annee, resume, salle: lieu } as OeuvreEnSalle;
}

const higgs = oeuvre('higgs', 2012, espace);
const trouNoir = oeuvre('trou-noir', 2019, espace);
const webb = oeuvre('webb', 2021, espace);
const crispr = oeuvre('crispr', 2012, sante);
const arnm = oeuvre('arnm', 2020, sante);
const paris = oeuvre('paris', 2015, climat);
const toutes = [webb, arnm, paris, higgs, crispr, trouNoir];

describe('normaliser', () => {
  it('retire accents, espaces autour et majuscules', () => {
    expect(normaliser('  Santé ')).toBe('sante');
    expect(normaliser('Énergie')).toBe('energie');
  });
});

describe('nombreEtapes', () => {
  it.each([
    [5, 2],
    [20, 5],
    [45, 11],
    [120, 12],
  ])('%i min donnent %i étapes', (duree, etapes) => {
    expect(nombreEtapes(duree)).toBe(etapes);
  });
});

describe('salleCorrespond', () => {
  it('accepte toutes les salles sans thème demandé', () => {
    expect(salleCorrespond(sante, [])).toBe(true);
  });

  it.each([['Santé'], ['SANTE'], ['salle-sante'], ['soigner']])(
    'reconnaît la salle Soigner avec « %s »',
    (theme) => {
      expect(salleCorrespond(sante, [theme])).toBe(true);
    },
  );

  it('refuse une salle hors des thèmes demandés', () => {
    expect(salleCorrespond(sante, ['espace', 'climat'])).toBe(false);
  });
});

describe('choisirOeuvres', () => {
  it('alterne entre les salles puis remet les œuvres dans l’ordre de visite', () => {
    expect(choisirOeuvres(toutes, 4).map((o) => o.slug)).toEqual([
      'higgs',
      'trou-noir',
      'crispr',
      'paris',
    ]);
  });

  it('se limite aux œuvres disponibles', () => {
    expect(choisirOeuvres([arnm, crispr], 10).map((o) => o.slug)).toEqual([
      'crispr',
      'arnm',
    ]);
  });

  it('place les œuvres sans année en fin de salle', () => {
    const sansAnnee = oeuvre('sans-annee', null, sante);
    expect(choisirOeuvres([sansAnnee, arnm], 5).map((o) => o.slug)).toEqual([
      'arnm',
      'sans-annee',
    ]);
  });

  it('départage par titre deux œuvres de la même année', () => {
    const b = oeuvre('b', 2012, sante);
    const a = oeuvre('a', 2012, sante);
    expect(choisirOeuvres([b, a], 5).map((o) => o.slug)).toEqual(['a', 'b']);
  });

  it('ne renvoie rien sans œuvre', () => {
    expect(choisirOeuvres([], 5)).toEqual([]);
  });
});

describe('commenter', () => {
  it('accueille le visiteur à la première étape', () => {
    expect(commenter(higgs, undefined)).toBe(
      "Bienvenue ! Commençons dans la salle « Explorer l'Univers ». higgs (2012) : Résumé higgs.",
    );
  });

  it('annonce le changement de salle', () => {
    expect(commenter(crispr, higgs)).toBe(
      'Direction la salle « Soigner ». crispr (2012) : Résumé crispr.',
    );
  });

  it('enchaîne simplement dans la même salle', () => {
    expect(commenter(arnm, crispr)).toBe('arnm (2020) : Résumé arnm.');
  });

  it('s’adapte à une œuvre sans année ni résumé', () => {
    expect(commenter(oeuvre('mystere', null, sante, ''), crispr)).toBe('mystere.');
  });
});

describe('titrer', () => {
  it.each([
    [[sante], 'Visite de 20 min : Soigner'],
    [[sante, sante, espace], "Visite de 20 min : Soigner et Explorer l'Univers"],
    [[espace, sante, climat], "Visite de 20 min : Explorer l'Univers, Soigner et Énergie et climat"],
  ])('nomme la visite d’après ses salles', (salles, titre) => {
    expect(titrer(salles, 20)).toBe(titre);
  });
});

describe('suggererParcours', () => {
  it('compose une visite complète sur les thèmes demandés', () => {
    const visite = suggererParcours(toutes, ['espace', 'santé'], 15);

    expect(visite).not.toBeNull();
    expect(visite?.titre).toBe("Visite de 15 min : Explorer l'Univers et Soigner");
    expect(visite?.dureeMinutes).toBe(15);
    expect(visite?.themes).toEqual(['espace', 'santé']);
    expect(visite?.etapes.map((e) => [e.ordre, e.oeuvre.slug])).toEqual([
      [1, 'higgs'],
      [2, 'trou-noir'],
      [3, 'crispr'],
      [4, 'arnm'],
    ]);
    expect(visite?.etapes[2].commentaire).toMatch(/^Direction la salle « Soigner »/);
  });

  it('renvoie null si aucune salle ne correspond', () => {
    expect(suggererParcours(toutes, ['cuisine'], 20)).toBeNull();
  });
});
