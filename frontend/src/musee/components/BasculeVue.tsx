import type { Vue } from '../types';
import { BOUTON } from './styles';

interface Props {
  vue: Vue;
  onChanger: (vue: Vue) => void;
  /** Masque le bouton 3D quand la salle n'a pas d'œuvre 3D. */
  avec3D?: boolean;
}

const VUES: { vue: Vue; libelle: string }[] = [
  { vue: 'mur', libelle: 'Mur des œuvres' },
  { vue: '3d', libelle: 'Œuvres en 3D' },
];

/** Choix de la vue : mur 2D ou piédestaux 3D. */
export default function BasculeVue({ vue, onChanger, avec3D = true }: Readonly<Props>) {
  const vues = avec3D ? VUES : VUES.filter((v) => v.vue !== '3d');
  return (
    <fieldset className="flex gap-2">
      <legend className="sr-only">Vue de la salle</legend>
      {vues.map((v) => (
        <button
          key={v.vue}
          type="button"
          aria-pressed={vue === v.vue}
          onClick={() => onChanger(v.vue)}
          className={`${BOUTON} aria-pressed:bg-white aria-pressed:text-black`}
        >
          {v.libelle}
        </button>
      ))}
    </fieldset>
  );
}
