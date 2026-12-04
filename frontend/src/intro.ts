const CLE_INTRO = 'intro-vue';

/** Vrai si ce navigateur a déjà vu l'intro de l'astronaute. */
export function introDejaVue(): boolean {
  try {
    return localStorage.getItem(CLE_INTRO) === 'oui';
  } catch {
    return false;
  }
}

/** Retient que l'intro a été jouée : elle ne se rejouera plus sur cet appareil. */
export function retenirIntroVue(): void {
  try {
    localStorage.setItem(CLE_INTRO, 'oui');
  } catch {
    // stockage indisponible : l'intro se rejouera à la prochaine visite
  }
}
