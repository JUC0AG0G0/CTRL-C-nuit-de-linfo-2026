import { createContext, type ReactNode, useContext, useMemo, useRef, useState } from 'react';
import { HISTORIQUE_MAX, PRIX_ENTREE_MUSEE } from '../economie.config';
import { museeParSlug } from '../musees';
import type { CodeCarte, Jeu, ResumeManche, Sauvegarde, SlugMusee } from '../types';
import { ecrireSauvegarde, lireSauvegarde, sauvegardeNeuve } from './stockage';

export interface ValeurCasino {
  solde: number;
  museesDebloques: SlugMusee[];
  collection: CodeCarte[];
  historique: Partial<Record<Jeu, ResumeManche[]>>;
  debiter(montant: number): boolean;
  crediter(montant: number, jeu?: Jeu, manche?: Omit<ResumeManche, 'termineeLe'>): void;
  debloquerMusee(slug: SlugMusee): boolean;
  /** Ajoute les cartes et renvoie les doublons (déjà possédées, ou répétées dans la liste). */
  ajouterCartes(codes: CodeCarte[]): CodeCarte[];
  recommencer(): void;
}

type Actions = Omit<ValeurCasino, keyof Sauvegarde>;

const ContexteCasino = createContext<ValeurCasino | null>(null);

/**
 * Seule API qui modifie la sauvegarde du casino.
 * La sauvegarde courante vit dans un ref : chaque action lit `ref.current`, calcule la suivante,
 * puis la range dans le ref, dans localStorage et dans l'état React. Ainsi deux `debiter` appelés
 * dans le même gestionnaire voient le solde à jour et renvoient leur résultat tout de suite.
 * Pas d'updater `setState(prev => …)` : StrictMode les rejoue, ce qui doublerait les débits.
 */
export function CasinoProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [sauvegarde, setSauvegarde] = useState(lireSauvegarde);
  const courante = useRef(sauvegarde);

  const actions = useMemo<Actions>(() => {
    function appliquer(suivante: Sauvegarde) {
      courante.current = suivante;
      ecrireSauvegarde(suivante);
      setSauvegarde(suivante);
    }

    return {
      debiter(montant) {
        const actuelle = courante.current;
        if (montant < 0 || montant > actuelle.solde) return false;
        appliquer({ ...actuelle, solde: actuelle.solde - montant });
        return true;
      },

      crediter(montant, jeu, manche) {
        const actuelle = courante.current;
        let historique = actuelle.historique;
        if (jeu && manche) {
          const manches = [...(historique[jeu] ?? []), { ...manche, termineeLe: new Date().toISOString() }];
          historique = { ...historique, [jeu]: manches.slice(-HISTORIQUE_MAX) };
        }
        appliquer({ ...actuelle, solde: actuelle.solde + montant, historique });
      },

      debloquerMusee(slug) {
        const actuelle = courante.current;
        const prix = PRIX_ENTREE_MUSEE[slug];
        const refuse =
          !museeParSlug(slug)?.disponible || actuelle.museesDebloques.includes(slug) || prix > actuelle.solde;
        if (refuse) return false;
        appliquer({
          ...actuelle,
          solde: actuelle.solde - prix,
          museesDebloques: [...actuelle.museesDebloques, slug],
        });
        return true;
      },

      ajouterCartes(codes) {
        const actuelle = courante.current;
        const possedees = new Set(actuelle.collection);
        const nouvelles: CodeCarte[] = [];
        const doublons: CodeCarte[] = [];
        for (const code of codes) {
          if (possedees.has(code)) {
            doublons.push(code);
          } else {
            possedees.add(code);
            nouvelles.push(code);
          }
        }
        appliquer({ ...actuelle, collection: [...actuelle.collection, ...nouvelles] });
        return doublons;
      },

      recommencer() {
        appliquer(sauvegardeNeuve());
      },
    };
  }, []);

  const valeur = useMemo<ValeurCasino>(
    () => ({
      solde: sauvegarde.solde,
      museesDebloques: sauvegarde.museesDebloques,
      collection: sauvegarde.collection,
      historique: sauvegarde.historique,
      ...actions,
    }),
    [sauvegarde, actions],
  );

  return <ContexteCasino.Provider value={valeur}>{children}</ContexteCasino.Provider>;
}

export function useCasino(): ValeurCasino {
  const valeur = useContext(ContexteCasino);
  if (!valeur) throw new Error('useCasino doit être utilisé à l’intérieur de <CasinoProvider>.');
  return valeur;
}
