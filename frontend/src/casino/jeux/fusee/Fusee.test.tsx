import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { REGLES_JEUX } from '../../regles-jeux';
import { useCasino } from '../../sauvegarde/CasinoContext';
import { lireSauvegarde } from '../../sauvegarde/stockage';
import { rendreAvecCasino } from '../../test/rendreAvecCasino';
import { vol } from '../../test/volsFusee';
import type { ResumeManche } from '../../types';
import Fusee from './Fusee';
import { decoller } from './fusee.regles';

// Le point d'explosion de chaque test est choisi : seul le décollage (qui tire au hasard) est remplacé
vi.mock('./fusee.regles', async (importOriginal) => {
  const original = await importOriginal<typeof import('./fusee.regles')>();
  return { ...original, decoller: vi.fn() };
});

function avecExplosion(explosion: number) {
  vi.mocked(decoller).mockImplementation((mise) => ({
    mise,
    explosion,
    statut: explosion <= 1 ? 'explose' : 'en-vol',
    multiplicateurEncaisse: null,
    gain: 0,
  }));
}

// Horloge et requestAnimationFrame pilotés à la main : `avancer` fait passer le temps puis joue l'image suivante
let horloge = 0;
let imageSuivante: FrameRequestCallback | null = null;
const requestAnimationFrame = vi.fn((rappel: FrameRequestCallback) => {
  imageSuivante = rappel;
  return 1;
});
const cancelAnimationFrame = vi.fn();

function avancer(ms: number) {
  horloge += ms;
  const rappel = imageSuivante;
  imageSuivante = null;
  act(() => rappel?.(horloge));
}

const bouton = (nom: string) => screen.getByRole('button', { name: nom });
const selecteurVisuel = () => screen.getByRole<HTMLSelectElement>('combobox', { name: 'Visuel de la fusée' });
const optionsVisuel = () => Array.from(selecteurVisuel().options, (option) => option.textContent);

function BoutonRecommencer() {
  const { recommencer } = useCasino();
  return (
    <button type="button" onClick={recommencer}>
      Recommencer
    </button>
  );
}

function rendre(solde = 100) {
  return rendreAvecCasino(<Fusee maintenant={() => horloge} />, { sauvegarde: { solde } });
}

function rendreAvecHistorique(fusee: ResumeManche[]) {
  return rendreAvecCasino(<Fusee maintenant={() => horloge} />, { sauvegarde: { solde: 1000, historique: { fusee } } });
}

/** Un vol qui explose au décollage, puis retour au choix de la mise. */
function volPerdu() {
  avecExplosion(1);
  fireEvent.click(bouton('Décoller'));
  fireEvent.click(bouton('Nouveau vol'));
}

function decollerAvec(solde = 100) {
  const rendu = rendre(solde);
  fireEvent.click(bouton('Décoller'));
  return rendu;
}

describe('<Fusee />', () => {
  beforeEach(() => {
    localStorage.clear();
    horloge = 0;
    imageSuivante = null;
    vi.stubGlobal('requestAnimationFrame', requestAnimationFrame);
    vi.stubGlobal('cancelAnimationFrame', cancelAnimationFrame);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('débite la mise au décollage et affiche le multiplicateur qui monte', () => {
    avecExplosion(3);
    decollerAvec();
    expect(lireSauvegarde().solde).toBe(95);
    expect(screen.getByText('×1.00')).toBeTruthy();

    avancer(5000); // e^(0,06 × 5) = 1,349…
    expect(screen.getByText('×1.34')).toBeTruthy();
    expect(screen.getByRole('img', { name: /Courbe du vol/ })).toBeTruthy();
  });

  it('donne le focus à « Encaisser » au décollage', () => {
    avecExplosion(3);
    decollerAvec();
    expect(document.activeElement).toBe(bouton('Encaisser'));
  });

  it("encaisse au multiplicateur du clic et ne crédite qu'une fois malgré un double clic", () => {
    avecExplosion(3);
    decollerAvec();
    avancer(5000);
    const encaisser = bouton('Encaisser');
    act(() => {
      fireEvent.click(encaisser);
      fireEvent.click(encaisser);
    });

    expect(lireSauvegarde().solde).toBe(101); // 95 + floor(5 × 1,34)
    expect(screen.getByText(/Encaissé à ×1.34 : tu remportes 6 tokens/)).toBeTruthy();
    expect(screen.getByText(/La fusée aurait explosé à ×3.00/)).toBeTruthy();
    expect(lireSauvegarde().historique.fusee).toEqual([
      expect.objectContaining({ mise: 5, gain: 6, decisions: { explosion: 3, multiplicateurEncaisse: 1.34 } }),
    ]);
  });

  it('un double clic sur Décoller ne débite qu’une fois', () => {
    avecExplosion(3);
    rendre();
    const decollerBouton = bouton('Décoller');
    act(() => {
      fireEvent.click(decollerBouton);
      fireEvent.click(decollerBouton);
    });
    expect(lireSauvegarde().solde).toBe(95);
  });

  it("ignore une image d'animation arrivée après l'encaissement", () => {
    avecExplosion(3);
    decollerAvec();
    avancer(1000);
    fireEvent.click(bouton('Encaisser'));
    const imagesDemandees = requestAnimationFrame.mock.calls.length;

    avancer(1000);
    expect(requestAnimationFrame).toHaveBeenCalledTimes(imagesDemandees);
    expect(screen.getByText('×1.06')).toBeTruthy();
  });

  it("utilise l'horloge du navigateur par défaut", () => {
    avecExplosion(3);
    const horlogeNavigateur = vi.spyOn(performance, 'now').mockReturnValue(0);
    rendreAvecCasino(<Fusee />);
    fireEvent.click(bouton('Décoller'));
    horlogeNavigateur.mockReturnValue(5000);
    avancer(0);
    expect(screen.getByText('×1.34')).toBeTruthy();
  });

  it("perd la mise quand le multiplicateur atteint le point d'explosion", () => {
    avecExplosion(1.5);
    decollerAvec();
    avancer(7000); // e^(0,06 × 7) = 1,52 ≥ 1,5

    expect(lireSauvegarde().solde).toBe(95);
    expect(screen.getByText(/La fusée a explosé à ×1.50 : ta mise de 5 tokens est perdue/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Encaisser' })).toBeNull();
    expect(lireSauvegarde().historique.fusee).toEqual([
      expect.objectContaining({ mise: 5, gain: 0, decisions: { explosion: 1.5, multiplicateurEncaisse: null } }),
    ]);
    expect(imageSuivante).toBeNull();
  });

  it('termine sans vol sur une explosion à 1.00', () => {
    avecExplosion(1);
    decollerAvec();
    expect(requestAnimationFrame).not.toHaveBeenCalled();
    expect(screen.getByText(/explosé à ×1.00/)).toBeTruthy();
    expect(lireSauvegarde().historique.fusee).toHaveLength(1);
  });

  it("annule l'animation au démontage", () => {
    avecExplosion(3);
    const { unmount } = decollerAvec();
    unmount();
    expect(cancelAnimationFrame).toHaveBeenCalled();
  });

  it('« Nouveau vol » revient au choix de la mise', () => {
    avecExplosion(1);
    decollerAvec();
    fireEvent.click(bouton('Nouveau vol'));
    expect(document.activeElement).toBe(bouton('Décoller'));
  });

  it('propose les règles de la Fusée sans prendre le focus au décollage', () => {
    avecExplosion(3);
    rendre();
    // la modale est dans le DOM même fermée : son texte prouve que le bouton ouvre les règles de ce jeu
    expect(bouton('Règles')).toBeTruthy();
    expect(screen.getByText(REGLES_JEUX.fusee.but)).toBeTruthy();

    fireEvent.click(bouton('Décoller'));
    expect(document.activeElement).toBe(bouton('Encaisser'));
  });

  it('affiche le repère du bot pendant le vol', () => {
    avecExplosion(3);
    decollerAvec();
    expect(screen.getByText('bot de référence ×1.5')).toBeTruthy();
  });

  it('affiche le bilan et l’espérance après le 10e vol de la visite, pas au 11e', () => {
    // historique au plafond de 50 vols : sa longueur ne bouge plus, seul le compte des vols de la visite compte
    rendreAvecHistorique(Array.from({ length: 50 }, () => vol(2, 1.5)));
    for (let i = 0; i < 9; i++) volPerdu();
    avecExplosion(1);
    fireEvent.click(bouton('Décoller'));

    expect(screen.getByRole('figure', { name: 'Bilan de tes 10 derniers vols' })).toBeTruthy();
    const coach = screen.getByRole('region', { name: 'Coach' });
    expect(coach.textContent).toMatch(/Sur tes 10 derniers vols : -50 tokens, contre -50 pour le bot/);

    fireEvent.click(bouton('Nouveau vol'));
    fireEvent.click(bouton('Décoller'));
    expect(screen.queryByRole('figure')).toBeNull();
    expect(coach.textContent).toBe('');
  });

  it('affiche le message « refaire » quand l’historique le justifie', () => {
    // gain à ×1.5, puis gain à ×1.5, puis perte : le vol joué encaisse plus haut après la perte
    rendreAvecHistorique([vol(10, 1.5), vol(10, 1.5), vol(1.2, null)]);
    avecExplosion(3);
    fireEvent.click(bouton('Décoller'));
    expect(screen.getByRole('region', { name: 'Coach' }).textContent).toBe('');

    avancer(12000); // e^(0,06 × 12) = 2,05
    fireEvent.click(bouton('Encaisser'));
    expect(screen.getByRole('region', { name: 'Coach' }).textContent).toMatch(
      /Après une perte, tu vises en moyenne ×2.05, contre ×1.50 après un gain/,
    );
  });

  it('désactive Décoller si le solde ne couvre pas la mise minimale', () => {
    rendre(2);
    expect(bouton('Décoller')).toHaveProperty('disabled', true);
  });

  it('propose seulement la fusée par défaut quand la collection est vide', () => {
    rendre();
    expect(optionsVisuel()).toEqual(['Fusée par défaut']);
  });

  it('fait voler la carte de la collection choisie comme visuel', () => {
    avecExplosion(3);
    rendreAvecCasino(<Fusee maintenant={() => horloge} />, { sauvegarde: { collection: ['roi-pique', '7-coeur'] } });
    expect(optionsVisuel()).toEqual(['Fusée par défaut', 'roi de pique', '7 de cœur']);

    fireEvent.change(selecteurVisuel(), { target: { value: 'roi-pique' } });
    fireEvent.click(bouton('Décoller'));
    const courbe = screen.getByRole('img', { name: /Courbe du vol/ });
    expect(courbe.textContent).toContain('R♠');
    expect(courbe.textContent).not.toContain('🚀');
  });

  it('revient à la fusée par défaut quand la carte choisie quitte la collection', () => {
    rendreAvecCasino(
      <>
        <Fusee maintenant={() => horloge} />
        <BoutonRecommencer />
      </>,
      { sauvegarde: { collection: ['roi-pique'] } },
    );
    fireEvent.change(selecteurVisuel(), { target: { value: 'roi-pique' } });
    expect(selecteurVisuel().value).toBe('roi-pique');

    fireEvent.click(bouton('Recommencer'));
    expect(selecteurVisuel().value).toBe('');
    expect(optionsVisuel()).toEqual(['Fusée par défaut']);

    avecExplosion(3);
    fireEvent.click(bouton('Décoller'));
    expect(screen.getByRole('img', { name: /Courbe du vol/ }).textContent).toContain('🚀');
  });

  it('revient à la fusée par défaut quand on choisit à nouveau « Fusée par défaut »', () => {
    rendreAvecCasino(<Fusee maintenant={() => horloge} />, { sauvegarde: { collection: ['roi-pique'] } });
    fireEvent.change(selecteurVisuel(), { target: { value: 'roi-pique' } });
    fireEvent.change(selecteurVisuel(), { target: { value: '' } });
    expect(selecteurVisuel().value).toBe('');
  });
});
