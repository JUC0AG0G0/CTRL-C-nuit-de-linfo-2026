import VisiteMusee from '../musees/interieur/VisiteMusee';
import { OEUVRES } from '../musees/egypte-caire/oeuvres';
import { PLAN_CAIRE } from '../musees/egypte-caire/plan';

export default function MuseeEgyptien() {
  return <VisiteMusee nom="Musée égyptien du Caire" idMusee="musee-egyptien" plan={PLAN_CAIRE} oeuvres={OEUVRES} />;
}
