import PageInterieur from '../musees/interieur/PageInterieur';
import { MUSEE_METROPOLITAN } from '../musees/metropolitan/musee';

/** Intérieur du Metropolitan Museum : la page générique, avec les données du Met. */
export default function MuseeMetropolitan() {
  return <PageInterieur musee={MUSEE_METROPOLITAN} />;
}
