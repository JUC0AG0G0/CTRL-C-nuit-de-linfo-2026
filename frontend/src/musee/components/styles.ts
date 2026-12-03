/** Classes Tailwind partagées par les composants du musée. */
export const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300';
export const BOUTON = `cursor-pointer rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-sm transition-colors hover:bg-white/20 ${FOCUS}`;

/** Libellé lisible d'une année qui peut manquer. */
export const libelleAnnee = (annee: number | null) => (annee === null ? 'année inconnue' : String(annee));
