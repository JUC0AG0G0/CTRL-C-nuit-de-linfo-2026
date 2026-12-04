/** Musées dont on peut visiter l'intérieur : adresse de leur page et chargement anticipé de son code. */
const INTERIEURS: Readonly<Record<string, { chemin: string; charger: () => Promise<unknown> }>> = {
  'musee-egyptien': { chemin: '/musee/musee-egyptien', charger: () => import('../pages/MuseeEgyptien') },
  louvre: { chemin: '/musee/louvre', charger: () => import('../pages/MuseeLouvre') },
  metropolitan: { chemin: '/musee/metropolitan', charger: () => import('../pages/MuseeMetropolitan') },
  'musee-du-palais': { chemin: '/musee/musee-du-palais', charger: () => import('../pages/MuseeDuPalais') },
  masp: { chemin: '/musee/masp', charger: () => import('../pages/MuseeMASP') },
};

/** Adresse de l'intérieur d'un musée de la planète, ou undefined s'il n'est pas encore visitable. */
export function cheminInterieur(idMusee: string): string | undefined {
  return INTERIEURS[idMusee]?.chemin;
}

/** Charge à l'avance le code de l'intérieur (pendant le plongeon et les nuages). Ne rejette jamais. */
export function prechargerInterieur(chemin: string): Promise<unknown> {
  const interieur = Object.values(INTERIEURS).find((i) => i.chemin === chemin);
  return interieur ? interieur.charger().catch(() => undefined) : Promise.resolve();
}

/** Charge à l'avance la page de la planète (pendant les nuages de sortie d'un musée). Ne rejette jamais. */
export function prechargerPlanete(): Promise<unknown> {
  return import('../pages/Exploration').catch(() => undefined);
}
