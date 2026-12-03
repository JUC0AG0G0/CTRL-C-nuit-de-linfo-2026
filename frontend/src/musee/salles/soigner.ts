import type { ConfigSalle } from '../types';
import { definirOeuvre } from './definir';

const ref = { slug: 'soigner', nom: 'Soigner' };

/** Salle « Soigner » (données reprises de `backend/src/seed/data`). */
export const soigner: ConfigSalle = {
  slug: ref.slug,
  salle: {
    ...ref,
    theme: 'santé',
    description: 'Les avancées qui ont changé la façon de comprendre, prévenir et traiter les maladies.',
    ordre: 2,
    imageUrl: null,
    imageAlt: null,
    nbOeuvres: 3,
  },
  oeuvres: [
    definirOeuvre(ref, {
      slug: 'crispr-cas9',
      titre: 'Les ciseaux génétiques CRISPR-Cas9',
      annee: 2012,
      resume: "Un outil simple et précis pour modifier l'ADN.",
      description:
        "En 2012, Emmanuelle Charpentier et Jennifer Doudna montrent que le système CRISPR-Cas9 peut couper l'ADN à un endroit choisi. Elles reçoivent le prix Nobel de chimie en 2020.",
      domaine: 'biologie',
      origine: 'Emmanuelle Charpentier et Jennifer Doudna',
    }),
    definirOeuvre(ref, {
      slug: 'vaccins-arnm',
      titre: 'Les vaccins à ARN messager',
      annee: 2020,
      resume: "Des vaccins contre la Covid-19 mis au point en moins d'un an.",
      description:
        "Fin 2020, les premiers vaccins à ARN messager contre la Covid-19 sont autorisés, moins d'un an après l'identification du virus. Ils reposent sur des décennies de recherche, récompensées par le prix Nobel de médecine 2023.",
      domaine: 'médecine',
      origine: 'Katalin Karikó, Drew Weissman, BioNTech et Moderna',
    }),
    definirOeuvre(ref, {
      slug: 'alphafold',
      titre: 'AlphaFold prédit la forme des protéines',
      annee: 2020,
      resume: "Une IA prédit la structure 3D des protéines avec une précision proche de l'expérience.",
      description:
        'En 2020, AlphaFold 2 atteint une précision inédite au concours CASP14. Ses prédictions, publiées pour des centaines de millions de protéines, accélèrent la recherche en biologie. Prix Nobel de chimie 2024.',
      domaine: 'intelligence artificielle',
      origine: 'DeepMind',
    }),
  ],
  theme: { fond: '#052e2b', mur: '#134e4a', accent: '#5eead4', texte: '#f0fdfa' },
  colonnesMur: 3,
  mur: [
    { slug: 'crispr-cas9', colonne: 1, ligne: 1 },
    { slug: 'vaccins-arnm', colonne: 2, ligne: 1 },
    { slug: 'alphafold', colonne: 3, ligne: 1 },
  ],
  objets3D: [
    { slug: 'crispr-cas9', forme: 'tore', couleur: 0x5eead4, position: [0, 2] },
  ],
};
