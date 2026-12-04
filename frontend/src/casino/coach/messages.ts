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

/** 8 → « +8 », −2 → « -2 » : le signe d'un gain ou d'une perte. */
export function avecSigne(n: number): string {
  return n > 0 ? `+${n}` : String(n);
}

/** Fusée (spec §10.2) : un gabarit par déclencheur, du plus prioritaire au moins prioritaire. */
export const MESSAGES_FUSEE = {
  refaire:
    'Après une perte, tu vises en moyenne ×{apresPerte}, contre ×{apresGain} après un gain. Viser plus haut pour te refaire ne change rien : chaque vol est indépendant.',
  esperance:
    "Quel que soit ton objectif ×m, tu as 0,99 / m de chances de l'atteindre ({chance} pour le ×{cible} du bot) : l'espérance reste de −1 % par vol. Sur tes {n} derniers vols : {joueur} tokens, contre {bot} pour le bot.",
} as const;

/** Bonneteau (spec §10.4) : un gabarit par déclencheur, du plus prioritaire au moins prioritaire. */
export const MESSAGES_BONNETEAU = {
  'garde-repetee':
    "Tu as gardé ton gobelet {n} fois de suite. Garder ne gagne qu'une fois sur 3 : ton premier choix avait 1 chance sur 3, et la révélation n'y change rien.",
  bilan:
    "En changeant : {changer}. En gardant : {garder}. Pourquoi changer gagne 2 fois sur 3 : ton premier choix est faux 2 fois sur 3, et dans ce cas le jeu soulève l'autre gobelet vide, donc changer tombe forcément sur la carte.",
} as const;

/** Bluff (spec §10.3) : ce que l'IA a observé, puis ce qu'elle a changé ; `tes-bluffs` complète le message. */
export const MESSAGES_BLUFF = {
  observation:
    "J'ai vu {observations} réponses à mes mises. Encore {reste} avant que j'adapte mon jeu au tien : en attendant, je joue l'équilibre de Kuhn.",
  equilibre:
    "Tu te couches {couche} du temps quand je mise. Je reste à l'équilibre : quand j'ouvre la manche, je bluffe avec le valet {bluff} du temps, ce qui rend tes choix indifférents à long terme.",
  'bluff-plus':
    'Tu te couches {couche} du temps quand je mise, alors je bluffe plus : avec le valet, je mise maintenant {bluff} du temps.',
  'bluff-jamais':
    "Tu suis {suivi} du temps quand je mise, alors je ne bluffe plus : quand je mise, j'ai forcément le roi.",
  'tes-bluffs': 'De ton côté, tu bluffes avec le valet {bluffs} du temps.',
} as const;

// {k}, {n} et {manque} arrivent accordés (« 1 dé », « 3 dés ») : un gabarit ne peut pas accorder lui-même
export const MESSAGES_DES = {
  'accusation-probable':
    "Tu as crié « Menteur ! » alors que l'annonce avait {proba} de chances d'être vraie. Tu avais déjà {k} montrant {valeur}, et l'IA avait encore {n} sous son gobelet.",
  'annonce-improbable':
    "Ton annonce n'avait que {proba} de chances d'être vraie, vu tes dés : il fallait que l'IA ait au moins {manque} montrant {valeur} sur {n}.",
} as const;
