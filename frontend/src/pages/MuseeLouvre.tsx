import PageInterieur from '../musees/interieur/PageInterieur';
import { MUSEE_LOUVRE } from '../musees/louvre/musee';

/** Intérieur du Louvre : la page générique, avec les données du Louvre. */
export default function MuseeLouvre() {
  return <PageInterieur musee={MUSEE_LOUVRE} />;
}
