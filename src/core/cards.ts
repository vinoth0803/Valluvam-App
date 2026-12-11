import * as THREE from 'three';

export type CardState = 'fall' | 'missed' | 'caught' | 'wrong' | 'fade';

export interface Card {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  text: string;
  w: number;
  h: number;
  x: number;
  y: number;
  state: CardState;
  t: number;
  phase: number;
}

export const CARD_H = 0.78;
const FONT = '700 68px "Baloo Thambi 2","Noto Sans Tamil",sans-serif';
const cache = new Map<string, { tex: THREE.CanvasTexture; aspect: number }>();

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** called between runs: drop cached word textures before they add up */
export function trimCardCache(keep = 60) {
  if (cache.size <= keep) return;
  cache.forEach(({ tex }) => tex.dispose());
  cache.clear();
}

/** Palm-leaf style word tile, drawn once per word and cached */
export function cardTexture(text: string) {
  const hit = cache.get(text);
  if (hit) return hit;
  const c = document.createElement('canvas');
  let ctx = c.getContext('2d')!;
  ctx.font = FONT;
  const w = Math.ceil(ctx.measureText(text).width) + 96,
    h = 150;
  c.width = w;
  c.height = h;
  ctx = c.getContext('2d')!;
  roundRect(ctx, 8, 16, w - 16, h - 24, 36);
  ctx.fillStyle = '#c98a2a';
  ctx.fill();
  roundRect(ctx, 8, 6, w - 16, h - 24, 36);
  const g = ctx.createLinearGradient(0, 6, 0, h - 18);
  g.addColorStop(0, '#fffdf5');
  g.addColorStop(1, '#ffefc9');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#d9a227';
  ctx.stroke();
  ctx.font = FONT;
  ctx.fillStyle = '#4a2c12';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 - 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const entry = { tex, aspect: w / h };
  cache.set(text, entry);
  return entry;
}

export function createCard(scene: THREE.Scene, text: string, x: number, y: number, maxW: number): Card {
  const { tex, aspect } = cardTexture(text);
  let w = CARD_H * aspect,
    h = CARD_H;
  if (w > maxW) {
    h *= maxW / w;
    w = maxW;
  }
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }),
  );
  mesh.position.set(x, y, 1);
  scene.add(mesh);
  return { mesh, text, w, h, x, y, state: 'fall', t: 0, phase: Math.random() * 6 };
}

export function disposeCard(scene: THREE.Scene, c: Card) {
  scene.remove(c.mesh);
  c.mesh.geometry.dispose();
  c.mesh.material.dispose(); // texture stays cached for reuse
}
