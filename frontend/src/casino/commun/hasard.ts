/** Source de hasard injectée dans les règles des jeux : jamais de `Math.random` (hotspot Sonar). */
export interface Hasard {
  /** Entier uniforme dans [0, max[. */
  entier(max: number): number;
  /** Réel uniforme dans [0, 1[. */
  reel(): number;
}

const DEUX_PUISSANCE_32 = 2 ** 32;

// Un appel à getRandomValues par nombre coûte environ 2 µs : on tire 1 024 valeurs d'un coup.
const tampon = new Uint32Array(1024);
let position = tampon.length;

function uint32(): number {
  if (position === tampon.length) {
    crypto.getRandomValues(tampon);
    position = 0;
  }
  return tampon[position++];
}

/** Hasard cryptographique du navigateur, sans biais de modulo (tirage avec rejet). */
export const hasardCrypto: Hasard = {
  entier(max) {
    if (!Number.isSafeInteger(max) || max < 1 || max > DEUX_PUISSANCE_32) {
      throw new RangeError(`entier(max) attend un entier entre 1 et 2^32, reçu ${max}`);
    }
    // Les valeurs au-delà du dernier multiple de max favoriseraient les petits résultats : on les rejette.
    const limite = DEUX_PUISSANCE_32 - (DEUX_PUISSANCE_32 % max);
    let valeur = uint32();
    while (valeur >= limite) valeur = uint32();
    return valeur % max;
  },
  reel() {
    return uint32() / DEUX_PUISSANCE_32;
  },
};

/** Mélange de Fisher-Yates ; renvoie une copie sans modifier `elements`. */
export function melanger<T>(elements: readonly T[], hasard: Hasard): T[] {
  const copie = [...elements];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = hasard.entier(i + 1);
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}

/** Pour les tests : `reel()` renvoie les valeurs en boucle, et `entier(max) = Math.floor(reel() * max)`. */
export function hasardSequence(valeurs: readonly number[]): Hasard {
  if (valeurs.length === 0) throw new Error('hasardSequence attend au moins une valeur');
  let indice = 0;
  const reel = () => {
    const valeur = valeurs[indice];
    indice = (indice + 1) % valeurs.length;
    return valeur;
  };
  return { reel, entier: (max) => Math.floor(reel() * max) };
}
