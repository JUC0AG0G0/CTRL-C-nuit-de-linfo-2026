/**
 * Champs renvoyés à l'IA, avec leur nom côté visiteur.
 * Tout champ absent de cette liste (identifiants, ordre, capacité, images,
 * pagination interne…) est retiré : les réponses du MCP ne décrivent que le contenu
 * du musée, jamais la structure de nos données.
 */
const CHAMPS_VISIBLES: ReadonlyMap<string, string> = new Map(
  Object.entries({
    nom: 'nom',
    titre: 'titre',
    ville: 'ville',
    pays: 'pays',
    description: 'description',
    theme: 'theme',
    resume: 'resume',
    domaine: 'domaine',
    annee: 'annee',
    origine: 'origine',
    commentaire: 'commentaire',
    themes: 'themes',
    total: 'total',
    page: 'page',
    salle: 'salle',
    musee: 'musee',
    salles: 'salles',
    oeuvre: 'oeuvre',
    oeuvres: 'oeuvres',
    etapes: 'etapes',
    items: 'resultats',
    nbSalles: 'nombre_de_salles',
    nbOeuvres: 'nombre_d_oeuvres',
    nbEtapes: 'nombre_d_etapes',
    dureeMinutes: 'duree_minutes',
    // Réponses de enregistrer_visite.
    message: 'message',
    lien: 'lien',
    enregistre: 'enregistre',
    consigne: 'consigne',
    recapitulatif: 'recapitulatif',
  }),
);

function estObjet(valeur: unknown): valeur is Record<string, unknown> {
  return typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);
}

function nettoyerObjet(objet: Record<string, unknown>): Record<string, unknown> {
  const propre: Record<string, unknown> = {};
  for (const [cle, valeur] of Object.entries(objet)) {
    const nom = CHAMPS_VISIBLES.get(cle);
    if (nom !== undefined && valeur !== null && valeur !== undefined) {
      propre[nom] = pourVisiteur(valeur);
    }
  }
  return propre;
}

/** Ne garde que le contenu lisible par un visiteur, sans champ technique ni valeur vide. */
export function pourVisiteur(valeur: unknown): unknown {
  if (Array.isArray(valeur)) return valeur.map(pourVisiteur);
  if (estObjet(valeur)) return nettoyerObjet(valeur);
  return valeur;
}
