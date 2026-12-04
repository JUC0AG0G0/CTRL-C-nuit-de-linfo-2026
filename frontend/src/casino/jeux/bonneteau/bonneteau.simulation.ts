import type { Hasard } from '../../commun/hasard';
import { MISE_MIN } from '../../economie.config';
import { choisir, decider, placer, type Gobelet } from './bonneteau.regles';

export interface ResultatSimulation {
  parties: number;
  victoiresGarder: number;
  victoiresChanger: number;
}

const NOMBRE_GOBELETS = 3;

/**
 * Joue `parties` parties avec les vraies règles : pour chacune, un premier choix au hasard,
 * puis on décide « garder » et « changer » sur le même état pour comparer les deux stratégies.
 */
export function simuler(parties: number, hasard: Hasard): ResultatSimulation {
  const resultat: ResultatSimulation = { parties, victoiresGarder: 0, victoiresChanger: 0 };
  for (let i = 0; i < parties; i++) {
    const place = placer(MISE_MIN, hasard);
    const etat = choisir(place, hasard.entier(NOMBRE_GOBELETS) as Gobelet, hasard);
    if (decider(etat, 'garder').gagne) resultat.victoiresGarder++;
    if (decider(etat, 'changer').gagne) resultat.victoiresChanger++;
  }
  return resultat;
}
