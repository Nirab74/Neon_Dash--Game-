import * as THREE from 'three';
import { GAME_TAGLINE, GAME_TITLE, SIGNATURE_LOGO_TEXT } from '../data/catalog';

export interface ProceduralTexturePack {
  trackBed: THREE.CanvasTexture;
  hazardStripe: THREE.CanvasTexture;
  buildingFacades: THREE.CanvasTexture[];
  graffitiWall: THREE.CanvasTexture;
  billboards: THREE.CanvasTexture[];
  trainSideCyan: THREE.CanvasTexture;
  trainSideAmber: THREE.CanvasTexture;
  trainSideRose: THREE.CanvasTexture;
  tunnelConcrete: THREE.CanvasTexture;
  signatureEmblem: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  skyGradient: THREE.CanvasTexture;
  dispose: () => void;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAniso: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = Math.min(8, maxAniso);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function createTrackBedTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Dark cool gravel ballast base
  ctx.fillStyle = '#181e30';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle ballast pebbles
  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const s = 1 + Math.random() * 3;
    const v = 26 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${v}, ${v + 5}, ${v + 16})`;
    ctx.fillRect(x, y, s, s);
  }

  // Three track lanes sleepers (3 equal bands across X)
  const laneCenters = [86, 256, 426];
  laneCenters.forEach((cx) => {
    // Darker groove beneath rails
    ctx.fillStyle = 'rgba(8, 12, 22, 0.55)';
    ctx.fillRect(cx - 58, 0, 116, 512);

    // Concrete / weathered wood sleepers
    for (let y = 10; y < 512; y += 44) {
      ctx.fillStyle = '#2c3448';
      ctx.fillRect(cx - 56, y, 112, 16);
      ctx.fillStyle = '#3b455e';
      ctx.fillRect(cx - 54, y + 2, 108, 4);
      // Tie bolts
      ctx.fillStyle = '#64748b';
      ctx.fillRect(cx - 38, y + 5, 6, 6);
      ctx.fillRect(cx + 32, y + 5, 6, 6);
    }

    // Dual steel rails
    ctx.fillStyle = '#6b7a94';
    ctx.fillRect(cx - 40, 0, 8, 512);
    ctx.fillRect(cx + 32, 0, 8, 512);
    // Rail specular highlight
    ctx.fillStyle = '#b4c6e0';
    ctx.fillRect(cx - 38, 0, 3, 512);
    ctx.fillRect(cx + 34, 0, 3, 512);
  });

  // Lane divider curb lines (subtle glowing neon edge guides)
  [171, 341].forEach((lx) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(lx - 5, 0, 10, 512);
    ctx.fillStyle = 'rgba(34, 211, 238, 0.25)';
    for (let y = 0; y < 512; y += 64) {
      ctx.fillRect(lx - 1.5, y, 3, 36);
    }
  });

  // Outer platform edge safety stripes
  ctx.fillStyle = '#f59e0b';
  for (let y = 0; y < 512; y += 32) {
    ctx.fillRect(4, y, 7, 18);
    ctx.fillRect(501, y, 7, 18);
  }

  return finalizeTexture(c, maxAniso, 1, 1);
}

function createHazardTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#f59e0b';
  for (let i = -128; i < 384; i += 48) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 24, 0);
    ctx.lineTo(i - 24, 128);
    ctx.lineTo(i - 48, 128);
    ctx.closePath();
    ctx.fill();
  }
  // Subtle crisp top/bottom cyan trim
  ctx.fillStyle = '#22d3ee';
  ctx.fillRect(0, 0, 256, 8);
  ctx.fillRect(0, 120, 256, 8);
  return finalizeTexture(c, maxAniso);
}

function createBuildingFacade(
  base: string,
  trim: string,
  litColors: string[],
  maxAniso: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle horizontal concrete bands
  ctx.fillStyle = trim;
  for (let y = 0; y < 512; y += 32) {
    ctx.fillRect(0, y, 256, 3);
  }

  // Grid of illuminated apartment/office windows
  for (let row = 0; row < 15; row++) {
    for (let col = 0; col < 6; col++) {
      const wx = 14 + col * 39;
      const wy = 16 + row * 33;
      const litChance = Math.random();
      if (litChance > 0.36) {
        const color = litColors[Math.floor(Math.random() * litColors.length)];
        ctx.fillStyle = color;
        ctx.fillRect(wx, wy, 26, 20);
        // Subtle window sill glow
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(wx, wy, 26, 3);
      } else {
        ctx.fillStyle = 'rgba(8, 12, 24, 0.72)';
        ctx.fillRect(wx, wy, 26, 20);
      }
    }
  }

  return finalizeTexture(c, maxAniso);
}

function createGraffitiWallTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 384;
  const ctx = c.getContext('2d')!;

  // Clean obsidian panel backing with subtle architectural sheen for maximum tunnel legibility
  const bg = ctx.createLinearGradient(0, 0, 1024, 384);
  bg.addColorStop(0, '#070c1a');
  bg.addColorStop(0.5, '#0f1930');
  bg.addColorStop(1, '#070c1a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 384);

  // Subtle horizontal brushed-metal texture lines
  ctx.fillStyle = 'rgba(148, 163, 184, 0.045)';
  for (let y = 0; y < 384; y += 6) {
    ctx.fillRect(0, y, 1024, 2);
  }

  // Subtle centered electric-blue backlight wash (keeps letters ultra-readable without glare)
  const halo = ctx.createRadialGradient(512, 192, 40, 512, 192, 470);
  halo.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
  halo.addColorStop(0.6, 'rgba(14, 165, 233, 0.08)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 1024, 384);

  // Outer sleek metallic frame with chamfered corner accents
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 988, 348);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(28, 28, 968, 5);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(28, 351, 968, 4);

  // Crisp left/right chevron accents
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(48, 152, 6, 80);
  ctx.fillRect(970, 152, 6, 80);

  // Centered, dead-level typography (zero tilt — crisp at grazing runner angles!)
  ctx.save();
  ctx.translate(512, 192);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Subtle kicker above signature
  ctx.font = '700 22px "Oxanium", sans-serif';
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText('NEON DASH   ·   OFFICIAL DEVELOPER SIGNATURE', 0, -90);

  // Hairline divider rule
  const rule = ctx.createLinearGradient(-340, 0, 340, 0);
  rule.addColorStop(0, 'rgba(56, 189, 248, 0)');
  rule.addColorStop(0.5, 'rgba(56, 189, 248, 0.85)');
  rule.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = rule;
  ctx.fillRect(-340, -64, 680, 3);

  // Primary signature logo: NIRAB DEBNATH (extra bold, high contrast, crisp letter spacing)
  ctx.font = '800 96px "Oxanium", "Arial Black", sans-serif';
  const ctxWithSpacing = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  if ('letterSpacing' in ctxWithSpacing) {
    ctxWithSpacing.letterSpacing = '4px';
  }

  // Deep shadow outline for separation from wall
  ctx.lineWidth = 14;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#020617';
  ctx.strokeText(SIGNATURE_LOGO_TEXT, 0, 2);

  // Controlled electric-blue neon edge glow
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 22;
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#38bdf8';
  ctx.strokeText(SIGNATURE_LOGO_TEXT, 0, 2);

  // Crisp bright brushed metallic silver → ice blue fill
  const tg = ctx.createLinearGradient(0, -48, 0, 52);
  tg.addColorStop(0, '#ffffff');
  tg.addColorStop(0.46, '#e2e8f0');
  tg.addColorStop(0.68, '#7dd3fc');
  tg.addColorStop(1, '#f1f5f9');
  ctx.fillStyle = tg;
  ctx.fillText(SIGNATURE_LOGO_TEXT, 0, 2);
  ctx.shadowBlur = 0;

  // Lower metallic accent bar
  ctx.fillStyle = rule;
  ctx.fillRect(-340, 68, 680, 3);

  // Official developer attribution & tagline
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#f1f5f9';
  ctx.fillText(`Created and Developed by Nirab Debnath  ·  ${GAME_TAGLINE}`, 0, 108);

  ctx.restore();

  return finalizeTexture(c, maxAniso);
}

function createBillboardTexture(
  headline: string,
  sub: string,
  accentA: string,
  accentB: string,
  maxAniso: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 512, 256);
  g.addColorStop(0, '#0c1328');
  g.addColorStop(1, '#1a1738');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  // Diagonal neon accent bar
  ctx.fillStyle = accentA;
  ctx.globalAlpha = 0.2;
  ctx.beginPath();
  ctx.moveTo(320, 0);
  ctx.lineTo(512, 0);
  ctx.lineTo(420, 256);
  ctx.lineTo(240, 256);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // Crisp glowing border frame
  ctx.strokeStyle = accentA;
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 488, 232);

  // Headline
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = accentA;
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#f8fafc';
  ctx.font = headline.length > 11 ? '800 44px "Oxanium", sans-serif' : '800 60px "Oxanium", sans-serif';
  ctx.fillText(headline, 256, 108);
  ctx.shadowBlur = 0;

  // Subline
  ctx.fillStyle = accentB;
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(sub, 256, 178);

  return finalizeTexture(c, maxAniso);
}

function createTrainSideTexture(
  bodyHex: string,
  stripeHex: string,
  windowGlow: string,
  maxAniso: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = bodyHex;
  ctx.fillRect(0, 0, 512, 256);

  // Metallic lower skirt panel
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 198, 512, 58);

  // Racing livery stripes
  ctx.fillStyle = stripeHex;
  ctx.fillRect(0, 160, 512, 22);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 152, 512, 5);

  // Doors
  for (const dx of [96, 384]) {
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.strokeRect(dx, 46, 56, 160);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(dx + 6, 62, 44, 62);
    ctx.fillStyle = windowGlow;
    ctx.globalAlpha = 0.6;
    ctx.fillRect(dx + 10, 66, 36, 54);
    ctx.globalAlpha = 1;
  }

  // Passenger windows
  for (const wx of [18, 178, 246, 314, 456]) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(wx, 56, 54, 72);
    ctx.fillStyle = windowGlow;
    ctx.fillRect(wx + 4, 60, 46, 64);
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(wx + 4, 60, 46, 10);
  }

  // Roof vent line
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 512, 22);

  return finalizeTexture(c, maxAniso);
}

function createTunnelConcreteTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#243049';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle vertical luminance gradient (brighter mid-height bounce light, grounded lower plinth)
  const vg = ctx.createLinearGradient(0, 0, 0, 256);
  vg.addColorStop(0, '#1e2940');
  vg.addColorStop(0.55, '#2b3a58');
  vg.addColorStop(1, '#1c2438');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 520; i++) {
    const v = 38 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgb(${v}, ${v + 10}, ${v + 24})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }

  // Concrete panel seams
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 124, 124);
  ctx.strokeRect(130, 2, 124, 124);
  ctx.strokeRect(2, 130, 124, 124);
  ctx.strokeRect(130, 130, 124, 124);

  // Upper cool-blue reflective safety band
  ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
  ctx.fillRect(0, 56, 256, 5);

  // Mid-wall bright cyan speed-reference guide stripe
  ctx.fillStyle = 'rgba(34, 211, 238, 0.85)';
  ctx.fillRect(0, 174, 256, 8);

  // Lower subtle amber hazard plinth line
  ctx.fillStyle = 'rgba(245, 158, 11, 0.6)';
  ctx.fillRect(0, 236, 256, 5);

  return finalizeTexture(c, maxAniso, 1, 1);
}

function createSignatureEmblemTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 120);
  g.addColorStop(0, '#162038');
  g.addColorStop(1, '#060a14');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(128, 128, 118, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(128, 128, 94, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 56px "Oxanium", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ND', 128, 108);

  ctx.fillStyle = '#7dd3fc';
  ctx.font = '700 18px "Oxanium", sans-serif';
  ctx.fillText('NIRAB DEBNATH', 128, 162);

  return finalizeTexture(c, maxAniso);
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  g.addColorStop(0, 'rgba(2, 6, 23, 0.72)');
  g.addColorStop(0.55, 'rgba(2, 6, 23, 0.35)');
  g.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createSkyGradientTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  // Vibrant twilight dusk sky so tracks, trains, and coins pop sharply
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, '#070a1c');
  g.addColorStop(0.35, '#13183c');
  g.addColorStop(0.62, '#2d1c4e');
  g.addColorStop(0.8, '#5a265a');
  g.addColorStop(0.92, '#b0485e');
  g.addColorStop(1.0, '#2a2248');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTexturePack(renderer: THREE.WebGLRenderer): ProceduralTexturePack {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const trackBed = createTrackBedTexture(maxAniso);
  const hazardStripe = createHazardTexture(maxAniso);
  const buildingFacades = [
    createBuildingFacade('#172036', '#25314d', ['#38bdf8', '#fde68a', '#bae6fd'], maxAniso),
    createBuildingFacade('#1f1a38', '#312954', ['#fb7185', '#fde047', '#c4b5fd'], maxAniso),
    createBuildingFacade('#122533', '#1e3a4d', ['#5eead4', '#fbbf24', '#e0f2fe'], maxAniso),
    createBuildingFacade('#241c30', '#382a4a', ['#f59e0b', '#67e8f9', '#f9a8d4'], maxAniso),
  ];
  const graffitiWall = createGraffitiWallTexture(maxAniso);
  const billboards = [
    createBillboardTexture(GAME_TITLE, GAME_TAGLINE, '#22d3ee', '#fbbf24', maxAniso),
    createBillboardTexture(SIGNATURE_LOGO_TEXT, 'CREATOR SIGNATURE', '#f59e0b', '#67e8f9', maxAniso),
    createBillboardTexture('EXPRESS LINE', 'MIND THE RAILS', '#f43f5e', '#fde68a', maxAniso),
    createBillboardTexture('HYPER RUN', 'GRAB THE JETPACK', '#10b981', '#a7f3d0', maxAniso),
  ];
  const trainSideCyan = createTrainSideTexture('#1d3557', '#22d3ee', '#fef08a', maxAniso);
  const trainSideAmber = createTrainSideTexture('#312e81', '#f59e0b', '#bae6fd', maxAniso);
  const trainSideRose = createTrainSideTexture('#2d1b36', '#f43f5e', '#fde68a', maxAniso);
  const tunnelConcrete = createTunnelConcreteTexture(maxAniso);
  const signatureEmblem = createSignatureEmblemTexture(maxAniso);
  const contactShadow = createContactShadowTexture();
  const skyGradient = createSkyGradientTexture();

  const all: THREE.Texture[] = [
    trackBed,
    hazardStripe,
    ...buildingFacades,
    graffitiWall,
    ...billboards,
    trainSideCyan,
    trainSideAmber,
    trainSideRose,
    tunnelConcrete,
    signatureEmblem,
    contactShadow,
    skyGradient,
  ];

  return {
    trackBed,
    hazardStripe,
    buildingFacades,
    graffitiWall,
    billboards,
    trainSideCyan,
    trainSideAmber,
    trainSideRose,
    tunnelConcrete,
    signatureEmblem,
    contactShadow,
    skyGradient,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
