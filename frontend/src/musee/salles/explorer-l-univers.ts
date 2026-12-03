import type { ConfigSalle } from '../types';
import { definirOeuvre } from './definir';

const ref = { slug: 'explorer-l-univers', nom: "Explorer l'Univers" };

/**
 * Salle « Explorer l'Univers » : copie ce fichier pour créer une nouvelle salle.
 * Les œuvres reprennent `backend/src/seed/data/oeuvres.json` (repli hors ligne).
 */
export const explorerLUnivers: ConfigSalle = {
  slug: ref.slug,
  salle: {
    ...ref,
    theme: 'espace',
    description:
      'Des particules élémentaires aux trous noirs : les découvertes qui ont agrandi notre vision du cosmos.',
    ordre: 1,
    imageUrl: null,
    imageAlt: null,
    nbOeuvres: 5,
  },
  oeuvres: [
    definirOeuvre(ref, {
      slug: 'boson-de-higgs',
      titre: 'Découverte du boson de Higgs',
      annee: 2012,
      resume: "Le CERN confirme l'existence de la particule qui donne leur masse aux autres.",
      description:
        "Le 4 juillet 2012, les expériences ATLAS et CMS du Grand collisionneur de hadrons annoncent l'observation d'une nouvelle particule compatible avec le boson de Higgs, prédit près de cinquante ans plus tôt.",
      domaine: 'physique',
      origine: 'CERN (expériences ATLAS et CMS)',
    }),
    definirOeuvre(ref, {
      slug: 'ondes-gravitationnelles',
      titre: "Première détection d'ondes gravitationnelles",
      annee: 2015,
      resume:
        "Les détecteurs LIGO captent les vibrations de l'espace-temps causées par la fusion de deux trous noirs.",
      description:
        "Le 14 septembre 2015, les deux détecteurs LIGO enregistrent un signal venu de la fusion de deux trous noirs. La découverte, annoncée en 2016, confirme une prédiction d'Einstein vieille d'un siècle.",
      domaine: 'physique',
      origine: 'Collaborations LIGO et Virgo',
    }),
    definirOeuvre(ref, {
      slug: 'atterrissage-falcon-9',
      titre: "Premier atterrissage d'un étage de fusée orbitale",
      annee: 2015,
      resume:
        "Le premier étage d'une Falcon 9 revient se poser à la verticale après avoir lancé des satellites.",
      description:
        "Le 21 décembre 2015, SpaceX pose le premier étage d'une fusée Falcon 9 après une mise en orbite. Les lanceurs réutilisables font ensuite baisser le coût d'accès à l'espace.",
      domaine: 'spatial',
      origine: 'SpaceX',
    }),
    definirOeuvre(ref, {
      slug: 'premiere-image-trou-noir',
      titre: "Première image d'un trou noir",
      annee: 2019,
      resume:
        "Des radiotélescopes reliés à travers la planète photographient l'ombre du trou noir de la galaxie M87.",
      description:
        "Le 10 avril 2019, la collaboration Event Horizon Telescope publie la première image d'un trou noir, obtenue en combinant des radiotélescopes répartis sur plusieurs continents.",
      domaine: 'astronomie',
      origine: 'Collaboration Event Horizon Telescope',
      rare: true,
    }),
    definirOeuvre(ref, {
      slug: 'telescope-james-webb',
      titre: 'Lancement du télescope spatial James Webb',
      annee: 2021,
      resume: 'Le plus grand télescope spatial jamais lancé observe les premières galaxies de l’Univers.',
      description:
        "Lancé le 25 décembre 2021 par une fusée Ariane 5, le télescope James Webb observe dans l'infrarouge des galaxies formées quelques centaines de millions d'années après le Big Bang.",
      domaine: 'spatial',
      origine: 'NASA, ESA et Agence spatiale canadienne',
    }),
  ],
  theme: { fond: '#0b1026', mur: '#1b2347', accent: '#fbbf24', texte: '#f8fafc' },
  colonnesMur: 3,
  mur: [
    { slug: 'boson-de-higgs', colonne: 1, ligne: 1 },
    { slug: 'ondes-gravitationnelles', colonne: 2, ligne: 1 },
    { slug: 'atterrissage-falcon-9', colonne: 3, ligne: 1 },
    { slug: 'premiere-image-trou-noir', colonne: 1, ligne: 2, largeur: 2 },
    { slug: 'telescope-james-webb', colonne: 3, ligne: 2 },
  ],
  objets3D: [
    { slug: 'premiere-image-trou-noir', forme: 'tore', couleur: 0xf59e0b, position: [-3, -2] },
    { slug: 'boson-de-higgs', forme: 'icosaedre', couleur: 0x38bdf8, position: [0, 2] },
    { slug: 'telescope-james-webb', forme: 'cone', couleur: 0xa78bfa, position: [3, -2] },
  ],
};
