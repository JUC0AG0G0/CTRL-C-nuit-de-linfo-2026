/**
 * Limite le nombre d'actions sur une fenêtre glissante (en mémoire).
 * Protège l'écriture contre un assistant qui boucle ou une injection de prompt.
 */
export class Limiteur {
  private readonly horodatages: number[] = [];

  constructor(
    private readonly maximum: number,
    private readonly fenetreMs: number,
    private readonly maintenant: () => number = Date.now,
  ) {}

  /** Enregistre une tentative ; renvoie false si la limite est atteinte. */
  autoriser(): boolean {
    const instant = this.maintenant();
    while (this.horodatages.length > 0 && instant - this.horodatages[0] >= this.fenetreMs) {
      this.horodatages.shift();
    }
    if (this.horodatages.length >= this.maximum) return false;
    this.horodatages.push(instant);
    return true;
  }
}
