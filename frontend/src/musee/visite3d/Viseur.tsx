interface Props {
  /** Titre de l'œuvre visée, ou null. */
  cible: string | null;
  /** Nom de la salle où se trouve le visiteur. */
  salle?: string | null;
}

/** Réticule au centre de l'écran, nom de l'œuvre visée et de la salle courante. */
export default function Viseur({ cible, salle }: Readonly<Props>) {
  return (
    <div className="pointer-events-none absolute inset-0 text-white">
      {salle && (
        <p className="absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-sm">
          Salle : <span className="font-semibold">{salle}</span>
        </p>
      )}
      <span
        aria-hidden="true"
        data-testid="reticule"
        className={`absolute top-1/2 left-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${cible ? 'border-amber-300 bg-amber-300/40' : 'border-white/80'}`}
      />
      <p aria-live="polite" className="absolute bottom-6 left-1/2 -translate-x-1/2 text-center">
        {cible && (
          <span className="rounded-lg bg-black/70 px-3 py-1.5">
            <span className="font-semibold">{cible}</span> · clic ou Entrée pour la fiche
          </span>
        )}
      </p>
    </div>
  );
}
