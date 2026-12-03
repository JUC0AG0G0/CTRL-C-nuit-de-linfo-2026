/** Vrai si la touche vient d'un champ de saisie ou de la fiche d'une œuvre : la visite l'ignore. */
export function toucheIgnoree(cible: EventTarget | null): boolean {
  if (!(cible instanceof HTMLElement)) return false;
  if (cible.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(cible.tagName)) return true;
  return cible.closest('[role="dialog"]') !== null;
}

/** Vrai si Entrée doit activer l'élément focalisé (bouton, lien) plutôt qu'ouvrir l'œuvre visée. */
export function entreeReservee(cible: EventTarget | null): boolean {
  return cible instanceof HTMLElement && cible.closest('button, a[href]') !== null;
}

/** Bascule le plein écran du navigateur (si l'API Fullscreen existe). */
export function basculerPleinEcran(doc: Document = document): void {
  if (doc.fullscreenElement) void doc.exitFullscreen?.().catch(() => undefined);
  else void doc.documentElement.requestFullscreen?.().catch(() => undefined);
}
