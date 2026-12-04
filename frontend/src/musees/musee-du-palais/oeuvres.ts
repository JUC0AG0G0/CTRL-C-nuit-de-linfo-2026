import type { Oeuvre } from '../interieur/types';

/** Les dix œuvres du Musée du Palais (feuille « Le Musée du Palais » du tableur, sans les notes de l'équipe). */
export const OEUVRES_PALAIS: readonly Oeuvre[] = [
  {
    slug: 'fenetre-solaire',
    annee: 2028,
    domaine: 'technologie',
    titre: 'La fenêtre solaire',
    resume: 'Des fenêtres produisent de l’électricité tout en laissant entrer la lumière.',
    description:
      'Une technologie transforme les fenêtres d’un bâtiment en surfaces de production d’énergie solaire, sans empêcher leur usage normal.',
  },
  {
    slug: 'fabrique-locale-eau-potable',
    annee: 2027,
    domaine: 'technologie',
    titre: 'Fabrique locale d’eau potable',
    resume: 'Une installation locale transforme une ressource disponible en eau potable.',
    description: 'Un système compact et reproductible produit de l’eau potable près des lieux où elle est nécessaire.',
  },
  {
    slug: 'assistant-robotique-domestique',
    annee: 2030,
    domaine: 'technologie',
    titre: 'Assistant robotique pour les tâches domestiques',
    resume: 'Un robot personnel réalise une grande partie des tâches du quotidien.',
    description:
      'Un assistant robotique accomplit de façon fiable plusieurs tâches domestiques courantes dans des logements différents, sous la supervision de ses occupants.',
  },
  {
    slug: 'renouvelables-80-electricite-mondiale',
    annee: 2044,
    domaine: 'physique',
    titre: 'Les énergies renouvelables dépassent 80 % de l’électricité mondiale',
    resume: 'Plus de 80 % de l’électricité mondiale est produite par des sources renouvelables.',
    description:
      'La part des énergies renouvelables dépasse 80 % de la production mondiale d’électricité sur une année complète, selon des données internationales vérifiées.',
  },
  {
    slug: 'greffe-organe-imprime-3d',
    annee: 2038,
    domaine: 'médecine',
    titre: 'Première greffe réussie d’un organe imprimé en 3D',
    resume: 'Un organe produit par impression 3D est transplanté avec succès chez un patient.',
    description:
      'Une équipe médicale réalise la première greffe réussie d’un organe fonctionnel imprimé en 3D et publie le suivi clinique du patient.',
  },
  {
    slug: 'monde-virtuel-millions-joueurs',
    annee: 2032,
    domaine: 'jeux vidéo',
    titre: 'Monde virtuel accueillant des millions de joueurs',
    resume: 'Un monde virtuel persistant réunit des millions de joueurs simultanément.',
    description: 'Un univers en ligne reste actif en permanence et accueille des millions de joueurs connectés en même temps.',
  },
  {
    slug: 'jeu-univers-evolutif-autonome',
    annee: 2029,
    domaine: 'jeux vidéo',
    titre: 'Jeu vidéo dont l’univers évolue indépendamment des joueurs',
    resume: 'L’univers du jeu change même lorsque les joueurs n’interviennent pas.',
    description:
      'Un jeu simule un monde persistant où les personnages, les lieux et les événements évoluent selon leurs propres règles, y compris sans intervention directe des joueurs.',
  },
  {
    slug: 'musique-vibrations-emotions',
    annee: 2035,
    domaine: 'musique',
    titre: 'Technologie pour ressentir physiquement la musique',
    resume: 'Un dispositif permet de percevoir la musique par des vibrations corporelles.',
    description:
      'Une technologie convertit les sons et certaines caractéristiques musicales en vibrations perceptibles, offrant une nouvelle façon d’apprécier la musique.',
  },
  {
    slug: 'bd-enrichie-par-les-lecteurs',
    annee: 2037,
    domaine: 'littérature et BD',
    titre: 'Bande dessinée enrichie en permanence par ses lecteurs',
    resume: 'Les lecteurs contribuent à faire évoluer l’univers d’une bande dessinée.',
    description:
      'Une bande dessinée numérique intègre régulièrement des contributions de ses lecteurs, selon des règles de création et de modération définies.',
  },
  {
    slug: 'gratte-ciel-autonome-energie-alimentation',
    annee: 2045,
    domaine: 'technologie',
    titre: 'Premier gratte-ciel autonome en énergie et en alimentation',
    resume: 'Un gratte-ciel produit sur place l’énergie et une partie de la nourriture nécessaires à ses occupants.',
    description:
      'Un immeuble de grande hauteur couvre ses besoins énergétiques et alimentaires grâce à des systèmes intégrés sur site.',
  },
];
