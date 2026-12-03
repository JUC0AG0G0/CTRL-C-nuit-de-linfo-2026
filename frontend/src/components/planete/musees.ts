import type { ContinentId } from './continents';

export interface DateMusee {
  annee: string;
  texte: string;
}

export interface Musee {
  id: string;
  nom: string;
  ville: string;
  pays: string;
  continent: ContinentId;
  /** Position sur la planète (degrés). */
  lon: number;
  lat: number;
  /** Couleur du toit de la maquette et de la fiche (hexadécimal). */
  couleur: number;
  description: string;
  dates: readonly DateMusee[];
}

/** Un musée célèbre par continent. */
export const MUSEES: readonly Musee[] = [
  {
    id: 'louvre',
    nom: 'Musée du Louvre',
    ville: 'Paris',
    pays: 'France',
    continent: 'europe',
    lon: 2.34,
    lat: 48.86,
    couleur: 0x4f8ef7,
    description:
      "Ancien palais des rois de France devenu le musée d'art le plus visité au monde. On y admire la Joconde, la Vénus de Milo et des milliers d'œuvres, de l'Antiquité au XIXe siècle.",
    dates: [
      { annee: '1793', texte: 'Le palais ouvre ses portes au public et devient un musée.' },
      { annee: '1989', texte: "Inauguration de la pyramide de verre de l'architecte Ieoh Ming Pei." },
      { annee: '2012', texte: 'Ouverture du département des Arts de l’Islam.' },
    ],
  },
  {
    id: 'musee-egyptien',
    nom: 'Musée égyptien du Caire',
    ville: 'Le Caire',
    pays: 'Égypte',
    continent: 'afrique',
    lon: 31.23,
    lat: 30.05,
    couleur: 0xf2c14e,
    description:
      "L'un des plus anciens musées archéologiques du monde arabe. Statues géantes, sarcophages, momies et bijoux y racontent trois mille ans d'histoire des pharaons.",
    dates: [
      { annee: '1858', texte: 'Auguste Mariette fonde un premier musée des antiquités, à Boulaq.' },
      { annee: '1902', texte: 'Ouverture du bâtiment actuel, place Tahrir.' },
      {
        annee: '1922',
        texte: 'Découverte de la tombe de Toutânkhamon, dont les trésors ont longtemps fait la renommée du musée.',
      },
    ],
  },
  {
    id: 'musee-du-palais',
    nom: 'Musée du Palais (Cité interdite)',
    ville: 'Pékin',
    pays: 'Chine',
    continent: 'asie',
    lon: 116.39,
    lat: 39.92,
    couleur: 0xe8504a,
    description:
      "Installé dans l'ancien palais des empereurs de Chine et son millier de bâtiments, il conserve plus d'un million et demi d'objets : peintures, céramiques, bronzes et trésors impériaux.",
    dates: [
      { annee: '1420', texte: 'Achèvement de la Cité interdite, palais des empereurs Ming puis Qing.' },
      { annee: '1925', texte: 'Le palais devient le Musée du Palais, ouvert au public.' },
      { annee: '1987', texte: 'Inscription au patrimoine mondial de l’UNESCO.' },
    ],
  },
  {
    id: 'metropolitan',
    nom: 'Metropolitan Museum of Art',
    ville: 'New York',
    pays: 'États-Unis',
    continent: 'amerique-nord',
    lon: -73.96,
    lat: 40.78,
    couleur: 0x9b6cf0,
    description:
      "Le plus grand musée d'art des États-Unis : cinq mille ans de création, des momies égyptiennes aux toiles de Van Gogh, réunis au bord de Central Park.",
    dates: [
      { annee: '1870', texte: 'Fondation du musée par des citoyens et des artistes new-yorkais.' },
      { annee: '1880', texte: 'Installation dans Central Park, sur la Cinquième Avenue.' },
      { annee: '1978', texte: "Ouverture de l'aile qui abrite le temple égyptien de Dendour." },
    ],
  },
  {
    id: 'masp',
    nom: 'MASP, musée d’art de São Paulo',
    ville: 'São Paulo',
    pays: 'Brésil',
    continent: 'amerique-sud',
    lon: -46.66,
    lat: -23.56,
    couleur: 0xef6f8e,
    description:
      'Célèbre pour son grand bâtiment rouge suspendu au-dessus d’une place publique, et pour ses tableaux présentés sur des chevalets de verre, comme s’ils flottaient dans la salle.',
    dates: [
      { annee: '1947', texte: 'Fondation du musée par Assis Chateaubriand et Pietro Maria Bardi.' },
      { annee: '1968', texte: 'Inauguration du bâtiment de Lina Bo Bardi, sur l’avenue Paulista.' },
      { annee: '2015', texte: 'Retour des célèbres chevalets de verre imaginés par Lina Bo Bardi.' },
    ],
  },
];

/** Musée d'après son identifiant. */
export function museeParId(id: string): Musee | undefined {
  return MUSEES.find((m) => m.id === id);
}

/** Musée d'un continent. */
export function museeDuContinent(continent: ContinentId): Musee | undefined {
  return MUSEES.find((m) => m.continent === continent);
}
