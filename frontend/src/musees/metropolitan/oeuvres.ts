import type { Oeuvre } from '../interieur/types';

/**
 * Les 10 œuvres du Metropolitan Museum : réussites futures imaginées (anticipation).
 * Mêmes slugs, titres et années que le seed du backend (salles `metropolitan-*`), sans les notes de l'équipe.
 */
export const OEUVRES_METROPOLITAN: readonly Oeuvre[] = [
  {
    slug: 'ia-cree-film-idee',
    annee: 2031,
    domaine: 'technologie',
    titre: 'Intelligence artificielle créant un film à partir d’une idée',
    resume: 'Une IA transforme une idée simple en film complet.',
    description:
      'Un système d’intelligence artificielle produit un film complet à partir d’une consigne, comprenant scénario, images, son et montage.',
  },
  {
    slug: 'supraconducteur-temperature-ambiante',
    annee: 2033,
    domaine: 'physique',
    titre: 'Supraconducteur à température et pression ambiantes',
    resume: 'Un matériau conduit l’électricité sans résistance dans des conditions ordinaires.',
    description:
      'Des chercheurs découvrent un matériau supraconducteur qui fonctionne à température ambiante et à pression normale, puis reproduisent le résultat indépendamment.',
  },
  {
    slug: 'greffe-complete-visage-recuperation',
    annee: 2037,
    domaine: 'médecine',
    titre: 'Greffe complète du visage avec récupération fonctionnelle',
    resume: 'Un patient retrouve des fonctions importantes après une greffe complète du visage.',
    description: 'Une greffe complète du visage permet au patient de retrouver durablement des fonctions essentielles.',
  },
  {
    slug: 'traducteur-symptomes',
    annee: 2035,
    domaine: 'médecine',
    titre: 'Traducteur de symptômes',
    resume: 'Un outil aide les patients à décrire leurs symptômes dans une langue comprise par les soignants.',
    description:
      'Un outil traduit les descriptions de symptômes entre langues et les organise pour faciliter le dialogue entre patients et professionnels de santé.',
  },
  {
    slug: 'quadruple-salto-gymnastique',
    annee: 2032,
    domaine: 'sport',
    titre: 'Quadruple salto en compétition officielle de gymnastique',
    resume: 'Une gymnaste ou un gymnaste réussit un quadruple salto en compétition officielle.',
    description: 'Un athlète réalise un quadruple salto dans une épreuve reconnue par la fédération concernée.',
  },
  {
    slug: 'esport-milliard-spectateurs',
    annee: 2034,
    domaine: 'jeux vidéo',
    titre: 'Compétition d’e-sport suivie par plus d’un milliard de personnes',
    resume: 'Une compétition d’e-sport dépasse le milliard de spectateurs selon un mode de comptage défini.',
    description: 'Une compétition atteint plus d’un milliard de spectateurs uniques ou de vues cumulées.',
  },
  {
    slug: 'concert-virtuel-500-millions',
    annee: 2041,
    domaine: 'musique',
    titre: 'Concert virtuel suivi simultanément par 500 millions de personnes',
    resume: 'Un concert virtuel rassemble plus de 500 millions de spectateurs en même temps.',
    description:
      'Un concert en ligne dépasse 500 millions de spectateurs simultanés, selon des données d’audience vérifiées et dédupliquées.',
  },
  {
    slug: 'morceau-dix-milliards-ecoutes',
    annee: 2036,
    domaine: 'musique',
    titre: 'Morceau dépassant les 10 milliards d’écoutes',
    resume: 'Un morceau atteint 10 milliards d’écoutes sur une ou plusieurs plateformes.',
    description:
      'Un titre musical franchit le seuil des 10 milliards d’écoutes. Le total précise les plateformes incluses et la méthode de comptage.',
  },
  {
    slug: 'serie-filmee-dans-espace',
    annee: 2039,
    domaine: 'séries et télévision',
    titre: 'Premier épisode de série entièrement filmé dans l’espace',
    resume: 'Un épisode de fiction est tourné entièrement dans l’espace.',
    description:
      'Une équipe réalise le premier épisode d’une série dont toutes les scènes sont filmées en orbite ou au-delà, plutôt que simulées en studio.',
  },
  {
    slug: 'bibliotheque-numerique-oeuvres-humanite',
    annee: 2037,
    domaine: 'littérature et BD',
    titre: 'Bibliothèque numérique des œuvres littéraires conservées',
    resume: 'Une bibliothèque rend accessibles des œuvres littéraires du monde entier.',
    description:
      'Une bibliothèque numérique rassemble et rend consultables les œuvres littéraires conservées dont la numérisation et la diffusion sont autorisées.',
  },
];
