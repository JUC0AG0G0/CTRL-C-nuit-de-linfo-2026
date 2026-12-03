import { FOCUS } from '../components/styles';

interface Props {
  /** Encart déplié (sinon un petit bouton « Aide »). */
  ouverte: boolean;
  onBasculer: () => void;
  /** Souris capturée (pointer lock) ou non. */
  souris: boolean;
  onCapturerSouris: () => void;
}

const COMMANDES: [string, string][] = [
  ['Flèches / ZQSD', 'se déplacer'],
  ['Glisser la souris', 'regarder autour'],
  ['Clic / Entrée', "ouvrir la fiche de l'œuvre visée"],
  ['F', 'plein écran'],
];

const PETIT_BOUTON = `pointer-events-auto cursor-pointer rounded-lg bg-white/15 px-3 py-1 text-sm text-white hover:bg-white/25 ${FOCUS}`;

/** Petit encart d'aide, masquable, qui ne bloque jamais la visite. */
export default function AideCommandes({ ouverte, onBasculer, souris, onCapturerSouris }: Readonly<Props>) {
  const stop = (action: () => void) => (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    action();
  };

  if (!ouverte) {
    return (
      <button type="button" onClick={stop(onBasculer)} onMouseDown={(e) => e.stopPropagation()} className={`absolute bottom-4 left-4 ${PETIT_BOUTON}`}>
        Aide
      </button>
    );
  }

  return (
    <section
      aria-label="Commandes de la visite"
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="absolute bottom-4 left-4 max-w-xs rounded-xl border border-white/15 bg-slate-900/85 p-4 text-sm text-white shadow-xl"
    >
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        {COMMANDES.map(([touche, action]) => (
          <div key={touche} className="contents">
            <dt className="font-semibold text-amber-300">{touche}</dt>
            <dd>{action}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={stop(onCapturerSouris)} className={PETIT_BOUTON}>
          {souris ? 'Souris capturée (Échap)' : 'Capturer la souris'}
        </button>
        <button type="button" onClick={stop(onBasculer)} className={PETIT_BOUTON}>
          Masquer
        </button>
      </div>
    </section>
  );
}
