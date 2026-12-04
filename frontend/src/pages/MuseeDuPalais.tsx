import PageInterieur from '../musees/interieur/PageInterieur';
import { MUSEE_PALAIS } from '../musees/musee-du-palais/musee';

/** Intérieur du Musée du Palais (Cité interdite) : la page générique, avec les données du Palais. */
export default function MuseeDuPalais() {
  return <PageInterieur musee={MUSEE_PALAIS} />;
}
