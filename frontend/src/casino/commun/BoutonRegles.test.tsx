import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import FicheMusee from '../../components/planete/FicheMusee';
import { museeDuContinent } from '../../components/planete/musees';
import { REGLES_JEUX } from '../regles-jeux';
import BoutonRegles from './BoutonRegles';

// jsdom n'implémente pas showModal() ni close() : seules ces deux méthodes sont remplacées.
// La fermeture native par Échap et le retour du focus relèvent du navigateur.
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
});
afterEach(() => {
  cleanup();
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
});

const ouvrir = () => fireEvent.click(screen.getByRole('button', { name: 'Règles' }));
const modale = () => screen.queryByRole('dialog', { name: 'Règles : Le XXIe Siècle' });

describe('BoutonRegles', () => {
  it('ouvre la modale avec le titre et le but du bon jeu', () => {
    render(<BoutonRegles slug="blackjack" />);
    expect(modale()).toBeNull();

    ouvrir();

    expect(modale()).toBeTruthy();
    expect(screen.getByText(REGLES_JEUX.blackjack.but)).toBeTruthy();
  });

  it('se ferme avec « J’ai compris »', () => {
    render(<BoutonRegles slug="blackjack" />);
    ouvrir();

    fireEvent.click(screen.getByRole('button', { name: 'J’ai compris' }));

    expect(modale()).toBeNull();
  });

  it('se rouvre après une fermeture par le navigateur', () => {
    render(<BoutonRegles slug="blackjack" />);
    ouvrir();

    // Ce que fait le navigateur sur Échap : il ferme lui-même la modale.
    act(() => (modale() as HTMLDialogElement).close());
    ouvrir();

    expect(modale()).toBeTruthy();
  });

  it('ne laisse pas Échap fermer la fiche derrière', () => {
    const fermerFiche = vi.fn();
    render(
      <>
        <FicheMusee musee={museeDuContinent('asie')!} onFermer={fermerFiche} />
        <BoutonRegles slug="blackjack" />
      </>,
    );
    ouvrir();

    fireEvent.keyDown(modale()!, { key: 'Escape' });
    expect(fermerFiche).not.toHaveBeenCalled();

    // Hors de la modale, Échap ferme toujours la fiche.
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(fermerFiche).toHaveBeenCalledOnce();
  });
});
