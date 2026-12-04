import { describe, expect, it } from 'vitest';
import { pourVisiteur } from './pour-visiteur';

describe('pourVisiteur', () => {
  it('retire les identifiants, les champs techniques et les valeurs vides d’un musée', () => {
    const musee = {
      slug: 'louvre',
      nom: 'Le Louvre',
      ville: 'Paris',
      pays: 'France',
      continent: 'europe',
      description: 'Ancien palais des rois de France.',
      ordre: 1,
      capacite: 10,
      nbSalles: 1,
      salles: [
        {
          slug: 'louvre-physique',
          nom: 'Physique',
          theme: 'physique',
          ordre: 1,
          imageUrl: null,
          imageAlt: null,
          nbOeuvres: 3,
          musee: { slug: 'louvre', nom: 'Le Louvre' },
        },
      ],
    };

    expect(pourVisiteur(musee)).toEqual({
      nom: 'Le Louvre',
      ville: 'Paris',
      pays: 'France',
      description: 'Ancien palais des rois de France.',
      nombre_de_salles: 1,
      salles: [
        {
          nom: 'Physique',
          theme: 'physique',
          nombre_d_oeuvres: 3,
          musee: { nom: 'Le Louvre' },
        },
      ],
    });
  });

  it('renomme la pagination et les étapes d’une visite en termes lisibles', () => {
    const page = { items: [{ titre: 'Boson de Higgs', annee: 2012, musee: null }], total: 1, page: 1, parPage: 10 };
    const visite = {
      titre: 'Visite de 5 min',
      dureeMinutes: 5,
      themes: ['espace'],
      etapes: [{ ordre: 1, commentaire: 'Bienvenue !', oeuvre: { slug: 'boson-de-higgs', imageUrl: null } }],
    };

    expect(pourVisiteur(page)).toEqual({
      resultats: [{ titre: 'Boson de Higgs', annee: 2012 }],
      total: 1,
      page: 1,
    });
    expect(pourVisiteur(visite)).toEqual({
      titre: 'Visite de 5 min',
      duree_minutes: 5,
      themes: ['espace'],
      etapes: [{ commentaire: 'Bienvenue !', oeuvre: {} }],
    });
  });

  it('ignore les clés inconnues, même héritées du prototype', () => {
    const objet = { id: 'a1b2', createdAt: '2026-12-04', toString: 'x', nom: 'Salle' };

    expect(pourVisiteur(objet)).toEqual({ nom: 'Salle' });
  });

  it('laisse les valeurs simples telles quelles', () => {
    expect(pourVisiteur('texte')).toBe('texte');
    expect(pourVisiteur(42)).toBe(42);
    expect(pourVisiteur(null)).toBeNull();
  });
});
