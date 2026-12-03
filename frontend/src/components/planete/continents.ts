// Contours simplifiés des continents de la planète (longitude, latitude en degrés).
// Volontairement grossiers : la planète est low-poly, seules les silhouettes comptent.

export type ContinentId = 'afrique' | 'amerique-nord' | 'amerique-sud' | 'asie' | 'europe' | 'oceanie' | 'antarctique';

type Contour = ReadonlyArray<readonly [number, number]>;

export interface Continent {
  id: ContinentId;
  nom: string;
  /** Couleur de la terre (hexadécimal). */
  couleur: number;
  /** Polygone [longitude, latitude], sans traversée de l'antiméridien. */
  contour: Contour;
  iles?: readonly Contour[];
  centre?: readonly [number, number];
}

// L'ordre compte : en cas de chevauchement à une frontière, le premier continent l'emporte.
export const CONTINENTS: readonly Continent[] = [
  {
    id: 'europe',
    nom: 'Europe',
    couleur: 0x6fbf73,
    contour: [
      [-10, 36], [-9, 43], [-2, 44], [-5, 48], [0, 50], [5, 54], [8, 57], [5, 62],
      [15, 69], [28, 71], [40, 68], [60, 68], [60, 50], [50, 45], [40, 41], [30, 41],
      [26, 38], [22, 37], [18, 40], [12, 44], [8, 44], [3, 42], [-2, 36],
    ],
  },
  {
    id: 'afrique',
    nom: 'Afrique',
    couleur: 0xe0a458,
    contour: [
      [-17, 21], [-10, 30], [-5, 36], [10, 37], [20, 32], [32, 31], [35, 28], [43, 12],
      [51, 12], [40, -3], [40, -15], [35, -25], [27, -34], [18, -35], [12, -17],
      [13, -5], [9, 4], [-8, 4], [-17, 14],
    ],
  },
  {
    id: 'asie',
    nom: 'Asie',
    couleur: 0xd9cf6a,
    contour: [
      [26, 40], [36, 36], [35, 30], [43, 12], [52, 15], [57, 22], [60, 25], [67, 24],
      [69, 22], [72, 17], [74, 11], [77, 7], [80, 9], [81, 14], [85, 19], [89, 22],
      [93, 18], [97, 16], [99, 10], [101, 5], [104, 1], [105, 5], [103, 10],
      [108, 9], [110, 16], [108, 21], [115, 22], [122, 30], [120, 35], [124, 39],
      [126, 35], [129, 34], [130, 39], [131, 43], [137, 47], [141, 51], [146, 55],
      [155, 53], [163, 60], [180, 65], [180, 70], [140, 73], [100, 78],
      [70, 73], [60, 68], [60, 50], [50, 45], [40, 41],
    ],
    // Silhouettes un peu élargies pour garder plusieurs faces de terre par île.
    iles: [
      // Japon : les grandes îles du sud, Honshū et Hokkaidō.
      [[129, 30], [132, 30], [134, 32], [137, 33], [141, 34], [144, 40],
        [146, 43], [143, 46], [140, 45], [139, 40], [136, 37], [131, 35]],
      [[79, 5], [82, 5], [83, 8], [81, 10], [79, 8]], // Sri Lanka
      [[119, 21], [123, 21], [123, 26], [120, 26]], // Taïwan
      [[118, 18], [121, 21], [124, 17], [126, 12], [126, 6], [122, 5],
        [120, 10], [120, 14]], // Philippines
      [[95, 6], [99, 5], [105, 0], [106, -5], [101, -5], [96, 0]], // Sumatra
      [[105, -6], [114, -6], [115, -9], [108, -9]], // Java
      [[108, 1], [112, 6], [118, 7], [120, 1], [117, -5], [111, -4]], // Bornéo
      [[119, 1], [124, 1], [124, -2], [122, -6], [119, -5]], // Sulawesi
    ],
  },
  {
    id: 'amerique-nord',
    nom: 'Amérique du Nord',
    couleur: 0x9b7fd1,
    contour: [
      [-168, 66], [-162, 70], [-140, 70], [-125, 70], [-95, 72], [-80, 73], [-62, 66],
      [-64, 60], [-56, 52], [-66, 44], [-70, 41], [-76, 35], [-81, 31], [-80, 25],
      [-82, 30], [-90, 29], [-97, 26], [-97, 21], [-87, 21], [-88, 16], [-83, 10],
      [-77, 8], [-80, 7], [-86, 12], [-92, 15], [-105, 20], [-110, 24], [-117, 32],
      [-124, 40], [-124, 48], [-135, 58], [-150, 60], [-165, 60],
    ],
  },
  {
    id: 'amerique-sud',
    nom: 'Amérique du Sud',
    couleur: 0xe5707e,
    contour: [
      [-77, 8], [-72, 12], [-62, 11], [-52, 5], [-50, 0], [-35, -5], [-39, -13],
      [-41, -22], [-48, -26], [-58, -34], [-62, -39], [-65, -45], [-68, -52],
      [-72, -54], [-75, -50], [-73, -40], [-71, -30], [-70, -18], [-76, -14],
      [-81, -5], [-80, 0], [-78, 2],
    ],
  },
  {
    id: 'oceanie',
    nom: 'Océanie',
    couleur: 0xdd854e,
    contour: [
      [113, -22], [114, -33], [122, -35], [132, -32], [137, -36], [149, -39],
      [153, -29], [150, -22], [145, -15], [143, -11], [141, -17], [136, -16],
      [137, -12], [130, -11], [124, -15], [121, -19],
    ],
    iles: [
      [[144, -40], [149, -40], [148, -44], [144, -44]],
      [[130, -2], [137, -2], [145, -5], [152, -10], [142, -9], [136, -6]],
      [[171, -34], [176, -35], [179, -38], [176, -42], [173, -40]],
      [[166, -45], [168, -42], [174, -40], [173, -44], [168, -47]],
    ],
  },
  {
    id: 'antarctique',
    nom: 'Antarctique',
    couleur: 0xe6f3ff,
    centre: [0, -80],
    // Les extrémités ont la même latitude pour raccorder la côte à l’antiméridien.
    contour: [
      [-180, -78], [-150, -77], [-130, -74], [-105, -72], [-90, -73], [-77, -69],
      [-65, -63], [-59, -64], [-62, -72], [-45, -77], [-27, -75], [-10, -70],
      [15, -69], [42, -67], [64, -68], [85, -66], [108, -66], [128, -67],
      [146, -68], [164, -71], [170, -78], [180, -78], [180, -91], [-180, -91],
    ],
  },
];

function dansPolygone(lon: number, lat: number, contour: Continent['contour']): boolean {
  let dedans = false;
  for (let i = 0, j = contour.length - 1; i < contour.length; j = i++) {
    const [xi, yi] = contour[i];
    const [xj, yj] = contour[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
      dedans = !dedans;
    }
  }
  return dedans;
}

/** Continent situé à ces coordonnées, ou null pour l'océan. */
export function continentEn(lon: number, lat: number): Continent | null {
  const longitude = lon === 180 ? -180 : lon;
  return CONTINENTS.find((c) => dansPolygone(longitude, lat, c.contour)
    || c.iles?.some((ile) => dansPolygone(longitude, lat, ile))) ?? null;
}

/** Point central d'un continent (moyenne de son contour), en [longitude, latitude]. */
export function centreContinent(c: Continent): [number, number] {
  if (c.centre) return [...c.centre];
  const n = c.contour.length;
  const [sLon, sLat] = c.contour.reduce(([a, b], [lon, lat]) => [a + lon, b + lat], [0, 0]);
  return [sLon / n, sLat / n];
}
