export const CLE_PROFIL = 'ctrlc-profil';
export const LIMITE_PSEUDO = 24;

export function pseudoValide(pseudo: string): boolean {
  return pseudo.length >= 2 && pseudo.length <= LIMITE_PSEUDO;
}

export function lirePseudo(): string {
  try {
    const pseudo = localStorage.getItem(CLE_PROFIL)?.trim() ?? '';
    return pseudoValide(pseudo) ? pseudo : '';
  } catch {
    return '';
  }
}
