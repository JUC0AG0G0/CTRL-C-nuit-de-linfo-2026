import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import BasculeVue from './BasculeVue';
import CadreOeuvre from './CadreOeuvre';
import FicheOeuvre from './FicheOeuvre';
import MurOeuvres, { accrocher, caseSuivante } from './MurOeuvres';
import { THEME, oeuvreTest } from './test-utils';

afterEach(cleanup);

describe('<CadreOeuvre />', () => {
  it("ouvre la fiche au clic et décrit l'œuvre", () => {
    const onOuvrir = vi.fn();
    render(<CadreOeuvre oeuvre={oeuvreTest('a', { rare: true })} accent="#fc0" onOuvrir={onOuvrir} />);
    const bouton = screen.getByRole('button', { name: 'Titre a, 2020, œuvre rare : voir la fiche' });
    fireEvent.click(bouton);
    expect(onOuvrir).toHaveBeenCalledWith('a');
    expect(screen.getByText('Rare')).toBeTruthy();
  });

  it("affiche l'image avec son texte alternatif", () => {
    render(
      <CadreOeuvre
        oeuvre={oeuvreTest('b', { annee: null, imageUrl: '/b.jpg', imageAlt: 'Une photo' })}
        accent="#fc0"
        onOuvrir={vi.fn()}
      />,
    );
    expect(screen.getByRole('img', { name: 'Une photo' }).getAttribute('src')).toBe('/b.jpg');
    expect(screen.getByRole('button').getAttribute('aria-label')).toMatch('année inconnue');
  });

  it('une image sans texte alternatif est décorative', () => {
    const { container } = render(
      <CadreOeuvre oeuvre={oeuvreTest('c', { imageUrl: '/c.jpg' })} accent="#fc0" onOuvrir={vi.fn()} />,
    );
    expect(container.querySelector('img')?.getAttribute('alt')).toBe('');
  });
});

describe('<MurOeuvres />', () => {
  const oeuvres = [oeuvreTest('a'), oeuvreTest('b'), oeuvreTest('c')];
  const placements = [
    { slug: 'b', colonne: 2, ligne: 1, largeur: 2 },
    { slug: 'absente', colonne: 1, ligne: 1 },
  ];

  it('accroche les œuvres placées puis les autres', () => {
    expect(accrocher(oeuvres, placements).map((a) => [a.oeuvre.slug, a.placement?.colonne])).toEqual([
      ['b', 2],
      ['a', undefined],
      ['c', undefined],
    ]);
  });

  it('calcule la case suivante au clavier', () => {
    expect(caseSuivante('ArrowRight', 2, 3)).toBe(0);
    expect(caseSuivante('ArrowDown', 0, 3)).toBe(1);
    expect(caseSuivante('ArrowLeft', 0, 3)).toBe(2);
    expect(caseSuivante('ArrowUp', 2, 3)).toBe(1);
    expect(caseSuivante('Home', 2, 3)).toBe(0);
    expect(caseSuivante('End', 0, 3)).toBe(2);
    expect(caseSuivante('a', 0, 3)).toBeNull();
  });

  it('place les œuvres sur la grille et se navigue aux flèches', () => {
    const onOuvrir = vi.fn();
    render(<MurOeuvres oeuvres={oeuvres} placements={placements} colonnes={3} accent="#fc0" onOuvrir={onOuvrir} />);
    const liste = screen.getByRole('list');
    expect(liste.style.getPropertyValue('--colonnes')).toBe('3');
    const items = screen.getAllByRole('listitem');
    expect(items[0].style.getPropertyValue('--colonne')).toBe('2 / span 2');
    expect(items[1].getAttribute('style')).toBeNull();

    const boutons = screen.getAllByRole('button');
    fireEvent.keyDown(liste, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(document.body);
    boutons[0].focus();
    fireEvent.keyDown(boutons[0], { key: 'ArrowRight' });
    expect(document.activeElement).toBe(boutons[1]);
    fireEvent.keyDown(boutons[1], { key: 'End' });
    expect(document.activeElement).toBe(boutons[2]);
    fireEvent.keyDown(boutons[2], { key: 'Enter' });
    expect(document.activeElement).toBe(boutons[2]);
    fireEvent.click(boutons[2]);
    expect(onOuvrir).toHaveBeenCalledWith('c');
  });

  it('indique un mur vide', () => {
    render(<MurOeuvres oeuvres={[]} placements={[]} colonnes={3} accent="#fc0" onOuvrir={vi.fn()} />);
    expect(screen.getByText(/aucune œuvre/i)).toBeTruthy();
  });
});

describe('<FicheOeuvre />', () => {
  it("n'affiche rien sans œuvre", () => {
    const { container } = render(<FicheOeuvre oeuvre={null} theme={THEME} onFermer={vi.fn()} />);
    expect(container.innerHTML).toBe('');
  });

  it('affiche la fiche, gère le focus et se ferme avec Échap', () => {
    const origine = document.createElement('button');
    document.body.append(origine);
    origine.focus();
    const onFermer = vi.fn();
    const oeuvre = oeuvreTest('a', {
      rare: true,
      description: 'Longue description',
      origine: 'CERN',
      domaine: 'physique',
      imageUrl: '/a.jpg',
      imageAlt: 'Photo',
    });
    const { unmount } = render(<FicheOeuvre oeuvre={oeuvre} theme={THEME} onFermer={onFermer} chargement />);

    const fenetre = screen.getByRole('dialog', { name: 'Titre a' });
    expect(fenetre.getAttribute('aria-busy')).toBe('true');
    expect(screen.getByText('Œuvre rare')).toBeTruthy();
    expect(screen.getByText('CERN')).toBeTruthy();
    expect(screen.getByText('physique')).toBeTruthy();
    expect(screen.getByText('Longue description')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Photo' })).toBeTruthy();
    expect(screen.getByText(/chargement/i)).toBeTruthy();

    const fermer = screen.getByRole('button', { name: 'Fermer' });
    expect(document.activeElement).toBe(fermer);
    fermer.blur();
    fireEvent.keyDown(fenetre, { key: 'Tab' });
    expect(document.activeElement).toBe(fermer);
    fireEvent.keyDown(fenetre, { key: 'a' });
    expect(onFermer).not.toHaveBeenCalled();
    fireEvent.keyDown(fenetre, { key: 'Escape' });
    fireEvent.click(fermer);
    expect(onFermer).toHaveBeenCalledTimes(2);

    unmount();
    expect(document.activeElement).toBe(origine);
    origine.remove();
  });

  it('se rabat sur le résumé et masque les détails manquants', () => {
    render(<FicheOeuvre oeuvre={oeuvreTest('b')} theme={THEME} onFermer={vi.fn()} />);
    expect(screen.getByText('Résumé b')).toBeTruthy();
    expect(screen.queryByText('Origine')).toBeNull();
    expect(screen.queryByText('Œuvre rare')).toBeNull();
  });
});

describe('<BasculeVue />', () => {
  it('indique la vue active et change de vue', () => {
    const onChanger = vi.fn();
    render(<BasculeVue vue="mur" onChanger={onChanger} />);
    expect(screen.getByRole('button', { name: 'Mur des œuvres' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Œuvres en 3D' }));
    expect(onChanger).toHaveBeenCalledWith('3d');
  });

  it('masque la vue 3D si la salle n’en a pas', () => {
    render(<BasculeVue vue="mur" onChanger={vi.fn()} avec3D={false} />);
    expect(screen.queryByRole('button', { name: 'Œuvres en 3D' })).toBeNull();
  });
});
