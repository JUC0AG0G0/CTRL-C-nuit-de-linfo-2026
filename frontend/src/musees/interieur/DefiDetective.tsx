import { useState } from 'react';
import {
  lireDecision,
  enregistrerDecision,
  verifierPreuve,
  type ChoixVisiteur,
  type DecisionDetective,
  type EnqueteDetective,
} from './data-detective';

interface Props {
  enquete: EnqueteDetective;
  nomMusee: string;
}

export default function DefiDetective({ enquete, nomMusee }: Readonly<Props>) {
  const [reference, setReference] = useState('');
  const [motif, setMotif] = useState('');
  const [message, setMessage] = useState('');
  const [preuveValidee, setPreuveValidee] = useState(false);
  const [decision, setDecision] = useState<DecisionDetective | null>(() => lireDecision(window.localStorage, enquete));
  const catalogue = enquete.catalogue;
  const dialogueId = `enquete-${enquete.museeId}`;
  const nombreAffiche = decision?.choix === 'acceptee' ? enquete.nombrePropose : enquete.nombreInitial;

  const accuser = () => {
    if (!verifierPreuve(reference, enquete)) {
      setPreuveValidee(false);
      setMessage('Cette référence ne correspond pas à la fiche manquante. Le compteur reste inchangé.');
      return;
    }
    setPreuveValidee(true);
    setMessage(`Preuve concordante : la référence est bien au catalogue. Une correction de ${enquete.nombreInitial} → ${enquete.nombrePropose} œuvres est proposée.`);
  };

  const choisir = (choix: ChoixVisiteur) => {
    if (choix === 'verification-demandee' && !motif.trim()) {
      setMessage('Indique le motif de ta demande de vérification.');
      return;
    }
    setDecision(enregistrerDecision(window.localStorage, enquete, choix, motif));
  };

  const effacerDecision = () => {
    window.localStorage.removeItem(enquete.cleStockage);
    setDecision(null);
    setPreuveValidee(false);
    setReference('');
    setMotif('');
    setMessage('');
  };

  return (
    <>
      <section aria-label={`Défi Data Detective · ${nomMusee}`} className="jouet-panneau absolute top-3 right-3 z-10 w-[min(19rem,calc(100%-8rem))] p-3 md:right-4">
        <p className="m-0 text-xs font-bold uppercase tracking-wide">Défi Data Detective</p>
        <p className="m-0 text-lg leading-tight font-bold md:text-3xl" aria-label={`${nombreAffiche} œuvres recensées`}>
          {nombreAffiche} œuvres recensées
        </p>
        <p className="m-0 hidden text-xs md:block">Le compteur suit les références inscrites sur les fiches.</p>
        <button type="button" className="jouet-bouton mt-2 px-3 py-1 text-sm" onClick={() => document.querySelector<HTMLDialogElement>(`#${dialogueId}`)?.showModal()}>
          Ouvrir le catalogue
        </button>
      </section>

      <dialog id={dialogueId} aria-labelledby={`${dialogueId}-titre`} className="modale-regles jouet-panneau m-auto max-h-[88dvh] w-[min(34rem,calc(100%-1.5rem))] overflow-y-auto p-0 backdrop:bg-[#0d102b]/70">
        <div className="grid gap-3 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="m-0 text-sm font-bold uppercase tracking-wide">Défi Data Detective · {nomMusee}</p>
              <h2 id={`${dialogueId}-titre`} className="m-0 text-2xl">Le numéro disparu</h2>
            </div>
            <button type="button" className="jouet-bouton h-10 w-10 shrink-0" aria-label="Fermer l’enquête" onClick={() => document.querySelector<HTMLDialogElement>(`#${dialogueId}`)?.close()}>✕</button>
          </div>

          <p className="m-0">La fiche de « {enquete.cibleTitre} » affiche <strong>Inventaire : ?</strong>. Le catalogue contient le numéro manquant. Compare les références et accuse si tu as la preuve.</p>
          <section aria-label="Catalogue de référence" className="rounded-2xl border-2 border-[var(--encre)] bg-white p-3">
            <h3 className="m-0 mb-2 text-base">Catalogue de référence · {catalogue.length} entrées</h3>
            <ul className="m-0 grid max-h-36 list-none gap-1 overflow-y-auto p-0 text-sm">
              {catalogue.map((entree) => <li key={entree.slug} className="flex justify-between gap-2"><span>{entree.titre}</span><code>{entree.reference}</code></li>)}
            </ul>
          </section>

          {decision ? (
            <section aria-label="Décision enregistrée" className="rounded-2xl border-2 border-[var(--encre)] p-3">
              <h3 className="m-0">Décision conservée</h3>
              <p className="m-0">État initial : {decision.etatInitial} → correction proposée : {decision.correctionProposee} œuvres.</p>
              <p className="m-0">Choix : {decision.choix === 'acceptee' ? 'correction acceptée' : 'vérification demandée'} · {new Date(decision.date).toLocaleString('fr-FR')}</p>
              {decision.motif && <p className="m-0">Motif : {decision.motif}</p>}
              <button type="button" className="jouet-bouton mt-2 px-3 py-1 text-sm" onClick={effacerDecision}>Recommencer l’enquête</button>
            </section>
          ) : (
            <>
              <label className="grid gap-1 text-sm font-semibold" htmlFor="reference-enquete">Référence à vérifier
                <select id="reference-enquete" value={reference} onChange={(event) => setReference(event.currentTarget.value)} className="rounded-xl border-2 border-[var(--encre)] bg-white p-2">
                  <option value="">Choisis un numéro…</option>
                  {catalogue.map(({ slug, reference: numero }) => <option key={slug} value={numero}>{numero}</option>)}
                </select>
              </label>
              <button type="button" className="jouet-bouton justify-self-start bg-[var(--soleil)] px-4 py-2" onClick={accuser} disabled={!reference}>Accuser !</button>
              {preuveValidee && <>
                <label className="grid gap-1 text-sm font-semibold" htmlFor="motif-enquete">Motif (obligatoire pour demander une vérification)
                  <textarea id="motif-enquete" rows={2} maxLength={500} value={motif} onChange={(event) => setMotif(event.currentTarget.value)} className="rounded-xl border-2 border-[var(--encre)] bg-white p-2" />
                </label>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="jouet-bouton bg-[var(--soleil)] px-3 py-2 text-sm" onClick={() => choisir('acceptee')}>Accepter la correction</button>
                  <button type="button" className="jouet-bouton px-3 py-2 text-sm" onClick={() => choisir('verification-demandee')}>Laisser à vérifier</button>
                </div>
              </>}
            </>
          )}
          <p role="status" aria-live="polite" className="m-0 min-h-5 text-sm font-semibold">{message}</p>
          <p className="m-0 text-xs">Essai de démonstration : le numéro d’inventaire est fictif et ne constitue pas une source historique. La décision et le motif restent dans ce navigateur.</p>
        </div>
      </dialog>
    </>
  );
}
