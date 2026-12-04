import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SEUIL_SECOURS } from '../../casino/economie.config';
import { useCasino } from '../../casino/sauvegarde/CasinoContext';

/** Solde du joueur, lien vers la boutique, lien vers le secours quand il est bas, et remise à zéro en deux temps (contre un clic malheureux). */
export default function BarreCasino() {
  const { solde, recommencer } = useCasino();
  const [confirmation, setConfirmation] = useState(false);

  const confirmer = () => {
    recommencer();
    setConfirmation(false);
  };

  return (
    <div className="jouet-panneau flex flex-wrap items-center justify-end gap-2 px-3 py-2 text-sm">
      <span aria-hidden="true">🪙</span>
      <span className="font-bold">{`${solde} tokens`}</span>
      <Link to="/boutique" className="jouet-bouton px-3 py-1 no-underline">
        Boutique
      </Link>
      {solde < SEUIL_SECOURS && (
        <Link to="/secours" className="jouet-bouton px-3 py-1 no-underline">
          Regagner des tokens
        </Link>
      )}
      {confirmation ? (
        <>
          <span className="w-full text-right font-semibold">Tokens et jeux débloqués seront effacés.</span>
          <button type="button" onClick={confirmer} className="jouet-bouton px-3 py-1">
            Tout effacer
          </button>
          <button type="button" onClick={() => setConfirmation(false)} className="jouet-bouton px-3 py-1">
            Annuler
          </button>
        </>
      ) : (
        <button type="button" onClick={() => setConfirmation(true)} className="jouet-bouton px-3 py-1">
          Remettre à zéro
        </button>
      )}
    </div>
  );
}
