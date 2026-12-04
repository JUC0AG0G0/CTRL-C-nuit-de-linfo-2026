import VisiteMusee from '../musees/interieur/VisiteMusee';
import { OEUVRES_LOUVRE } from '../musees/louvre/oeuvres';
import { PLAN_LOUVRE } from '../musees/louvre/plan';

export { ATTENTE_MAX_CHARGEMENT, DUREE_ANNONCE } from '../musees/interieur/VisiteMusee';

export default function MuseeLouvre() {
  return <VisiteMusee nom="Le Louvre" idMusee="louvre" plan={PLAN_LOUVRE} oeuvres={OEUVRES_LOUVRE} />;
}
