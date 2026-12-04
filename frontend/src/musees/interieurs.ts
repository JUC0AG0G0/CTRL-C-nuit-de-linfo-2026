/** Musées dont on peut visiter l'intérieur, et l'adresse de leur page. */
const INTERIEURS: Readonly<Record<string, string>> = {
  louvre: '/musee/louvre',
};

/** Adresse de l'intérieur d'un musée de la planète, ou undefined s'il n'est pas encore visitable. */
export function cheminInterieur(idMusee: string): string | undefined {
  return INTERIEURS[idMusee];
}
