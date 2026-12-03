// Contours simplifiés des cinq continents de la planète (longitude, latitude en degrés).
// Volontairement grossiers : la planète est low-poly, seules les silhouettes comptent.

export type ContinentId = 'afrique' | 'amerique-nord' | 'amerique-sud' | 'asie' | 'europe';

export interface Continent {
  id: ContinentId;
  nom: string;
  /** Couleur de la terre (hexadécimal). */
  couleur: number;
  /** Polygone [longitude, latitude], sans traversée de l'antiméridien. */
  contour: ReadonlyArray<readonly [number, number]>;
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
      [72, 20], [77, 8], [80, 13], [88, 22], [92, 21], [98, 16], [100, 6], [104, 1],
      [106, 10], [109, 18], [121, 30], [122, 40], [129, 35], [130, 43], [141, 46],
      [142, 53], [156, 51], [163, 60], [180, 65], [180, 70], [140, 73], [100, 78],
      [70, 73], [60, 68], [60, 50], [50, 45], [40, 41],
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
  return CONTINENTS.find((c) => dansPolygone(lon, lat, c.contour)) ?? null;
}

/** Point central d'un continent (moyenne de son contour), en [longitude, latitude]. */
export function centreContinent(c: Continent): [number, number] {
  const n = c.contour.length;
  const [sLon, sLat] = c.contour.reduce(([a, b], [lon, lat]) => [a + lon, b + lat], [0, 0]);
  return [sLon / n, sLat / n];
}
