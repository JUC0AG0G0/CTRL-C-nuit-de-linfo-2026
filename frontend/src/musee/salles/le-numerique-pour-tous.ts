import type { ConfigSalle } from '../types';
import { definirOeuvre } from './definir';

const ref = { slug: 'le-numerique-pour-tous', nom: 'Le numérique pour tous' };

/** Salle « Le numérique pour tous » (données reprises de `backend/src/seed/data`). */
export const numeriquePourTous: ConfigSalle = {
  slug: ref.slug,
  salle: {
    ...ref,
    theme: 'numérique',
    description: 'Les outils et les intelligences qui ont mis le numérique entre toutes les mains.',
    ordre: 4,
    imageUrl: null,
    imageAlt: null,
    nbOeuvres: 3,
  },
  oeuvres: [
    definirOeuvre(ref, {
      slug: 'smartphone-tactile',
      titre: 'Le smartphone tactile grand public',
      annee: 2007,
      resume: 'Internet, appareil photo et téléphone réunis dans la poche.',
      description:
        "Présenté en janvier 2007, l'iPhone popularise le smartphone à écran tactile. En quelques années, le téléphone devient le premier accès à Internet pour des milliards de personnes.",
      domaine: 'numérique',
      origine: 'Apple',
    }),
    definirOeuvre(ref, {
      slug: 'raspberry-pi',
      titre: 'Le Raspberry Pi',
      annee: 2012,
      resume: 'Un ordinateur complet à moins de 40 € pour apprendre la programmation.',
      description:
        'Lancé en 2012 par une fondation britannique, le Raspberry Pi met un ordinateur à bas prix entre les mains des élèves, des makers et des chercheurs.',
      domaine: 'numérique',
      origine: 'Fondation Raspberry Pi',
    }),
    definirOeuvre(ref, {
      slug: 'alphago',
      titre: 'AlphaGo bat un champion du monde de go',
      annee: 2016,
      resume: "Une IA remporte un match face à l'un des meilleurs joueurs de go.",
      description:
        "En mars 2016, AlphaGo bat Lee Sedol 4 parties à 1. Le go, réputé trop complexe pour les machines, devient une vitrine de l'apprentissage profond.",
      domaine: 'intelligence artificielle',
      origine: 'DeepMind',
    }),
  ],
  theme: { fond: '#1e1b4b', mur: '#312e81', accent: '#f472b6', texte: '#fdf4ff' },
  colonnesMur: 3,
  mur: [
    { slug: 'smartphone-tactile', colonne: 1, ligne: 1 },
    { slug: 'raspberry-pi', colonne: 2, ligne: 1 },
    { slug: 'alphago', colonne: 3, ligne: 1 },
  ],
  objets3D: [
    { slug: 'raspberry-pi', forme: 'cube', couleur: 0x22c55e, position: [0, -2] },
  ],
};
