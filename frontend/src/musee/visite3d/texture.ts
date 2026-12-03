import * as THREE from 'three';

/** Coupe un texte en lignes d'au plus `max` caractères (sans couper les mots). */
export function couperTexte(texte: string, max: number): string[] {
  const lignes: string[] = [];
  let ligne = '';
  for (const mot of texte.split(/\s+/).filter(Boolean)) {
    if (ligne && ligne.length + 1 + mot.length > max) {
      lignes.push(ligne);
      ligne = mot;
    } else {
      ligne = ligne ? `${ligne} ${mot}` : mot;
    }
  }
  if (ligne) lignes.push(ligne);
  return lignes;
}

/** Couleur stable dérivée du slug (teinte HSL). */
export function couleurDepuisSlug(slug: string): string {
  let h = 0;
  for (const c of slug) h = (h * 31 + c.charCodeAt(0)) % 360;
  return `hsl(${h}, 55%, 38%)`;
}

/**
 * Toile d'un tableau sans image : fond coloré, titre et année.
 * Renvoie null si le navigateur ne sait pas dessiner (canvas 2D indisponible).
 */
export function textureTableau(slug: string, titre: string, annee: number | null): THREE.CanvasTexture | null {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = couleurDepuisSlug(slug);
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 40px system-ui, sans-serif';
  const lignes = couperTexte(titre, 20).slice(0, 4);
  const haut = canvas.height / 2 - ((lignes.length - 1) * 48) / 2 - 20;
  lignes.forEach((l, i) => ctx.fillText(l, canvas.width / 2, haut + i * 48));
  if (annee !== null) {
    ctx.font = '32px system-ui, sans-serif';
    ctx.fillText(String(annee), canvas.width / 2, canvas.height - 40);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
