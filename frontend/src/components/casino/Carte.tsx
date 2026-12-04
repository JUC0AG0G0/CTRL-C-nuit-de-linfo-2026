import { nomCarte, SYMBOLES } from '../../casino/commun/cartes';
import type { Carte as CarteJeu, Valeur } from '../../casino/types';

interface Props {
  carte?: CarteJeu;
  cachee?: boolean;
}

const VALEURS_COURTES: Partial<Record<Valeur, string>> = { valet: 'V', dame: 'D', roi: 'R', as: 'A' };
const FORME = 'inline-flex h-20 w-14 shrink-0 flex-col items-center justify-center rounded-xl border-[3px] border-[var(--encre)] font-bold';

/** Carte à jouer ; face cachée, elle ne révèle rien, ni à l'écran ni aux lecteurs d'écran. */
export default function Carte({ carte, cachee = false }: Readonly<Props>) {
  if (!carte || cachee) {
    return (
      <span role="img" aria-label="carte cachée" className={`${FORME} bg-[var(--encre)]`}>
        <span aria-hidden="true" className="h-14 w-9 rounded-md border-2 border-dashed border-[var(--soleil)]" />
      </span>
    );
  }
  // Rouge 700 sur blanc : contraste d'environ 6,5:1, au-dessus du minimum de 4,5:1
  const couleur = carte.couleur === 'coeur' || carte.couleur === 'carreau' ? 'text-red-700' : 'text-[var(--encre)]';
  return (
    <span role="img" aria-label={nomCarte(carte)} className={`${FORME} bg-white ${couleur}`}>
      <span aria-hidden="true" className="text-xl leading-none">
        {VALEURS_COURTES[carte.valeur] ?? carte.valeur}
      </span>
      <span aria-hidden="true" className="text-2xl leading-none">
        {SYMBOLES[carte.couleur]}
      </span>
    </span>
  );
}
