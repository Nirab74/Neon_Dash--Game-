import * as THREE from 'three';
import type { CharacterConfig } from '../types/game';

export interface CharacterTextureSet {
  faceMap: THREE.CanvasTexture;
  jacketMap: THREE.CanvasTexture;
  jacketBump: THREE.CanvasTexture;
  pantsMap: THREE.CanvasTexture;
  pantsBump: THREE.CanvasTexture;
  hairMap: THREE.CanvasTexture;
  hairBump: THREE.CanvasTexture;
  shoeMap: THREE.CanvasTexture;
  dispose: () => void;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function adjustHex(hex: string, delta: number): string {
  const [r, g, b] = hexToRgb(hex);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `rgb(${clamp(r + delta)}, ${clamp(g + delta)}, ${clamp(b + delta)})`;
}

function getCharacterEyeColor(id: string): string {
  switch (id) {
    case 'kai':
      return '#0ea5e9';
    case 'mira':
      return '#d97706';
    case 'dex':
      return '#15803d';
    case 'veya':
      return '#9333ea';
    case 'rohan':
      return '#4b2e21';
    case 'zara':
      return '#0d9488';
    case 'nirab-creator':
      return '#1d4ed8';
    default:
      return '#334155';
  }
}

function isFeminineStyle(id: string): boolean {
  return id === 'mira' || id === 'veya' || id === 'zara';
}

/**
 * Generates a realistic UV-aligned human face CanvasTexture mapped onto the
 * front hemisphere (u = 0.5, v ≈ 0.52) of the sculpted head SphereGeometry.
 */
function createFaceTexture(config: CharacterConfig): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const [sr, sg, sb] = hexToRgb(config.skinColor);
  const fem = isFeminineStyle(config.id);
  const eyeColor = getCharacterEyeColor(config.id);

  // Base warm skin fill
  ctx.fillStyle = config.skinColor;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle ambient occlusion around neck/back/temples
  const topShadow = ctx.createLinearGradient(0, 0, 0, 512);
  topShadow.addColorStop(0.0, 'rgba(20, 12, 10, 0.22)');
  topShadow.addColorStop(0.26, 'rgba(20, 12, 10, 0.0)');
  topShadow.addColorStop(0.75, 'rgba(20, 12, 10, 0.0)');
  topShadow.addColorStop(1.0, 'rgba(25, 14, 12, 0.28)');
  ctx.fillStyle = topShadow;
  ctx.fillRect(0, 0, 512, 512);

  // Note: On Three.js SphereGeometry with rotation.y = -Math.PI/2,
  // UV center u=0.5, v=0.5 maps directly to +Z front center of the face!
  const cx = 256;

  // Natural skin tonal warmth on cheeks & nose bridge
  const addBlush = (x: number, y: number, r: number, alpha: number) => {
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, `rgba(${Math.min(255, sr + 28)}, ${Math.max(0, sg - 18)}, ${Math.max(0, sb - 18)}, ${alpha})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  addBlush(cx - 56, 286, 44, fem ? 0.26 : 0.14);
  addBlush(cx + 56, 286, 44, fem ? 0.26 : 0.14);
  addBlush(cx, 272, 22, 0.14);

  // Forehead highlight & cheekbone light
  const addLight = (x: number, y: number, rx: number, ry: number, alpha: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, rx);
    g.addColorStop(0, `rgba(255, 245, 235, ${alpha})`);
    g.addColorStop(1, 'rgba(255, 245, 235, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  addLight(cx, 198, 56, 28, 0.18);
  addLight(cx, 258, 12, 34, 0.22); // nose bridge highlight
  addLight(cx - 48, 270, 22, 12, 0.14);
  addLight(cx + 48, 270, 22, 12, 0.14);
  addLight(cx, 354, 24, 14, 0.14); // chin highlight

  // Subtle jaw contour & eye socket shading
  const addShade = (x: number, y: number, r: number, alpha: number) => {
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, `rgba(${Math.max(0, sr - 62)}, ${Math.max(0, sg - 58)}, ${Math.max(0, sb - 48)}, ${alpha})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  addShade(cx - 38, 238, 30, 0.2);
  addShade(cx + 38, 238, 30, 0.2);
  addShade(cx - 66, 336, 48, 0.14);
  addShade(cx + 66, 336, 48, 0.14);

  // Subtle freckles for Mira
  if (config.id === 'mira') {
    ctx.fillStyle = 'rgba(110, 62, 38, 0.34)';
    [
      [-34, 278], [-42, 284], [-28, 286], [-48, 280],
      [34, 278], [42, 284], [28, 286], [48, 280],
    ].forEach(([fx, fy]) => {
      ctx.beginPath();
      ctx.arc(cx + fx, fy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Eyes (left & right symmetrically positioned)
  const drawEye = (ex: number, ey: number, side: -1 | 1) => {
    // Upper eyelid crease
    ctx.strokeStyle = `rgba(${Math.max(0, sr - 75)}, ${Math.max(0, sg - 70)}, ${Math.max(0, sb - 60)}, 0.65)`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(ex - 20, ey - 10);
    ctx.quadraticCurveTo(ex, ey - 19, ex + 20, ey - 10);
    ctx.stroke();

    // Almond sclera clipping mask
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ex - 18, ey + 1);
    ctx.quadraticCurveTo(ex, ey - 14, ex + 18, ey + 1);
    ctx.quadraticCurveTo(ex, ey + 11, ex - 18, ey + 1);
    ctx.closePath();
    const scGrad = ctx.createLinearGradient(ex, ey - 12, ex, ey + 10);
    scGrad.addColorStop(0, '#cbd5e1');
    scGrad.addColorStop(0.32, '#f8fafc');
    scGrad.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = scGrad;
    ctx.fill();
    ctx.clip();

    // Iris
    const irisR = 10.5;
    const irisGrad = ctx.createRadialGradient(ex, ey - 1, 2, ex, ey, irisR);
    irisGrad.addColorStop(0, '#0f172a');
    irisGrad.addColorStop(0.36, eyeColor);
    irisGrad.addColorStop(0.84, eyeColor);
    irisGrad.addColorStop(1, '#0b1120');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(ex, ey, irisR, 0, Math.PI * 2);
    ctx.fill();

    // Crisp iris radial fiber hints
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 0.8;
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(ex + Math.cos(ang) * 4.5, ey + Math.sin(ang) * 4.5);
      ctx.lineTo(ex + Math.cos(ang) * 9.2, ey + Math.sin(ang) * 9.2);
      ctx.stroke();
    }

    // Pupil
    ctx.fillStyle = '#050811';
    ctx.beginPath();
    ctx.arc(ex, ey, 4.6, 0, Math.PI * 2);
    ctx.fill();

    // Dual studio catchlights
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 3.6, ey - 3.8, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(ex + 3.2, ey + 2.8, 1.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Upper lash line (subtle winged lash for feminine styles)
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = fem ? 3.8 : 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - 18, ey + 1);
    ctx.quadraticCurveTo(ex, ey - 14, ex + 18, ey + 1);
    ctx.stroke();
    if (fem) {
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(ex + side * 17, ey + 0.5);
      ctx.lineTo(ex + side * 23, ey - 4);
      ctx.stroke();
    }

    // Soft lower lash hint
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.32)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(ex - 12, ey + 6);
    ctx.quadraticCurveTo(ex, ey + 10.5, ex + 12, ey + 6);
    ctx.stroke();
  };

  drawEye(cx - 38, 240, -1);
  drawEye(cx + 38, 240, 1);

  // Sculpted eyebrows matched to character hair color
  const drawBrow = (side: -1 | 1) => {
    ctx.strokeStyle = config.hairColor;
    ctx.lineWidth = fem ? 6.5 : 8.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const startX = cx + side * 17;
    const peakX = cx + side * 42;
    const endX = cx + side * 62;
    const baseY = fem ? 216 : 219;
    ctx.moveTo(startX, baseY + 2);
    ctx.quadraticCurveTo(peakX, baseY - (fem ? 10 : 5), endX, baseY + 2);
    ctx.stroke();
  };
  drawBrow(-1);
  drawBrow(1);

  // Subtle nose nostrils & underside shadow
  ctx.fillStyle = `rgba(${Math.max(0, sr - 75)}, ${Math.max(0, sg - 68)}, ${Math.max(0, sb - 58)}, 0.42)`;
  ctx.beginPath();
  ctx.ellipse(cx, 286, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(${Math.max(0, sr - 105)}, ${Math.max(0, sg - 92)}, ${Math.max(0, sb - 78)}, 0.68)`;
  ctx.beginPath();
  ctx.ellipse(cx - 8, 286, 4.5, 2.8, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx + 8, 286, 4.5, 2.8, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // Natural sculpted mouth / lips
  const mouthY = 321;
  const lipColor = fem
    ? `rgba(${Math.min(255, sr + 32)}, ${Math.max(0, sg - 52)}, ${Math.max(0, sb - 44)}, 0.85)`
    : `rgba(${Math.max(0, sr - 24)}, ${Math.max(0, sg - 58)}, ${Math.max(0, sb - 52)}, 0.72)`;
  // Upper lip
  ctx.fillStyle = lipColor;
  ctx.beginPath();
  ctx.moveTo(cx - 24, mouthY);
  ctx.quadraticCurveTo(cx - 9, mouthY - 7, cx, mouthY - 3);
  ctx.quadraticCurveTo(cx + 9, mouthY - 7, cx + 24, mouthY);
  ctx.quadraticCurveTo(cx, mouthY + 2, cx - 24, mouthY);
  ctx.fill();
  // Lower lip fuller tone
  ctx.fillStyle = `rgba(${Math.min(255, sr + 24)}, ${Math.max(0, sg - 44)}, ${Math.max(0, sb - 38)}, 0.82)`;
  ctx.beginPath();
  ctx.moveTo(cx - 22, mouthY + 1);
  ctx.quadraticCurveTo(cx, mouthY + 13, cx + 22, mouthY + 1);
  ctx.quadraticCurveTo(cx, mouthY + 5, cx - 22, mouthY + 1);
  ctx.fill();
  // Confident mouth line
  ctx.strokeStyle = `rgba(${Math.max(0, sr - 95)}, ${Math.max(0, sg - 85)}, ${Math.max(0, sb - 75)}, 0.85)`;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx - 25, mouthY + 0.5);
  ctx.quadraticCurveTo(cx, mouthY + (config.id === 'kai' || config.id === 'nirab-creator' ? 4.5 : 3.0), cx + 25, mouthY - 1.5);
  ctx.stroke();

  // Subtle Creator Edition facial cyber-silver cheek accent
  if (config.id === 'nirab-creator') {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 56, 265);
    ctx.lineTo(cx - 46, 272);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 56, 265);
    ctx.lineTo(cx + 46, 272);
    ctx.stroke();
  }

  // Light stubble shadow for Rohan / Dex
  if (config.id === 'rohan' || config.id === 'dex') {
    ctx.fillStyle = 'rgba(20, 18, 22, 0.08)';
    for (let i = 0; i < 180; i++) {
      const sx = cx + (Math.random() - 0.5) * 90;
      const sy = 310 + Math.random() * 52;
      ctx.fillRect(sx, sy, 1.5, 1.5);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates realistic woven streetwear jacket texture + matching linear bumpMap
 * with fabric folds, double stitching, ripstop weave, and zipper piping.
 */
function createJacketTextures(config: CharacterConfig): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = 256;
  b.height = 256;
  const bCtx = b.getContext('2d')!;

  ctx.fillStyle = config.jacketColor;
  ctx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);

  // Ripstop / twill fabric weave micro-pattern
  for (let y = 0; y < 256; y += 8) {
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fillRect(0, y, 256, 1);
    bCtx.fillStyle = '#929292';
    bCtx.fillRect(0, y, 256, 1);
  }
  for (let x = 0; x < 256; x += 8) {
    ctx.fillStyle = 'rgba(0,0,0,0.05)';
    ctx.fillRect(x, 0, 1, 256);
    bCtx.fillStyle = '#6e6e6e';
    bCtx.fillRect(x, 0, 1, 256);
  }

  // Soft natural cloth folds & panel shading
  for (let i = 0; i < 6; i++) {
    const fy = 26 + i * 38;
    const fg = ctx.createLinearGradient(0, fy, 0, fy + 18);
    fg.addColorStop(0, 'rgba(0,0,0,0)');
    fg.addColorStop(0.5, 'rgba(0,0,0,0.14)');
    fg.addColorStop(1, 'rgba(255,255,255,0.06)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, fy, 256, 18);

    const bg = bCtx.createLinearGradient(0, fy, 0, fy + 18);
    bg.addColorStop(0, '#808080');
    bg.addColorStop(0.5, '#555555');
    bg.addColorStop(1, '#a0a0a0');
    bCtx.fillStyle = bg;
    bCtx.fillRect(0, fy, 256, 18);
  }

  // Athletic panel seams & double stitching
  ctx.strokeStyle = adjustHex(config.jacketColor, -34);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 74);
  ctx.lineTo(256, 74);
  ctx.moveTo(0, 182);
  ctx.lineTo(256, 182);
  ctx.stroke();

  ctx.strokeStyle = config.jacketAccent;
  ctx.globalAlpha = config.isCreatorEdition ? 0.65 : 0.35;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(0, 78);
  ctx.lineTo(256, 78);
  ctx.moveTo(0, 178);
  ctx.lineTo(256, 178);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  // Creator Edition metallic carbon diagonal weave accent
  if (config.isCreatorEdition) {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 2;
    for (let i = -256; i < 512; i += 16) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 128, 256);
      ctx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;

  const bump = new THREE.CanvasTexture(b);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;

  return { map, bump };
}

/**
 * Generates denim / cargo athletic pants texture + linear bumpMap.
 */
function createPantsTextures(config: CharacterConfig): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = 256;
  b.height = 256;
  const bCtx = b.getContext('2d')!;

  ctx.fillStyle = config.pantsColor;
  ctx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);

  // Diagonal denim twill grain
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  bCtx.strokeStyle = '#969696';
  for (let i = -256; i < 512; i += 5) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(i, 0);
    bCtx.lineTo(i + 256, 256);
    bCtx.stroke();
  }

  // Knee articulation dart creases
  [64, 192].forEach((kx) => {
    const g = ctx.createLinearGradient(0, 118, 0, 148);
    g.addColorStop(0, 'rgba(255,255,255,0.05)');
    g.addColorStop(0.5, 'rgba(0,0,0,0.2)');
    g.addColorStop(1, 'rgba(255,255,255,0.04)');
    ctx.fillStyle = g;
    ctx.fillRect(kx - 42, 118, 84, 30);
    bCtx.fillStyle = '#5c5c5c';
    bCtx.fillRect(kx - 42, 128, 84, 8);
  });

  // Outer side seam stitch
  ctx.strokeStyle = adjustHex(config.pantsColor, 36);
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 256);
  ctx.stroke();
  ctx.setLineDash([]);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bump = new THREE.CanvasTexture(b);
  return { map, bump };
}

/**
 * Generates directional hair strand texture + bump map so hair catches silky highlights.
 */
function createHairTextures(config: CharacterConfig): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = 256;
  b.height = 256;
  const bCtx = b.getContext('2d')!;

  ctx.fillStyle = config.hairColor;
  ctx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, 256, 256);

  // Fine vertical hair strands with subtle tonal variance
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 256;
    const bright = Math.random() > 0.6;
    ctx.strokeStyle = bright
      ? 'rgba(255,255,255,0.09)'
      : 'rgba(0,0,0,0.24)';
    ctx.lineWidth = 1 + Math.random() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + (Math.random() - 0.5) * 8, 86, x + (Math.random() - 0.5) * 8, 172, x, 256);
    ctx.stroke();

    bCtx.strokeStyle = bright ? '#b5b5b5' : '#404040';
    bCtx.lineWidth = 1.2;
    bCtx.beginPath();
    bCtx.moveTo(x, 0);
    bCtx.lineTo(x, 256);
    bCtx.stroke();
  }

  // Subtle horizontal silky highlight sheen band
  const sheen = ctx.createLinearGradient(0, 72, 0, 126);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.12)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 72, 256, 54);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const bump = new THREE.CanvasTexture(b);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;

  return { map, bump };
}

/**
 * Generates athletic knit sneaker mesh texture with stitched overlay accents.
 */
function createShoeTexture(config: CharacterConfig): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = config.shoeColor;
  ctx.fillRect(0, 0, 256, 128);

  // Breathable mesh dots
  ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
  for (let y = 10; y < 118; y += 10) {
    for (let x = 10; x < 246; x += 10) {
      ctx.fillRect(x, y, 3, 3);
    }
  }

  // Dynamic racing side stripe
  ctx.fillStyle = config.shoeSoleColor;
  ctx.beginPath();
  ctx.moveTo(40, 110);
  ctx.lineTo(130, 42);
  ctx.lineTo(165, 42);
  ctx.lineTo(75, 110);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, 248, 120);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCharacterTextureSet(config: CharacterConfig): CharacterTextureSet {
  const faceMap = createFaceTexture(config);
  const jacket = createJacketTextures(config);
  const pants = createPantsTextures(config);
  const hair = createHairTextures(config);
  const shoeMap = createShoeTexture(config);

  const all = [
    faceMap,
    jacket.map,
    jacket.bump,
    pants.map,
    pants.bump,
    hair.map,
    hair.bump,
    shoeMap,
  ];

  return {
    faceMap,
    jacketMap: jacket.map,
    jacketBump: jacket.bump,
    pantsMap: pants.map,
    pantsBump: pants.bump,
    hairMap: hair.map,
    hairBump: hair.bump,
    shoeMap,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
