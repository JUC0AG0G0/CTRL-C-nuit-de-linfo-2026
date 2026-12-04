import { SOLDE_DEPART } from '../economie.config';
import type { Sauvegarde } from '../types';

export const CLE_SAUVEGARDE = 'ctrlc-casino';

export function sauvegardeNeuve(): Sauvegarde {
  return { version: 1, solde: SOLDE_DEPART, museesDebloques: [], collection: [], historique: {} };
}

function estTableauDeChaines(valeur: unknown): valeur is string[] {
  return Array.isArray(valeur) && valeur.every((element) => typeof element === 'string');
}

export function estObjet(valeur: unknown): valeur is Record<string, unknown> {
  return typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);
}

// Vérifie la forme générale ; le contenu de `decisions` est validé par chaque coach
function estSauvegarde(valeur: unknown): valeur is Sauvegarde {
  return (
    estObjet(valeur) &&
    valeur.version === 1 &&
    Number.isSafeInteger(valeur.solde) &&
    (valeur.solde as number) >= 0 &&
    estTableauDeChaines(valeur.museesDebloques) &&
    estTableauDeChaines(valeur.collection) &&
    estObjet(valeur.historique) &&
    Object.values(valeur.historique).every(Array.isArray)
  );
}

/** Lit la sauvegarde ; renvoie une sauvegarde neuve si elle est absente, illisible ou inaccessible. */
export function lireSauvegarde(): Sauvegarde {
  try {
    const brut = localStorage.getItem(CLE_SAUVEGARDE);
    if (brut === null) return sauvegardeNeuve();
    const valeur: unknown = JSON.parse(brut);
    return estSauvegarde(valeur) ? valeur : sauvegardeNeuve();
  } catch {
    // JSON invalide, ou localStorage bloqué (navigation privée, cookies refusés)
    return sauvegardeNeuve();
  }
}

/** Écrit la sauvegarde ; un échec (quota, accès refusé) est ignoré : la partie continue en mémoire. */
export function ecrireSauvegarde(sauvegarde: Sauvegarde): void {
  try {
    localStorage.setItem(CLE_SAUVEGARDE, JSON.stringify(sauvegarde));
  } catch {
    // Rien à faire : la progression ne sera simplement pas conservée
  }
}
