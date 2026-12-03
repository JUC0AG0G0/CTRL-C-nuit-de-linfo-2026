/** Format unique de toutes les réponses d'erreur de l'API. */
export class ErreurDto {
  /** Code HTTP. */
  statusCode: number;
  /** Libellé HTTP standard (ex. « Not Found »). */
  error: string;
  /** Message lisible, toujours une chaîne. */
  message: string;
  /** Détail des erreurs de validation, une ligne par problème. Vide sinon. */
  details: string[];
  /** Chemin de la requête en erreur. */
  path: string;
  /** Date de l'erreur (ISO 8601). */
  timestamp: string;
}
