import { afterEach, describe, expect, it, vi } from 'vitest';
import { webglDisponible } from './webgl';

describe('webglDisponible', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('détecte un contexte WebGL', () => {
    vi.stubGlobal('WebGLRenderingContext', function WebGL() {});
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as never);
    expect(webglDisponible()).toBe(true);
  });

  it('renvoie faux sans WebGL ou en cas d’erreur', () => {
    vi.stubGlobal('WebGLRenderingContext', undefined);
    expect(webglDisponible()).toBe(false);
    vi.spyOn(document, 'createElement').mockImplementation(() => {
      throw new Error('bloqué');
    });
    expect(webglDisponible()).toBe(false);
  });
});
