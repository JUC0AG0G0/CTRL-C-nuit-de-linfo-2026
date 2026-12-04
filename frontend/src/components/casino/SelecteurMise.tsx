import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { MISE_MAX, MISE_MIN } from '../../casino/economie.config';

interface Props {
  valeur: number;
  onChange: (mise: number) => void;
  solde: number;
  desactive?: boolean;
}

/**
 * Choix de la mise, dans [MISE_MIN, min(MISE_MAX, solde)].
 * La saisie au clavier reste libre pendant la frappe ; elle est ramenée dans les bornes à la perte du focus.
 */
export default function SelecteurMise({ valeur, onChange, solde, desactive = false }: Readonly<Props>) {
  const id = useId();
  // null : on affiche la mise du parent ; sinon, la saisie en cours
  const [saisie, setSaisie] = useState<string | null>(null);

  if (solde < MISE_MIN) {
    return (
      <p className="m-0 font-semibold">
        Il te faut au moins {MISE_MIN} tokens pour miser.{' '}
        <Link to="/secours" className="underline">
          Regagne des tokens au secours
        </Link>
      </p>
    );
  }

  const max = Math.min(MISE_MAX, solde);
  const borner = (mise: number) => (Number.isFinite(mise) ? Math.min(max, Math.max(MISE_MIN, Math.floor(mise))) : MISE_MIN);

  const valider = () => {
    onChange(borner(Number(saisie)));
    setSaisie(null);
  };

  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="font-bold">
        Mise
      </label>
      <button
        type="button"
        aria-label="Diminuer la mise"
        disabled={desactive || valeur <= MISE_MIN}
        onClick={() => onChange(borner(valeur - MISE_MIN))}
        className="jouet-bouton px-3 py-1"
      >
        −
      </button>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={MISE_MIN}
        max={max}
        step={1}
        value={saisie ?? valeur}
        disabled={desactive}
        onChange={(e) => setSaisie(e.target.value)}
        onBlur={() => saisie !== null && valider()}
        className="w-20 rounded-xl border-[3px] border-[var(--encre)] bg-white px-2 py-1 text-center font-bold"
      />
      <button
        type="button"
        aria-label="Augmenter la mise"
        disabled={desactive || valeur >= max}
        onClick={() => onChange(borner(valeur + MISE_MIN))}
        className="jouet-bouton px-3 py-1"
      >
        +
      </button>
    </div>
  );
}
