/** Remplace chaque `{nom}` du gabarit par sa valeur ; une variable inconnue reste telle quelle. */
export function formater(gabarit: string, variables: Record<string, string | number>): string {
  return gabarit.replaceAll(/\{(\w+)\}/g, (balise, nom: string) =>
    Object.hasOwn(variables, nom) ? String(variables[nom]) : balise,
  );
}

/** 0.3333 → « 33 % », avec l'espace insécable de la typographie française. */
export function pourcentage(p: number): string {
  return `${Math.round(p * 100)}\u00a0%`;
}
