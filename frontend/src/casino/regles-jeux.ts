import type { SlugMusee } from "./types";

export interface ReglesJeu {
  but: string;
  etapes: readonly string[];
  astuce?: string;
}

/** Règles affichées au joueur (spec §10). */
export const REGLES_JEUX: Readonly<Record<SlugMusee, ReglesJeu>> = {
  blackjack: {
    but: "Approche-toi de 21 plus que le croupier, sans le dépasser.",
    etapes: [
      "Tu reçois 2 cartes visibles. Le croupier en a une visible et une cachée.",
      "Les figures valent 10, l’as vaut 1 ou 11, les autres cartes leur chiffre.",
      "Tire une carte, reste, ou double ta mise sur tes 2 premières cartes (tu reçois alors une seule carte).",
      "Le croupier tire jusqu’à atteindre au moins 17.",
      "Une victoire rend 2 fois ta mise, une égalité te la rend. Un as et un 10 d’entrée paient 3 pour 2.",
    ],
    astuce: "Regarde le risque de dépasser 21 avant de tirer.",
  },
  fusee: {
    but: "Encaisse avant que la fusée explose.",
    etapes: [
      "Choisis ta mise puis lance le décollage.",
      "Le multiplicateur grimpe pendant le vol.",
      "Clique sur « Encaisser » pour gagner ta mise multipliée. Si la fusée explose avant, la mise est perdue.",
      "Un bot de référence encaisse toujours à ×1,5 : tous les 10 vols, un bilan compare tes gains aux siens.",
    ],
    astuce:
      "Quel que soit ton objectif, tu perds en moyenne 1 % de ta mise : inutile de chercher à te refaire.",
  },
  bluff: {
    but: "Remporte le pot, avec la meilleure carte ou en faisant se coucher ton adversaire.",
    etapes: [
      "Toi et ton adversaire misez une unité chacun, puis recevez une carte : valet, dame ou roi.",
      "À tour de rôle, passe ou mise. Face à une mise, suis ou couche-toi.",
      "Si personne ne se couche, la carte la plus forte gagne.",
    ],
    astuce: "Ton adversaire apprend de tes habitudes : varie ton jeu.",
  },
  bonneteau: {
    but: "Trouve le gobelet qui cache la carte.",
    etapes: [
      "Mise, regarde bien la carte, puis éteins la lumière : la carte se cache sous un gobelet.",
      "Choisis un des 3 gobelets.",
      "Un gobelet vide que tu n’as pas choisi est soulevé.",
      "Tu peux doubler ta mise, puis garde ton gobelet ou change. Si tu trouves la carte, tu gagnes 2 fois ta mise.",
    ],
    astuce: "Changer fait gagner 2 fois sur 3.",
  },
  "des-menteurs": {
    but: "Fais perdre tous ses dés à ton adversaire.",
    etapes: [
      "Toi et ton adversaire lancez vos dés en secret (5 chacun au départ).",
      "Annonce au moins combien de dés, sur toute la table, montrent une valeur.",
      "Surenchéris avec plus de dés, ou autant de dés d’une valeur plus haute.",
      "Crie « Menteur ! » si tu n’y crois pas : celui qui a tort perd un dé.",
    ],
    astuce: "Les 1 ne sont pas des jokers.",
  },
};
