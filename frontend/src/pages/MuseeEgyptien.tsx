import { MUSEE_CAIRE } from '../musees/egypte-caire/musee';
import PageInterieur from '../musees/interieur/PageInterieur';

/** Intérieur du Musée égyptien du Caire : la page générique, avec les données du Caire. */
export default function MuseeEgyptien() {
  return <PageInterieur musee={MUSEE_CAIRE} />;
}
