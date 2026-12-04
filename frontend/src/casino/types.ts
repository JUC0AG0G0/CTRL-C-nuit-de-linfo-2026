export type SlugMusee = 'bonneteau' | 'fusee' | 'blackjack' | 'bluff' | 'des-menteurs';
export type Jeu = SlugMusee | 'secours';
export type Couleur = 'pique' | 'coeur' | 'carreau' | 'trefle';
export type Valeur =
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '10'
  | 'valet'
  | 'dame'
  | 'roi'
  | 'as';
export type CodeCarte = `${Valeur}-${Couleur}`;
export type Rarete = 'commune' | 'rare' | 'legendaire';

export interface Carte {
  valeur: Valeur;
  couleur: Couleur;
  code: CodeCarte;
}

export interface MessageCoach {
  code: string;
  message: string;
}

export interface ResumeManche<D = unknown> {
  mise: number;
  gain: number;
  decisions: D;
  termineeLe: string;
}

export interface Sauvegarde {
  version: 1;
  solde: number;
  museesDebloques: SlugMusee[];
  collection: CodeCarte[];
  historique: Partial<Record<Jeu, ResumeManche[]>>;
}
