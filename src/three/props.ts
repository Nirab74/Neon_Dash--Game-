import * as THREE from 'three';
import type { PowerUpType } from '../types/game';
import type { ProceduralTexturePack } from './textures';

export interface SharedPropResources {
  coinGeo: THREE.CylinderGeometry;
  coinMat: THREE.MeshStandardMaterial;
  rareGeo: THREE.OctahedronGeometry;
  rareMat: THREE.MeshStandardMaterial;
  sigRingGeo: THREE.TorusGeometry;
  sigRingMat: THREE.MeshStandardMaterial;
  sigDiscGeo: THREE.CylinderGeometry;
  sigDiscMat: THREE.MeshStandardMaterial;
  powerUpMats: Record<PowerUpType, THREE.MeshStandardMaterial>;
  powerUpHaloMat: THREE.MeshBasicMaterial;
  darkSteelMat: THREE.MeshStandardMaterial;
  concreteMat: THREE.MeshStandardMaterial;
  hazardMat: THREE.MeshStandardMaterial;
  neonCyanMat: THREE.MeshStandardMaterial;
  neonAmberMat: THREE.MeshStandardMaterial;
  neonRoseMat: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshBasicMaterial;
  tailLightMat: THREE.MeshBasicMaterial;
  buildingMats: THREE.MeshStandardMaterial[];
  billboardMats: THREE.MeshStandardMaterial[];
  trainSideMats: THREE.MeshStandardMaterial[];
  tunnelMat: THREE.MeshStandardMaterial;
  tunnelCeilingMat: THREE.MeshStandardMaterial;
  tunnelLightMat: THREE.MeshBasicMaterial;
  graffitiMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

// Shared clearance constants consumed by GameEngine for exact camera obstruction handling
export const TUNNEL_INNER_HALF_WIDTH = 5.25;
export const TUNNEL_INNER_HEIGHT = 9.4;
export const BRIDGE_INNER_HEIGHT = 8.0;

export function createSharedPropResources(textures: ProceduralTexturePack): SharedPropResources {
  const coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.12, 16);
  coinGeo.rotateX(Math.PI / 2);
  const coinMat = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    emissive: '#d97706',
    emissiveIntensity: 0.45,
    metalness: 0.88,
    roughness: 0.22,
  });

  const rareGeo = new THREE.OctahedronGeometry(0.54, 0);
  const rareMat = new THREE.MeshStandardMaterial({
    color: '#c084fc',
    emissive: '#a855f7',
    emissiveIntensity: 0.85,
    metalness: 0.75,
    roughness: 0.15,
  });

  const sigRingGeo = new THREE.TorusGeometry(0.76, 0.065, 8, 24);
  const sigRingMat = new THREE.MeshStandardMaterial({
    color: '#22d3ee',
    emissive: '#22d3ee',
    emissiveIntensity: 1.15,
    metalness: 0.8,
    roughness: 0.15,
  });
  const sigDiscGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.14, 20);
  sigDiscGeo.rotateX(Math.PI / 2);
  const sigDiscMat = new THREE.MeshStandardMaterial({
    map: textures.signatureEmblem,
    emissive: '#f59e0b',
    emissiveMap: textures.signatureEmblem,
    emissiveIntensity: 0.5,
    metalness: 0.65,
    roughness: 0.25,
  });

  const makePowerMat = (color: string) =>
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.8,
      metalness: 0.65,
      roughness: 0.22,
    });

  const powerUpMats: Record<PowerUpType, THREE.MeshStandardMaterial> = {
    magnet: makePowerMat('#f43f5e'),
    jetpack: makePowerMat('#f59e0b'),
    shield: makePowerMat('#22d3ee'),
    multiplier: makePowerMat('#a78bfa'),
    boost: makePowerMat('#10b981'),
  };

  const powerUpHaloMat = new THREE.MeshBasicMaterial({
    color: '#f8fafc',
    transparent: true,
    opacity: 0.55,
    wireframe: true,
  });

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.38,
    metalness: 0.78,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    roughness: 0.85,
    metalness: 0.08,
  });
  const hazardMat = new THREE.MeshStandardMaterial({
    map: textures.hazardStripe,
    roughness: 0.55,
    metalness: 0.15,
    emissive: '#f59e0b',
    emissiveIntensity: 0.18,
  });
  const neonCyanMat = new THREE.MeshStandardMaterial({
    color: '#22d3ee',
    emissive: '#22d3ee',
    emissiveIntensity: 1.25,
    roughness: 0.2,
    metalness: 0.3,
  });
  const neonAmberMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    emissive: '#f59e0b',
    emissiveIntensity: 1.2,
    roughness: 0.2,
    metalness: 0.3,
  });
  const neonRoseMat = new THREE.MeshStandardMaterial({
    color: '#f43f5e',
    emissive: '#f43f5e',
    emissiveIntensity: 1.2,
    roughness: 0.2,
    metalness: 0.3,
  });
  const headlightMat = new THREE.MeshBasicMaterial({ color: '#fef9c3' });
  const tailLightMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });

  const buildingMats = textures.buildingFacades.map(
    (map) =>
      new THREE.MeshStandardMaterial({
        map,
        emissiveMap: map,
        emissive: '#94a3b8',
        emissiveIntensity: 0.52,
        roughness: 0.75,
        metalness: 0.15,
      })
  );

  const billboardMats = textures.billboards.map(
    (map) =>
      new THREE.MeshStandardMaterial({
        map,
        emissiveMap: map,
        emissive: '#ffffff',
        emissiveIntensity: 0.72,
        roughness: 0.3,
        metalness: 0.2,
      })
  );

  const trainSideMats = [
    textures.trainSideCyan,
    textures.trainSideAmber,
    textures.trainSideRose,
  ].map(
    (map) =>
      new THREE.MeshStandardMaterial({
        map,
        emissiveMap: map,
        emissive: '#64748b',
        emissiveIntensity: 0.35,
        roughness: 0.35,
        metalness: 0.55,
      })
  );

  const tunnelMat = new THREE.MeshStandardMaterial({
    map: textures.tunnelConcrete,
    emissiveMap: textures.tunnelConcrete,
    emissive: '#3b527a',
    emissiveIntensity: 0.48,
    roughness: 0.72,
    metalness: 0.12,
  });

  const tunnelCeilingMat = new THREE.MeshStandardMaterial({
    color: '#25324a',
    emissive: '#1e3a5f',
    emissiveIntensity: 0.38,
    roughness: 0.68,
    metalness: 0.25,
  });

  const tunnelLightMat = new THREE.MeshBasicMaterial({
    color: '#e0f2fe',
  });

  const graffitiMat = new THREE.MeshStandardMaterial({
    map: textures.graffitiWall,
    emissiveMap: textures.graffitiWall,
    emissive: '#e0f2fe',
    emissiveIntensity: 1.05,
    roughness: 0.35,
    metalness: 0.12,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const geos = [coinGeo, rareGeo, sigRingGeo, sigDiscGeo];
  const mats: THREE.Material[] = [
    coinMat,
    rareMat,
    sigRingMat,
    sigDiscMat,
    ...Object.values(powerUpMats),
    powerUpHaloMat,
    darkSteelMat,
    concreteMat,
    hazardMat,
    neonCyanMat,
    neonAmberMat,
    neonRoseMat,
    headlightMat,
    tailLightMat,
    ...buildingMats,
    ...billboardMats,
    ...trainSideMats,
    tunnelMat,
    tunnelCeilingMat,
    tunnelLightMat,
    graffitiMat,
  ];

  return {
    coinGeo,
    coinMat,
    rareGeo,
    rareMat,
    sigRingGeo,
    sigRingMat,
    sigDiscGeo,
    sigDiscMat,
    powerUpMats,
    powerUpHaloMat,
    darkSteelMat,
    concreteMat,
    hazardMat,
    neonCyanMat,
    neonAmberMat,
    neonRoseMat,
    headlightMat,
    tailLightMat,
    buildingMats,
    billboardMats,
    trainSideMats,
    tunnelMat,
    tunnelCeilingMat,
    tunnelLightMat,
    graffitiMat,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

/**
 * Low construction barrier — player jumps over it.
 * Grounded at y=0, height=1.22m, width=2.2m.
 */
export function buildLowBarrier(res: SharedPropResources): THREE.Group {
  const g = new THREE.Group();
  const legGeo = new THREE.BoxGeometry(0.18, 1.18, 0.24);
  const legL = new THREE.Mesh(legGeo, res.darkSteelMat);
  legL.position.set(-0.92, 0.59, 0);
  legL.castShadow = true;
  g.add(legL);
  const legR = legL.clone();
  legR.position.x = 0.92;
  g.add(legR);

  const plank = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.52, 0.26), res.hazardMat);
  plank.position.set(0, 0.88, 0);
  plank.castShadow = true;
  g.add(plank);

  const topRail = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.1, 0.3), res.neonAmberMat);
  topRail.position.set(0, 1.18, 0);
  g.add(topRail);

  const beaconL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.18), res.neonRoseMat);
  beaconL.position.set(-0.92, 1.3, 0);
  g.add(beaconL);
  const beaconR = beaconL.clone();
  beaconR.position.x = 0.92;
  g.add(beaconR);

  return g;
}

/**
 * Overhead gantry barrier — player slides underneath.
 * Bottom clearance = 1.25m, top = 3.1m.
 */
export function buildOverheadGate(res: SharedPropResources): THREE.Group {
  const g = new THREE.Group();
  const poleGeo = new THREE.BoxGeometry(0.2, 3.05, 0.22);
  const poleL = new THREE.Mesh(poleGeo, res.darkSteelMat);
  poleL.position.set(-1.12, 1.525, 0);
  poleL.castShadow = true;
  g.add(poleL);
  const poleR = poleL.clone();
  poleR.position.x = 1.12;
  g.add(poleR);

  const beam = new THREE.Mesh(new THREE.BoxGeometry(2.44, 1.22, 0.34), res.hazardMat);
  beam.position.set(0, 2.02, 0);
  beam.castShadow = true;
  g.add(beam);

  const lowerNeon = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.12, 0.38), res.neonCyanMat);
  lowerNeon.position.set(0, 1.38, 0);
  g.add(lowerNeon);

  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 0.36), res.darkSteelMat);
  topTrim.position.set(0, 2.68, 0);
  g.add(topTrim);

  return g;
}

/**
 * Solid urban roadblock — must switch lanes around.
 */
export function buildRoadblock(res: SharedPropResources): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.26, 1.45, 0.95), res.concreteMat);
  base.position.set(0, 0.725, 0);
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.9, 0.68), res.hazardMat);
  cap.position.set(0, 1.88, 0);
  cap.castShadow = true;
  g.add(cap);

  const strip = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.12, 1.0), res.neonRoseMat);
  strip.position.set(0, 2.38, 0);
  g.add(strip);

  return g;
}

/**
 * Sleek composite metro train car (length = 14m, height = 3.2m, width = 2.25m).
 * Optionally includes a front sloped ramp so the player can run onto the roof!
 */
export function buildTrain(
  res: SharedPropResources,
  variantIndex: number,
  withRamp: boolean,
  isMoving: boolean
): THREE.Group {
  const g = new THREE.Group();
  const sideMat = res.trainSideMats[variantIndex % res.trainSideMats.length];
  const length = 14;
  const height = 2.95;
  const width = 2.22;

  // Main body using side textures on left/right, dark steel elsewhere
  const bodyGeo = new THREE.BoxGeometry(width, height, length);
  const bodyMats = [
    sideMat,
    sideMat,
    res.darkSteelMat,
    res.darkSteelMat,
    res.darkSteelMat,
    res.darkSteelMat,
  ];
  const body = new THREE.Mesh(bodyGeo, bodyMats);
  body.position.set(0, height / 2 + 0.25, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Roof deck & AC pods
  const roof = new THREE.Mesh(new THREE.BoxGeometry(width - 0.12, 0.18, length - 0.2), res.concreteMat);
  roof.position.set(0, 3.24, 0);
  roof.receiveShadow = true;
  g.add(roof);

  for (const rz of [-3.8, 0, 3.8]) {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.12, 1.8), res.darkSteelMat);
    pod.position.set(0, 3.32, rz);
    g.add(pod);
  }

  // Front nose & headlights (facing +Z towards the player!)
  const accentMat = isMoving ? res.neonRoseMat : variantIndex % 2 === 0 ? res.neonCyanMat : res.neonAmberMat;
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.88, 0.1), accentMat);
  windshield.position.set(0, 2.22, length / 2 + 0.04);
  g.add(windshield);

  const hlGeo = new THREE.BoxGeometry(0.38, 0.22, 0.12);
  const hlL = new THREE.Mesh(hlGeo, isMoving ? res.headlightMat : res.tailLightMat);
  hlL.position.set(-0.68, 1.15, length / 2 + 0.05);
  g.add(hlL);
  const hlR = hlL.clone();
  hlR.position.x = 0.68;
  g.add(hlR);

  // Glowing headlight beams on moving express trains for clear early readability
  if (isMoving) {
    const beamGeo = new THREE.ConeGeometry(1.25, 6.5, 10, 1, true);
    beamGeo.rotateX(Math.PI / 2);
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#fef08a',
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(0, 1.1, length / 2 + 3.2);
    g.add(beam);
  }

  // Front neon bumper bar
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.2, 0.2), accentMat);
  bumper.position.set(0, 0.62, length / 2 + 0.08);
  g.add(bumper);

  // Rear face strip
  const rearStrip = new THREE.Mesh(new THREE.BoxGeometry(width, 0.18, 0.12), accentMat);
  rearStrip.position.set(0, 2.95, -length / 2 - 0.04);
  g.add(rearStrip);

  // Optional walkable front ramp (extends from z = +7 to z = +12.5)
  if (withRamp) {
    const rampLen = 5.6;
    const rampH = 3.2;
    const slope = Math.hypot(rampLen, rampH);
    const rampAngle = Math.atan2(rampH, rampLen);
    const rampDeck = new THREE.Mesh(new THREE.BoxGeometry(width - 0.08, 0.22, slope), res.hazardMat);
    rampDeck.position.set(0, rampH / 2 - 0.06, length / 2 + rampLen / 2 - 0.1);
    rampDeck.rotation.x = rampAngle;
    rampDeck.receiveShadow = true;
    rampDeck.castShadow = true;
    g.add(rampDeck);

    // Side rails along the ramp
    [-1.02, 1.02].forEach((rx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, slope), res.neonCyanMat);
      rail.position.set(rx, rampH / 2 + 0.12, length / 2 + rampLen / 2 - 0.1);
      rail.rotation.x = rampAngle;
      g.add(rail);
    });
  }

  return g;
}

export function buildPowerUpMesh(res: SharedPropResources, type: PowerUpType): THREE.Group {
  const g = new THREE.Group();
  const mat = res.powerUpMats[type];

  let core: THREE.Object3D;
  if (type === 'magnet') {
    const horse = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.14, 8, 16, Math.PI * 1.2), mat);
    horse.rotation.z = -Math.PI * 0.1;
    core = horse;
  } else if (type === 'jetpack') {
    const pair = new THREE.Group();
    const tankGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.72, 10);
    const tL = new THREE.Mesh(tankGeo, mat);
    tL.position.x = -0.2;
    const tR = tL.clone();
    tR.position.x = 0.2;
    pair.add(tL, tR);
    core = pair;
  } else if (type === 'shield') {
    core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.46, 0), mat);
  } else if (type === 'multiplier') {
    const star = new THREE.Group();
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.2, 0.2), mat);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.78, 0.2), mat);
    star.add(b1, b2);
    star.rotation.z = Math.PI / 4;
    core = star;
  } else {
    // speed boost bolt/arrow
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.92, 4), mat);
    cone.rotation.z = Math.PI / 2;
    core = cone;
  }

  g.add(core);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.035, 6, 18), res.powerUpHaloMat);
  halo.name = 'halo';
  g.add(halo);
  return g;
}

export function buildSignatureCollectible(res: SharedPropResources): THREE.Group {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(res.sigDiscGeo, res.sigDiscMat);
  const ring = new THREE.Mesh(res.sigRingGeo, res.sigRingMat);
  ring.name = 'outerRing';
  g.add(disc, ring);
  return g;
}

/**
 * Builds a reusable urban roadside environment segment (buildings, streetlights,
 * optional neon billboard, overhead bridge gantry, or full tunnel with the
 * secret NIRAB DEBNATH neon graffiti wall!).
 */
export function buildScenerySegment(
  res: SharedPropResources,
  length: number,
  index: number,
  quality: 'low' | 'medium' | 'high'
): THREE.Group {
  const g = new THREE.Group();

  // Side sidewalks flanking the 3 railway lanes
  const curbGeo = new THREE.BoxGeometry(10, 0.45, length);
  const leftCurb = new THREE.Mesh(curbGeo, res.concreteMat);
  leftCurb.position.set(-9.5, 0.12, 0);
  leftCurb.receiveShadow = true;
  g.add(leftCurb);

  const rightCurb = leftCurb.clone();
  rightCurb.position.x = 9.5;
  g.add(rightCurb);

  // Subtle glowing track-side trim rail
  const trimMat = index % 2 === 0 ? res.neonCyanMat : res.neonAmberMat;
  const trimGeo = new THREE.BoxGeometry(0.14, 0.12, length);
  const trimL = new THREE.Mesh(trimGeo, trimMat);
  trimL.position.set(-4.52, 0.36, 0);
  g.add(trimL);
  const trimR = trimL.clone();
  trimR.position.x = 4.52;
  g.add(trimR);

  // Decide segment theme:
  // Every 5th segment is a neon-lit urban tunnel containing the secret NIRAB DEBNATH graffiti wall!
  const isTunnel = index % 5 === 2;
  const hasBridge = !isTunnel && index % 4 === 1;

  if (isTunnel) {
    const halfW = TUNNEL_INNER_HALF_WIDTH; // 5.25m clear inner half-width
    const ceilY = TUNNEL_INNER_HEIGHT; // 9.4m clear inner ceiling height

    // Spacious illuminated tunnel side walls
    const wallGeo = new THREE.BoxGeometry(0.9, ceilY, length);
    const wL = new THREE.Mesh(wallGeo, res.tunnelMat);
    wL.position.set(-(halfW + 0.45), ceilY / 2, 0);
    g.add(wL);
    const wR = wL.clone();
    wR.position.x = halfW + 0.45;
    g.add(wR);

    // High ceiling slab — comfortably clears normal camera, jumps, train roofs & Jetpack
    const ceil = new THREE.Mesh(
      new THREE.BoxGeometry((halfW + 0.9) * 2, 0.9, length),
      res.tunnelCeilingMat
    );
    ceil.position.set(0, ceilY + 0.45, 0);
    g.add(ceil);

    // Steel structural arch ribs placed outside the wide center mural bay (no bars slicing NIRAB DEBNATH!)
    const ribZs = [-length * 0.44, -length * 0.25, length * 0.25, length * 0.44];
    const ribGeoV = new THREE.BoxGeometry(0.28, ceilY, 0.42);
    const ribGeoH = new THREE.BoxGeometry(halfW * 2, 0.34, 0.48);
    const sconceGeo = new THREE.BoxGeometry(0.14, 1.35, 0.4);
    const overheadFixtureGeo = new THREE.BoxGeometry(6.8, 0.14, 0.52);

    ribZs.forEach((rz, r) => {
      const ribL = new THREE.Mesh(ribGeoV, res.darkSteelMat);
      ribL.position.set(-(halfW - 0.14), ceilY / 2, rz);
      g.add(ribL);
      const ribR = ribL.clone();
      ribR.position.x = halfW - 0.14;
      g.add(ribR);

      const ribTop = new THREE.Mesh(ribGeoH, res.darkSteelMat);
      ribTop.position.set(0, ceilY - 0.17, rz);
      g.add(ribTop);

      // Overhead crisp white-blue LED tunnel fixture + cyan glow rail
      const lightPanel = new THREE.Mesh(overheadFixtureGeo, res.tunnelLightMat);
      lightPanel.position.set(0, ceilY - 0.36, rz);
      g.add(lightPanel);

      const glowStrip = new THREE.Mesh(
        new THREE.BoxGeometry(8.2, 0.08, 0.16),
        r % 2 === 0 ? res.neonCyanMat : res.neonAmberMat
      );
      glowStrip.position.set(0, ceilY - 0.44, rz);
      g.add(glowStrip);

      // Wall-mounted vertical light sconces flanking the track for crisp lane contrast
      const sconceMat = r % 2 === 0 ? res.neonCyanMat : res.neonAmberMat;
      const sconceL = new THREE.Mesh(sconceGeo, sconceMat);
      sconceL.position.set(-(halfW - 0.24), 4.1, rz);
      g.add(sconceL);
      const sconceR = sconceL.clone();
      sconceR.position.x = halfW - 0.24;
      g.add(sconceR);
    });

    // Center overhead light panel illuminating both NIRAB DEBNATH wall murals evenly
    const centerLight = new THREE.Mesh(overheadFixtureGeo, res.tunnelLightMat);
    centerLight.position.set(0, ceilY - 0.36, 0);
    g.add(centerLight);

    // Continuous subtle lower wall guide strips framing all three lanes inside the tunnel
    const lowerGuideGeo = new THREE.BoxGeometry(0.12, 0.16, length);
    const guideL = new THREE.Mesh(lowerGuideGeo, res.neonCyanMat);
    guideL.position.set(-(halfW - 0.08), 0.95, 0);
    g.add(guideL);
    const guideR = guideL.clone();
    guideR.position.x = halfW - 0.08;
    g.add(guideR);

    // Entrance & exit glowing portal arch trim so transitions read clearly at high speed
    const portalZFront = length / 2 + 0.06;
    const portalZBack = -length / 2 - 0.06;
    const archTrimH = new THREE.BoxGeometry((halfW + 0.9) * 2, 0.26, 0.34);
    const frontTrim = new THREE.Mesh(archTrimH, res.neonCyanMat);
    frontTrim.position.set(0, ceilY, portalZFront);
    g.add(frontTrim);
    const backTrim = frontTrim.clone();
    backTrim.position.z = portalZBack;
    g.add(backTrim);

    // Framed illuminated portal header sign reading NIRAB DEBNATH — faces approaching runner (+Z)
    // Positioned directly above the clear tunnel arch so it's readable from afar and NEVER blocks the camera
    const portalFrame = new THREE.Mesh(
      new THREE.BoxGeometry(11.1, 3.3, 0.26),
      res.darkSteelMat
    );
    portalFrame.position.set(0, ceilY + 1.62, portalZFront + 0.08);
    g.add(portalFrame);

    const portalWall = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 2.9), res.graffitiMat);
    portalWall.position.set(0, ceilY + 1.62, portalZFront + 0.24);
    g.add(portalWall);

    // Unobstructed center-bay illuminated NIRAB DEBNATH wall signs (mounted on recessed steel frames — zero z-fighting!)
    const signFrameGeo = new THREE.BoxGeometry(0.14, 3.9, 11.2);
    const signFaceGeo = new THREE.PlaneGeometry(10.6, 3.55);

    const frameL = new THREE.Mesh(signFrameGeo, res.darkSteelMat);
    frameL.position.set(-(halfW - 0.14), 3.3, 0);
    g.add(frameL);
    const sideMuralL = new THREE.Mesh(signFaceGeo, res.graffitiMat);
    sideMuralL.position.set(-(halfW - 0.24), 3.3, 0);
    sideMuralL.rotation.y = Math.PI / 2;
    g.add(sideMuralL);

    const frameR = new THREE.Mesh(signFrameGeo, res.darkSteelMat);
    frameR.position.set(halfW - 0.14, 3.3, 0);
    g.add(frameR);
    const sideMuralR = new THREE.Mesh(signFaceGeo, res.graffitiMat);
    sideMuralR.position.set(halfW - 0.24, 3.3, 0);
    sideMuralR.rotation.y = -Math.PI / 2;
    g.add(sideMuralR);
  } else {
    // Open urban railway skyline with buildings
    const bCount = quality === 'low' ? 1 : 2;
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < bCount; i++) {
        const bw = 6.2 + ((index * 3 + i * 7 + (side > 0 ? 2 : 0)) % 4);
        const bh = 12 + ((index * 5 + i * 11 + (side > 0 ? 4 : 1)) % 18);
        const bd = length / bCount - 1.4;
        const mat = res.buildingMats[(index + i + (side > 0 ? 1 : 0)) % res.buildingMats.length];
        const bldg = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
        const zOff = bCount === 1 ? 0 : (i === 0 ? -length * 0.25 : length * 0.25);
        bldg.position.set(side * (9.2 + bw / 2 - 1.2), bh / 2 + 0.2, zOff);
        g.add(bldg);

        // Rooftop neon trim crown on taller buildings
        if (quality !== 'low' && bh > 16) {
          const crown = new THREE.Mesh(
            new THREE.BoxGeometry(bw + 0.2, 0.3, bd + 0.2),
            (index + i) % 2 === 0 ? res.neonCyanMat : res.neonRoseMat
          );
          crown.position.set(bldg.position.x, bh + 0.35, zOff);
          g.add(crown);
        }
      }

      // Streetlights flanking tracks
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 5.2, 6), res.darkSteelMat);
      pole.position.set(side * 5.0, 2.7, 0);
      g.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.14), res.darkSteelMat);
      arm.position.set(side * 4.3, 5.25, 0);
      g.add(arm);
      const lamp = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.14, 0.36),
        side < 0 ? res.neonCyanMat : res.neonAmberMat
      );
      lamp.position.set(side * 3.85, 5.14, 0);
      g.add(lamp);
    }

    // Overhead bridge gantry & neon billboard — raised above camera sightline (8.0m clear)
    if (hasBridge) {
      const spanBottomY = BRIDGE_INNER_HEIGHT;
      const pillarGeo = new THREE.BoxGeometry(0.7, spanBottomY + 0.85, 0.7);
      const pL = new THREE.Mesh(pillarGeo, res.darkSteelMat);
      pL.position.set(-5.3, (spanBottomY + 0.85) / 2, 0);
      g.add(pL);
      const pR = pL.clone();
      pR.position.x = 5.3;
      g.add(pR);

      const span = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.85, 2.2), res.darkSteelMat);
      span.position.set(0, spanBottomY + 0.425, 0);
      g.add(span);

      const bbMat = res.billboardMats[index % res.billboardMats.length];
      const billboard = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.6, 0.25), bbMat);
      billboard.position.set(0, spanBottomY + 1.25, 1.16);
      g.add(billboard);
    } else if (quality !== 'low' && index % 3 === 0) {
      // Roadside vertical neon billboard
      const side = index % 2 === 0 ? -1 : 1;
      const bb = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 3.4, 6.8),
        res.billboardMats[(index + 1) % res.billboardMats.length]
      );
      bb.position.set(side * 6.5, 6.4, 0);
      g.add(bb);
    }
  }

  return g;
}
