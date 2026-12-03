import { FOCUS } from '../components/styles';

interface Props {
  onCommencer: () => void;
  /** Vrai si la visite a déjà été commencée (le bouton dit « Reprendre »). */
  dejaCommencee?: boolean;
}

const COMMANDES: [string, string][] = [
  ['Flèches ou ZQSD', 'se déplacer'],
  ['Souris', 'regarder autour (glisser si la souris n’est pas capturée)'],
  ['Clic ou Entrée', 'ouvrir la fiche de l’œuvre visée'],
  ['Échap', 'libérer la souris'],
];

/** Panneau d'aide affiché avant la visite et quand la souris est libérée. */
export default function AideCommandes({ onCommencer, dejaCommencee = false }: Readonly<Props>) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-black/60 p-4 text-white">
      <div className="max-w-md rounded-2xl border border-white/15 bg-slate-900/90 p-6 shadow-2xl">
        <h2 className="text-xl font-bold">Commandes de la visite</h2>
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          {COMMANDES.map(([touche, action]) => (
            <div key={touche} className="contents">
              <dt className="font-semibold text-amber-300">{touche}</dt>
              <dd>{action}</dd>
            </div>
          ))}
        </dl>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onCommencer();
          }}
          className={`mt-6 w-full cursor-pointer rounded-lg bg-amber-300 px-3 py-2 font-semibold text-black transition-colors hover:bg-amber-200 ${FOCUS}`}
        >
          {dejaCommencee ? 'Reprendre la visite' : 'Commencer la visite'}
        </button>
      </div>
    </div>
  );
}
