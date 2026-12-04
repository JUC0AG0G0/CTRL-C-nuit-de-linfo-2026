/** Vrai si le navigateur peut créer un contexte WebGL (sans charger le code de la planète). */
export function webglDisponible(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
}
