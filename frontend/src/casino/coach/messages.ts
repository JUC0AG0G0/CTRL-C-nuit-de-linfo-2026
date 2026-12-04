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

/** Blackjack (spec §10.1) : un gabarit par déclencheur, du plus prioritaire au moins prioritaire. */
export const MESSAGES_BLACKJACK = {
  'risque-eleve': 'Tu as tiré à {total} avec {risque} de risque de dépasser 21.',
  'rester-sans-risque': "Tu es resté à {total} alors qu'aucune carte ne pouvait te faire dépasser 21 (risque {risque}).",
  'hors-strategie': 'Avec {total} contre {croupier}, la stratégie optimale était de {conseil}, pas de {action}.',
} as const;
