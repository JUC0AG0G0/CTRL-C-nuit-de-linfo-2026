import { useId, useState } from 'react';
import De from '../../../components/casino/De';
import PanneauCoach from '../../../components/casino/PanneauCoach';
import SelecteurMise from '../../../components/casino/SelecteurMise';
import BoutonRegles from '../../commun/BoutonRegles';
import { useFocusSurPhase } from '../../commun/useFocusSurPhase';
import { pourcentage } from '../../coach/messages';
import { DES_FACES, DES_GAIN, DES_PRIX_INDICE, MISE_MIN } from '../../economie.config';
import { useCasino } from '../../sauvegarde/CasinoContext';
import type { Annonce, EtatDes, ResultatManche } from './des.regles';
import { type ControleDesMenteurs, type RaisonSansIndice, useDesMenteurs } from './useDesMenteurs';

const VALEURS = Array.from({ length: DES_FACES }, (_, i) => i + 1);

const pluriel = (n: number) => (n > 1 ? 's' : '');

/** Clés des dés tirées des valeurs ([1, 1, 3] → 1-0, 1-1, 3-0) : deux dés de même valeur sont interchangeables. */
function avecCles(des: readonly number[]): { valeur: number; cle: string }[] {
  const vus = new Map<number, number>();
  return des.map((valeur) => {
    const rang = vus.get(valeur) ?? 0;
    vus.set(valeur, rang + 1);
    return { valeur, cle: `${valeur}-${rang}` };
  });
}

/** « au moins 3 dés montrent 5 », ou « au moins 1 dé montre 5 ». */
export function texteAnnonce({ quantite, valeur }: Annonce): string {
  return quantite > 1 ? `au moins ${quantite} dés montrent ${valeur}` : `au moins 1 dé montre ${valeur}`;
}

function texteCompte(compte: number, valeur: number): string {
  if (compte === 0) return `Aucun dé ne montre ${valeur}`;
  return compte > 1 ? `${compte} dés montrent ${valeur}` : `1 dé montre ${valeur}`;
}

function texteResultat({ accusateur, annonce, compte, perdant }: ResultatManche): string {
  const cri = accusateur === 'joueur' ? 'Tu cries « Menteur ! ».' : "L'IA crie « Menteur ! ».";
  const verdict = compte >= annonce.quantite ? 'vraie' : 'fausse';
  const perte = perdant === 'joueur' ? 'Tu perds un dé.' : "L'IA perd un dé.";
  return `${cri} ${texteCompte(compte, annonce.valeur)} : l'annonce était ${verdict}. ${perte}`;
}

function texteFin({ gagnant, mise }: EtatDes, gain: number): string {
  if (gagnant === 'joueur') return `Tu as gagné la partie ! Tu remportes ${gain} tokens.`;
  return `L'IA a gagné la partie : ta mise de ${mise} tokens est perdue.`;
}

function texteTour({ annonce, auteurAnnonce }: EtatDes): string {
  if (annonce === null) return "À toi d'ouvrir : fais la première annonce.";
  return `${auteurAnnonce === 'joueur' ? 'Tu annonces' : "L'IA annonce"} : ${texteAnnonce(annonce)}`;
}

const PRIX_INDICE = `${DES_PRIX_INDICE} token${pluriel(DES_PRIX_INDICE)}`;

const RAISONS_SANS_INDICE: Record<RaisonSansIndice, string> = {
  'sans-annonce': "Il faut une annonce de l'IA pour demander un indice.",
  'deja-paye': 'Indice déjà payé pour cette annonce.',
  solde: `Il te faut ${PRIX_INDICE} pour l'indice.`,
};

type PropsIndice = Pick<ControleDesMenteurs, 'indice' | 'raisonSansIndice' | 'payerIndice'>;

/** Bouton « Indice », la raison s'il est désactivé, et la probabilité achetée (annoncée aux lecteurs d'écran). */
function Indice({ indice, raisonSansIndice, payerIndice }: Readonly<PropsIndice>) {
  const idRaison = useId();
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="jouet-bouton px-5 py-2"
          disabled={raisonSansIndice !== null}
          aria-describedby={raisonSansIndice === null ? undefined : idRaison}
          onClick={payerIndice}
        >
          Indice ({PRIX_INDICE})
        </button>
        {raisonSansIndice !== null && (
          <span id={idRaison} className="text-sm font-semibold">
            {RAISONS_SANS_INDICE[raisonSansIndice]}
          </span>
        )}
      </div>
      <p aria-live="polite" className="m-0 min-h-6 font-semibold">
        {indice !== null && `Probabilité que l'annonce soit vraie, vu tes dés : ${pourcentage(indice)}`}
      </p>
    </div>
  );
}

interface PropsGobelet {
  titre: string;
  des: readonly number[];
  caches: boolean;
  restants: string;
}

function Gobelet({ titre, des, caches, restants }: Readonly<PropsGobelet>) {
  const idTitre = useId();
  return (
    <div role="group" aria-labelledby={idTitre} className="flex flex-col items-center gap-2">
      <h2 id={idTitre} className="m-0 text-lg font-bold">
        {titre}
      </h2>
      <div className="flex flex-wrap justify-center gap-2">
        {avecCles(des).map(({ valeur, cle }) => (
          <De key={cle} valeur={valeur} cache={caches} />
        ))}
      </div>
      <p className="m-0 font-semibold">{restants}</p>
    </div>
  );
}

interface PropsAnnonce {
  proposition: Annonce;
  total: number;
  annonceValide: (annonce: Annonce) => boolean;
  peutAccuser: boolean;
  annoncer: (annonce: Annonce) => void;
  accuser: () => void;
}

/** Choix d'une annonce, partant de `proposition`. Le parent le remonte (`key`) à chaque tour du joueur. */
function ChoixAnnonce({ proposition, total, annonceValide, peutAccuser, annoncer, accuser }: Readonly<PropsAnnonce>) {
  const idQuantite = useId();
  const idValeur = useId();
  const [annonce, setAnnonce] = useState(proposition);
  const modifier = (champ: keyof Annonce, valeur: string) => setAnnonce({ ...annonce, [champ]: Number(valeur) });

  return (
    <>
      <label htmlFor={idQuantite} className="font-bold">
        Quantité
      </label>
      <select
        id={idQuantite}
        value={annonce.quantite}
        onChange={(e) => modifier('quantite', e.target.value)}
        className="rounded-xl border-[3px] border-[var(--encre)] bg-white px-2 py-1 font-bold"
      >
        {Array.from({ length: total }, (_, i) => i + 1).map((q) => (
          <option key={q} value={q}>
            {q}
          </option>
        ))}
      </select>
      <label htmlFor={idValeur} className="font-bold">
        Valeur
      </label>
      <select
        id={idValeur}
        value={annonce.valeur}
        onChange={(e) => modifier('valeur', e.target.value)}
        className="rounded-xl border-[3px] border-[var(--encre)] bg-white px-2 py-1 font-bold"
      >
        {VALEURS.map((v) => (
          <option key={v} value={v}>
            {v}
          </option>
        ))}
      </select>
      <button type="button" className="jouet-bouton px-5 py-2" disabled={!annonceValide(annonce)} onClick={() => annoncer(annonce)}>
        Annoncer
      </button>
      <button type="button" className="jouet-bouton px-5 py-2" disabled={!peutAccuser} onClick={accuser}>
        Menteur !
      </button>
    </>
  );
}

/** Vue 2D des Dés menteurs : affiche l'état de `useDesMenteurs` et appelle ses actions, rien de plus. */
export default function DesMenteurs() {
  const { solde } = useCasino();
  const controle = useDesMenteurs();
  const { etat, gain, premiereSurenchere } = controle;
  const [mise, setMise] = useState(MISE_MIN);

  // Le focus suit chaque étape (annonce adverse, révélation, fin) : on joue toute la partie au clavier
  const phase = etat ? `${etat.statut}-${etat.manches}-${etat.annonce?.quantite}-${etat.annonce?.valeur}` : 'mise';
  const zoneActions = useFocusSurPhase(phase);

  const revele = etat?.dernierResultat ?? null;
  const nbIa = etat?.desIa.length ?? 0;
  const nbJoueur = etat?.desJoueur.length ?? 0;

  return (
    <>
      <section aria-label="Table des Dés menteurs" className="jouet-panneau flex flex-col gap-4 px-5 py-4">
        <div className="flex justify-end">
          <BoutonRegles slug="des-menteurs" />
        </div>
        {etat === null ? (
          <>
            <p className="m-0 text-lg">
              Cinq dés chacun, cachés sous ton gobelet. Annonce, bluffe, ou crie « Menteur ! ». Gagne la partie et
              ta mise est multipliée par {DES_GAIN} !
            </p>
            <SelecteurMise valeur={mise} onChange={setMise} solde={solde} />
          </>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap justify-center gap-8">
              <Gobelet
                titre="Tes dés"
                des={revele?.desJoueur ?? etat.desJoueur}
                caches={false}
                restants={`Il te reste ${nbJoueur} dé${pluriel(nbJoueur)}.`}
              />
              <Gobelet
                titre="Dés de l'IA"
                des={revele?.desIa ?? etat.desIa}
                caches={etat.statut === 'en-cours'}
                restants={`Il reste ${nbIa} dé${pluriel(nbIa)} à l'IA.`}
              />
            </div>
            <p className="m-0">Mise engagée : {etat.mise} tokens</p>
            {etat.statut === 'en-cours' && (
              <>
                <p className="m-0 text-lg font-semibold">{texteTour(etat)}</p>
                <Indice indice={controle.indice} raisonSansIndice={controle.raisonSansIndice} payerIndice={controle.payerIndice} />
              </>
            )}
          </div>
        )}

        <p aria-live="polite" className="m-0 min-h-6 text-lg font-bold">
          {revele && texteResultat(revele)}
          {etat && gain !== null && ` ${texteFin(etat, gain)}`}
        </p>

        <div ref={zoneActions} className="flex flex-wrap items-center gap-3">
          {etat === null && (
            <button type="button" className="jouet-bouton px-5 py-2" disabled={mise > solde} onClick={() => controle.jouer(mise)}>
              Jouer
            </button>
          )}
          {etat?.statut === 'en-cours' && premiereSurenchere !== null && (
            <ChoixAnnonce
              key={phase}
              proposition={premiereSurenchere}
              total={nbJoueur + nbIa}
              annonceValide={controle.annonceValide}
              peutAccuser={etat.annonce !== null}
              annoncer={controle.annoncer}
              accuser={controle.accuser}
            />
          )}
          {etat?.statut === 'revelation' && (
            <button type="button" className="jouet-bouton px-5 py-2" onClick={controle.mancheSuivante}>
              Manche suivante
            </button>
          )}
          {etat?.statut === 'terminee' && (
            <button type="button" className="jouet-bouton px-5 py-2" onClick={controle.nouvellePartie}>
              Nouvelle partie
            </button>
          )}
        </div>
      </section>
      <PanneauCoach message={controle.coach} />
    </>
  );
}
