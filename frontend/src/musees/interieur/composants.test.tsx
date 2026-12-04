import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OEUVRES_LOUVRE } from '../louvre/oeuvres';
import { cheminInterieur, prechargerInterieur, prechargerPlanete } from '../interieurs';
import CartelOeuvre from './CartelOeuvre';
import Joystick from './Joystick';
import { creerMateriaux, fusionner } from './modeles/fusion';
import { aUneSculpture, creerSculpture } from './modeles/sculptures';
import { SCULPTURES_LOUVRE } from '../louvre/sculptures';
import { segmentsMurs } from './modeles/decor';
import { PLAN_LOUVRE } from '../louvre/plan';

const oeuvre = OEUVRES_LOUVRE[0];

describe('<CartelOeuvre />', () => {
  afterEach(cleanup);

  it('présente l’œuvre avec son année, son domaine et le badge Anticipation', () => {
    render(<CartelOeuvre oeuvre={oeuvre} onFermer={vi.fn()} />);
    const cartel = screen.getByRole('dialog', { name: oeuvre.titre });
    expect(within(cartel).getByText(String(oeuvre.annee))).toBeTruthy();
    expect(within(cartel).getByText(oeuvre.domaine)).toBeTruthy();
    expect(within(cartel).getByText('Anticipation')).toBeTruthy();
    expect(within(cartel).getByText(oeuvre.description)).toBeTruthy();
    expect(document.activeElement).toBe(cartel);
    // Sans 3D : pas d'aide pour faire tourner l'objet, et aucun bouton de vue.
    expect(within(cartel).queryByText('L’œuvre tourne toute seule : fais-la glisser pour la regarder sous un autre angle.')).toBeNull();
    expect(within(cartel).getAllByRole('button')).toHaveLength(1);
  });

  it('explique que l’œuvre tourne seule, sans boutons de vue, et se ferme au bouton ou avec Échap', () => {
    const onFermer = vi.fn();
    render(<CartelOeuvre oeuvre={oeuvre} onFermer={onFermer} tourne />);
    expect(screen.getByText('L’œuvre tourne toute seule : fais-la glisser pour la regarder sous un autre angle.')).toBeTruthy();
    expect(screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Fermer l’œuvre']);
    fireEvent.keyDown(window, { key: 'a' });
    expect(onFermer).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'Fermer l’œuvre' }));
    expect(onFermer).toHaveBeenCalledTimes(2);
  });

  it('signale une référence manquante et ouvre le défi depuis la fiche', () => {
    const onOuvrirEnquete = vi.fn();
    render(<CartelOeuvre oeuvre={oeuvre} onFermer={vi.fn()} referenceManquante onOuvrirEnquete={onOuvrirEnquete} />);
    expect(screen.getByText('Inventaire : ?')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir l’enquête' }));
    expect(onOuvrirEnquete).toHaveBeenCalledOnce();
  });
});

describe('<Joystick />', () => {
  afterEach(cleanup);

  it('donne une direction bornée, puis zéro au relâchement', () => {
    const onDirection = vi.fn();
    render(<Joystick onDirection={onDirection} />);
    const base = screen.getByTestId('joystick');
    // Sans taille (jsdom) : rien ne se passe.
    fireEvent.pointerDown(base, { pointerId: 1, clientX: 10, clientY: 10 });
    expect(onDirection).not.toHaveBeenCalled();

    vi.spyOn(base, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 100, height: 100 } as DOMRect);
    fireEvent.pointerDown(base, { pointerId: 1, clientX: 50, clientY: 0 });
    expect(onDirection).toHaveBeenLastCalledWith(0, -1);
    fireEvent.pointerMove(base, { pointerId: 1, clientX: 250, clientY: 50 }); // au-delà du bord : bornée
    expect(onDirection).toHaveBeenLastCalledWith(1, 0);
    fireEvent.pointerMove(base, { pointerId: 2, clientX: 0, clientY: 50 }); // autre doigt : ignoré
    expect(onDirection).toHaveBeenLastCalledWith(1, 0);
    fireEvent.pointerUp(base, { pointerId: 1 });
    expect(onDirection).toHaveBeenLastCalledWith(0, 0);
    fireEvent.pointerCancel(base, { pointerId: 1 });
  });
});

describe('modèles et données', () => {
  it('a une sculpture pour chaque œuvre, en au plus deux maillages', () => {
    const mats = creerMateriaux();
    for (const o of OEUVRES_LOUVRE) {
      expect(aUneSculpture(o.slug, SCULPTURES_LOUVRE)).toBe(true);
      const groupe = creerSculpture(o.slug, mats, SCULPTURES_LOUVRE);
      expect(groupe.children.length).toBeGreaterThanOrEqual(1);
      expect(groupe.children.length).toBeLessThanOrEqual(2);
    }
    expect(aUneSculpture('inconnue', SCULPTURES_LOUVRE)).toBe(false);
    expect(creerSculpture('inconnue', mats, SCULPTURES_LOUVRE).children).toHaveLength(1); // repli : un cube doré
    expect(fusionner([]).getAttribute('position')).toBeUndefined();
  });

  it('perce les murs aux portes, sans doublon', () => {
    const murs = segmentsMurs(PLAN_LOUVRE);
    const cles = murs.map((m) => [m.x0, m.z0, m.x1, m.z1].join(','));
    expect(new Set(cles).size).toBe(cles.length);
    // Aucun mur ne bouche une porte.
    for (const p of PLAN_LOUVRE.portes) {
      const cx = (p.rect.x0 + p.rect.x1) / 2;
      const cz = (p.rect.z0 + p.rect.z1) / 2;
      const bouche = murs.some(
        (m) => Math.min(m.x0, m.x1) - 0.2 <= cx && cx <= Math.max(m.x0, m.x1) + 0.2 && Math.min(m.z0, m.z1) - 0.2 <= cz && cz <= Math.max(m.z0, m.z1) + 0.2,
      );
      expect(bouche, p.zones.join('-')).toBe(false);
    }
  });

  it('connaît les musées visitables et précharge leur page', async () => {
    expect(cheminInterieur('louvre')).toBe('/musee/louvre');
    expect(cheminInterieur('metropolitan')).toBe('/musee/metropolitan');
    expect(cheminInterieur('masp')).toBe('/musee/masp');
    await expect(prechargerInterieur('/inconnu')).resolves.toBeUndefined();
    await expect(prechargerInterieur('/musee/louvre')).resolves.toBeTruthy();
    await expect(prechargerInterieur('/musee/metropolitan')).resolves.toBeTruthy();
    await expect(prechargerInterieur('/musee/musee-egyptien')).resolves.toBeTruthy();
    await expect(prechargerInterieur('/musee/musee-du-palais')).resolves.toBeTruthy();
    await expect(prechargerInterieur('/musee/masp')).resolves.toBeTruthy();
    await expect(prechargerPlanete()).resolves.toBeTruthy();
  });
});
