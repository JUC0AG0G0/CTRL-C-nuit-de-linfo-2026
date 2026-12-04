import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DELAI_VEILLE_MS, useVeille } from './useVeille';

describe('useVeille', () => {
  const reprendreRotation = vi.fn();
  const montrerMessage = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();
    reprendreRotation.mockReset();
    montrerMessage.mockReset();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('relance la rotation après 30 s, puis le message 30 s plus tard', () => {
    renderHook(() => useVeille(true, { reprendreRotation, montrerMessage }));
    vi.advanceTimersByTime(DELAI_VEILLE_MS - 1);
    expect(reprendreRotation).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(reprendreRotation).toHaveBeenCalledOnce();
    expect(montrerMessage).not.toHaveBeenCalled();
    vi.advanceTimersByTime(DELAI_VEILLE_MS);
    expect(montrerMessage).toHaveBeenCalledOnce();
  });

  it('remet le compte à zéro à chaque geste', () => {
    renderHook(() => useVeille(true, { reprendreRotation, montrerMessage }));
    vi.advanceTimersByTime(DELAI_VEILLE_MS - 1000);
    window.dispatchEvent(new Event('pointerdown'));
    vi.advanceTimersByTime(DELAI_VEILLE_MS - 1);
    expect(reprendreRotation).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(reprendreRotation).toHaveBeenCalledOnce();
  });

  it('ne fait rien quand une fiche est ouverte, ni après démontage', () => {
    const { rerender, unmount } = renderHook(({ active }) => useVeille(active, { reprendreRotation, montrerMessage }), {
      initialProps: { active: false },
    });
    vi.advanceTimersByTime(3 * DELAI_VEILLE_MS);
    expect(reprendreRotation).not.toHaveBeenCalled();

    rerender({ active: true });
    unmount();
    vi.advanceTimersByTime(3 * DELAI_VEILLE_MS);
    window.dispatchEvent(new Event('keydown'));
    expect(reprendreRotation).not.toHaveBeenCalled();
    expect(montrerMessage).not.toHaveBeenCalled();
  });
});
