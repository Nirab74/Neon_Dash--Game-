import * as THREE from 'three';
import type { CharacterConfig } from '../types/game';
import { createCharacterTextureSet } from './characterTextures';

export interface LimbRig {
  hipOrShoulder: THREE.Group;
  kneeOrElbow: THREE.Group;
  ankleOrWrist: THREE.Group;
}

export interface CharacterRig {
  root: THREE.Group;
  hipsPivot: THREE.Group;
  spinePivot: THREE.Group;
  headGroup: THREE.Group;
  leftArm: LimbRig;
  rightArm: LimbRig;
  leftLeg: LimbRig;
  rightLeg: LimbRig;
  secondaryHair?: THREE.Object3D[];
  capeMesh?: THREE.Group;
  jetpackGroup: THREE.Group;
  shieldMesh: THREE.Mesh;
  glowMat: THREE.MeshStandardMaterial;
  // Persistent animation interpolation state (prevents snapping between states)
  lastTime: number;
  initialized: boolean;
  dispose: () => void;
}

export type CharacterAnimState =
  | 'run'
  | 'jump'
  | 'fall'
  | 'slide'
  | 'jetpack'
  | 'idle'
  | 'stumble';

/**
 * Helper: Sculpt a smooth tapered anatomical head mesh with jaw taper,
 * brow prominence, and natural cranial ratio (facing +Z).
 */
function createSculptedHeadGeometry(feminine: boolean): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.118, 22, 18);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Subtle vertical egg elongation (human head height > width)
    y *= 1.18;
    // Slight front-to-back cranial depth
    z *= 1.08;
    // Narrower jawline toward the chin (-y)
    if (y < 0) {
      const t = Math.min(1, Math.abs(y) / 0.14);
      const jawNarrow = feminine ? 1 - t * 0.3 : 1 - t * 0.22;
      x *= jawNarrow;
      // Pull chin slightly forward (+z) on front lower face
      if (z > 0) {
        z *= 1 + t * 0.14;
      } else {
        // Taper back of jaw cleanly into neck
        z *= 1 - t * 0.2;
      }
    }
    // Slight width across cheekbones
    if (y > -0.025 && y < 0.03 && z > 0.03) {
      x *= 1.03;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Helper: Build an articulated hair lock curved smoothly along a CatmullRomCurve3.
 */
function createHairLock(
  points: THREE.Vector3[],
  radius: number,
  mat: THREE.Material
): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  return new THREE.TubeGeometry(curve, 8, radius, 7, false);
}

/**
 * Helper: Tapered athletic anatomical limb segment using LatheGeometry (zero boxes!).
 */
function createTaperedSegmentGeo(
  height: number,
  rTop: number,
  rMid: number,
  rBot: number,
  midBias = 0.48,
  radialSegs = 12
): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(Math.max(0.002, rBot * 0.72), -height),
    new THREE.Vector2(rBot, -height * 0.92),
    new THREE.Vector2(rMid, -height * midBias),
    new THREE.Vector2(rTop, -height * 0.08),
    new THREE.Vector2(Math.max(0.002, rTop * 0.72), 0),
  ];
  return new THREE.LatheGeometry(pts, radialSegs);
}

/**
 * Builds a high-detail, human-proportioned (~1.82m tall, 1:7.2 head ratio)
 * procedural 3D runner with sculpted anatomy, canvas-painted face/eyes/hair,
 * woven clothing bump maps, articulated elbows/knees/ankles, and unique gear.
 * Bottom of sneaker soles sits strictly at y = 0.
 */
export function buildCharacterRig(config: CharacterConfig): CharacterRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const texSet = track(createCharacterTextureSet(config));
  const fem = config.id === 'mira' || config.id === 'veya' || config.id === 'zara';
  const isCreator = Boolean(config.isCreatorEdition);

  // Subtle silhouette proportions tuned naturally per character (same realistic human scale)
  const shoulderW = fem ? 0.175 : isCreator ? 0.212 : 0.198;
  const waistScale = fem ? 0.78 : 0.88;
  const hipSpacing = fem ? 0.092 : 0.098;
  const chestScaleX = fem ? 0.92 : isCreator ? 1.06 : 1.0;

  // --- PBR Materials ---
  const skinMat = track(
    new THREE.MeshStandardMaterial({
      color: config.skinColor,
      roughness: 0.56,
      metalness: 0.02,
      envMapIntensity: 0.65,
    })
  );

  const faceMat = track(
    new THREE.MeshStandardMaterial({
      map: texSet.faceMap,
      roughness: 0.54,
      metalness: 0.02,
      envMapIntensity: 0.62,
    })
  );

  const hairMat = track(
    new THREE.MeshPhysicalMaterial({
      map: texSet.hairMap,
      bumpMap: texSet.hairBump,
      bumpScale: 0.009,
      roughness: 0.46,
      metalness: 0.08,
      sheen: 0.45,
      sheenColor: new THREE.Color(config.hairHighlight),
      sheenRoughness: 0.55,
    })
  );

  const hairHighlightMat = track(
    new THREE.MeshPhysicalMaterial({
      color: config.hairHighlight,
      map: texSet.hairMap,
      bumpMap: texSet.hairBump,
      bumpScale: 0.008,
      roughness: 0.4,
      metalness: 0.16,
      emissive: config.hairHighlight,
      emissiveIntensity: isCreator ? 0.18 : 0.08,
      sheen: 0.55,
      sheenColor: new THREE.Color('#ffffff'),
    })
  );

  const jacketMat = track(
    new THREE.MeshStandardMaterial({
      map: texSet.jacketMap,
      bumpMap: texSet.jacketBump,
      bumpScale: 0.012,
      roughness: isCreator ? 0.42 : 0.66,
      metalness: isCreator ? 0.48 : 0.08,
      envMapIntensity: isCreator ? 1.15 : 0.6,
    })
  );

  const innerShirtMat = track(
    new THREE.MeshStandardMaterial({
      color: isCreator ? '#0f172a' : '#e2e8f0',
      roughness: 0.78,
      metalness: 0.04,
    })
  );

  const accentMat = track(
    new THREE.MeshStandardMaterial({
      color: isCreator ? '#cbd5e1' : config.jacketAccent,
      roughness: isCreator ? 0.22 : 0.36,
      metalness: isCreator ? 0.88 : 0.32,
      emissive: isCreator ? '#38bdf8' : config.jacketAccent,
      emissiveIntensity: isCreator ? 0.18 : 0.08,
    })
  );

  const silverMetalMat = track(
    new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.2,
      metalness: 0.92,
      envMapIntensity: 1.35,
    })
  );

  const pantsMat = track(
    new THREE.MeshStandardMaterial({
      map: texSet.pantsMap,
      bumpMap: texSet.pantsBump,
      bumpScale: 0.011,
      roughness: 0.76,
      metalness: 0.05,
    })
  );

  const shoeUpperMat = track(
    new THREE.MeshStandardMaterial({
      map: texSet.shoeMap,
      roughness: 0.52,
      metalness: 0.12,
    })
  );

  const shoeSoleMat = track(
    new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      roughness: 0.4,
      metalness: 0.1,
    })
  );

  const soleGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: isCreator ? '#38bdf8' : config.shoeSoleColor,
      emissive: isCreator ? '#38bdf8' : config.shoeSoleColor,
      emissiveIntensity: 0.85,
      roughness: 0.22,
      metalness: 0.35,
    })
  );

  const glowMat = track(
    new THREE.MeshStandardMaterial({
      color: isCreator ? '#38bdf8' : config.emissiveColor,
      emissive: isCreator ? '#38bdf8' : config.emissiveColor,
      emissiveIntensity: 1.1,
      roughness: 0.18,
      metalness: 0.55,
    })
  );

  const darkMetalMat = track(
    new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.28,
      metalness: 0.86,
    })
  );

  const root = new THREE.Group();

  // Hip height calibrated so sneaker soles rest strictly at y = 0.0
  // Leg: thigh 0.43 + shin 0.42 + ankle-to-sole 0.11 = 0.96m
  const hipsPivot = new THREE.Group();
  hipsPivot.position.y = 0.96;
  root.add(hipsPivot);

  // --- Pelvis / Hips (sculpted elliptical lathe) ---
  const pelvisPts = [
    new THREE.Vector2(0.01, -0.09),
    new THREE.Vector2(0.115, -0.075),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.132 * waistScale + 0.02, 0.09),
    new THREE.Vector2(0.01, 0.1),
  ];
  const pelvisGeo = track(new THREE.LatheGeometry(pelvisPts, 16));
  const pelvis = new THREE.Mesh(pelvisGeo, pantsMat);
  pelvis.scale.set(fem ? 1.05 : 1.0, 1.0, 0.72);
  pelvis.castShadow = true;
  hipsPivot.add(pelvis);

  // Athletic utility belt & metallic buckle
  const beltGeo = track(new THREE.CylinderGeometry(0.142, 0.146, 0.042, 18));
  const belt = new THREE.Mesh(beltGeo, isCreator ? darkMetalMat : darkMetalMat);
  belt.position.y = 0.068;
  belt.scale.set(fem ? 0.96 : 1.02, 1, 0.74);
  hipsPivot.add(belt);

  const buckle = new THREE.Mesh(track(new THREE.BoxGeometry(0.064, 0.046, 0.022)), isCreator ? silverMetalMat : accentMat);
  buckle.position.set(0, 0.068, 0.108);
  hipsPivot.add(buckle);

  // --- Spine / Torso Pivot (allows realistic counter-twist against hips while running!) ---
  const spinePivot = new THREE.Group();
  spinePivot.position.y = 0.08;
  hipsPivot.add(spinePivot);

  // Tapered athletic torso silhouette
  const torsoPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.128 * waistScale + 0.012, 0.02),
    new THREE.Vector2(0.14 * waistScale + 0.02, 0.16),
    new THREE.Vector2(0.168 * chestScaleX, 0.31),
    new THREE.Vector2(0.188 * chestScaleX, 0.42),
    new THREE.Vector2(0.115, 0.485),
    new THREE.Vector2(0.056, 0.505),
  ];
  const torsoGeo = track(new THREE.LatheGeometry(torsoPts, 18));
  const torso = new THREE.Mesh(torsoGeo, jacketMat);
  torso.scale.set(1.04, 1.0, 0.68);
  torso.castShadow = true;
  spinePivot.add(torso);

  // Inner crew-neck compression shirt visible inside jacket opening
  const innerChest = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.072, 0.062, 0.42, 12)),
    innerShirtMat
  );
  innerChest.position.set(0, 0.27, 0.082);
  innerChest.scale.set(1.0, 1.0, 0.42);
  spinePivot.add(innerChest);

  // Sculpted jacket front lapels flanking inner shirt
  const lapelGeo = track(new THREE.BoxGeometry(0.028, 0.36, 0.032));
  [-0.058, 0.058].forEach((lx) => {
    const lapel = new THREE.Mesh(lapelGeo, isCreator ? accentMat : jacketMat);
    lapel.position.set(lx, 0.29, 0.112);
    lapel.rotation.z = lx < 0 ? 0.09 : -0.09;
    lapel.rotation.x = 0.06;
    spinePivot.add(lapel);
  });

  // Fine zipper piping / neon chest seam
  const zipGeo = track(new THREE.CylinderGeometry(0.009, 0.009, 0.38, 6));
  [-0.07, 0.07].forEach((zx) => {
    const seam = new THREE.Mesh(zipGeo, isCreator ? glowMat : accentMat);
    seam.position.set(zx, 0.28, 0.116);
    seam.rotation.z = zx < 0 ? 0.09 : -0.09;
    spinePivot.add(seam);
  });

  // Back athletic panel / subtle glowing chevron (clearly visible from gameplay chase camera!)
  const backVGeo = track(new THREE.BoxGeometry(0.11, 0.018, 0.018));
  [-1, 1].forEach((s) => {
    const vBar = new THREE.Mesh(backVGeo, isCreator ? glowMat : accentMat);
    vBar.position.set(s * 0.044, 0.34, -0.125);
    vBar.rotation.z = s * 0.42;
    spinePivot.add(vBar);
  });

  // Layered jacket collar wrapping neck smoothly
  const collar = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.072, 0.024, 8, 18, Math.PI * 1.45)),
    isCreator ? silverMetalMat : jacketMat
  );
  collar.rotation.x = Math.PI / 2;
  collar.rotation.z = Math.PI * 0.78;
  collar.position.set(0, 0.485, -0.005);
  spinePivot.add(collar);

  // Subtle shoulder seams / athletic epaulettes
  const epGeo = track(new THREE.SphereGeometry(0.064, 12, 10));
  [-1, 1].forEach((s) => {
    const ep = new THREE.Mesh(epGeo, isCreator ? silverMetalMat : jacketMat);
    ep.position.set(s * (shoulderW - 0.018), 0.415, 0);
    ep.scale.set(1.05, 0.72, 0.92);
    ep.castShadow = true;
    spinePivot.add(ep);
  });

  // --- Neck & Sculpted Realistic Head ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.51, 0.008);
  spinePivot.add(headGroup);

  const neckGeo = track(new THREE.CylinderGeometry(0.046, 0.056, 0.11, 12));
  const neck = new THREE.Mesh(neckGeo, skinMat);
  neck.position.set(0, 0.032, -0.006);
  neck.castShadow = true;
  headGroup.add(neck);

  // Sculpted human head (SphereGeometry rotated -90° Y so UV center u=0.5 faces +Z!)
  const headGeo = track(createSculptedHeadGeometry(fem));
  const head = new THREE.Mesh(headGeo, faceMat);
  head.position.set(0, 0.175, 0.008);
  head.rotation.y = -Math.PI / 2;
  head.castShadow = true;
  headGroup.add(head);

  // Sculpted 3D nose bridge + tip for authentic profile silhouette
  const noseBridge = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.016, 0.046, 8)),
    skinMat
  );
  noseBridge.position.set(0, 0.158, 0.13);
  noseBridge.rotation.x = Math.PI * 0.42;
  noseBridge.scale.set(0.85, 1.0, 0.78);
  headGroup.add(noseBridge);

  // Subtle sculpted ears angled naturally on sides
  const earGeo = track(new THREE.SphereGeometry(0.026, 8, 8));
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(side * 0.114, 0.172, -0.008);
    ear.scale.set(0.45, 1.15, 0.78);
    ear.rotation.y = side * -0.2;
    headGroup.add(ear);
  });

  // --- Realistic Layered Hairstyles ---
  const secondaryHair: THREE.Object3D[] = [];
  const hairCapGeo = track(new THREE.SphereGeometry(0.125, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62));
  const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
  hairCap.position.set(0, 0.188, -0.002);
  hairCap.scale.set(1.02, 1.13, 1.09);
  hairCap.rotation.x = -0.18;
  hairCap.castShadow = true;
  headGroup.add(hairCap);

  // Back nape hair contour so head never looks bald from chase camera!
  const napeGeo = track(new THREE.SphereGeometry(0.118, 14, 10, 0, Math.PI * 2, Math.PI * 0.28, Math.PI * 0.48));
  const nape = new THREE.Mesh(napeGeo, hairMat);
  nape.position.set(0, 0.156, -0.032);
  nape.scale.set(0.95, 0.96, 0.9);
  headGroup.add(nape);

  if (config.hairStyle === 'spiky') {
    // Kai: Athletic textured fade with sculpted forward-swept fringe locks
    const locks = [
      [new THREE.Vector3(-0.04, 0.3, 0.04), new THREE.Vector3(-0.02, 0.34, 0.1), new THREE.Vector3(0.02, 0.29, 0.14)],
      [new THREE.Vector3(0.01, 0.31, 0.02), new THREE.Vector3(0.03, 0.36, 0.09), new THREE.Vector3(0.06, 0.31, 0.135)],
      [new THREE.Vector3(-0.07, 0.28, 0.01), new THREE.Vector3(-0.08, 0.32, 0.07), new THREE.Vector3(-0.05, 0.28, 0.125)],
      [new THREE.Vector3(0.05, 0.29, -0.02), new THREE.Vector3(0.07, 0.34, 0.03), new THREE.Vector3(0.09, 0.3, 0.08)],
      [new THREE.Vector3(0, 0.32, -0.05), new THREE.Vector3(0, 0.35, 0.01), new THREE.Vector3(-0.01, 0.32, 0.08)],
    ];
    locks.forEach((pts, i) => {
      const m = new THREE.Mesh(
        track(createHairLock(pts, 0.025, i % 2 === 1 ? hairHighlightMat : hairMat)),
        i % 2 === 1 ? hairHighlightMat : hairMat
      );
      headGroup.add(m);
    });
  } else if (config.hairStyle === 'ponytail') {
    // Mira: Sleek parted crown with dynamic curved flowing high ponytail
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.24, -0.125);
    const tailGeo = track(
      createHairLock(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0, 0.02, -0.09),
          new THREE.Vector3(0, -0.1, -0.16),
          new THREE.Vector3(0, -0.26, -0.17),
        ],
        0.044,
        hairMat
      )
    );
    const tailMesh = new THREE.Mesh(tailGeo, hairMat);
    tailMesh.castShadow = true;
    tailPivot.add(tailMesh);

    const wispGeo = track(
      createHairLock(
        [
          new THREE.Vector3(0.015, 0, 0),
          new THREE.Vector3(0.035, -0.06, -0.1),
          new THREE.Vector3(0.02, -0.22, -0.14),
        ],
        0.02,
        hairHighlightMat
      )
    );
    tailPivot.add(new THREE.Mesh(wispGeo, hairHighlightMat));

    const elastic = new THREE.Mesh(track(new THREE.TorusGeometry(0.042, 0.011, 6, 14)), accentMat);
    elastic.rotation.x = Math.PI / 2.2;
    tailPivot.add(elastic);

    headGroup.add(tailPivot);
    secondaryHair.push(tailPivot);

    // Side framing hair wisps
    [-1, 1].forEach((s) => {
      const w = new THREE.Mesh(
        track(
          createHairLock(
            [
              new THREE.Vector3(s * 0.08, 0.26, 0.08),
              new THREE.Vector3(s * 0.115, 0.19, 0.07),
              new THREE.Vector3(s * 0.105, 0.12, 0.05),
            ],
            0.014,
            hairHighlightMat
          )
        ),
        hairHighlightMat
      );
      headGroup.add(w);
    });
  } else if (config.hairStyle === 'cap') {
    // Dex: Contoured backwards athletic snapback cap
    const capCrown = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.132, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      jacketMat
    );
    capCrown.position.set(0, 0.195, 0.002);
    capCrown.scale.set(1.01, 1.05, 1.07);
    headGroup.add(capCrown);

    // Curved backwards visor brim
    const brimShape = new THREE.Shape();
    brimShape.moveTo(-0.088, 0);
    brimShape.quadraticCurveTo(0, -0.11, 0.088, 0);
    brimShape.lineTo(0.082, 0.02);
    brimShape.lineTo(-0.082, 0.02);
    brimShape.closePath();
    const brimGeo = track(
      new THREE.ExtrudeGeometry(brimShape, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 })
    );
    brimGeo.rotateX(Math.PI / 2);
    const brim = new THREE.Mesh(brimGeo, accentMat);
    brim.position.set(0, 0.205, -0.11);
    brim.rotation.x = 0.18;
    headGroup.add(brim);

    const button = new THREE.Mesh(track(new THREE.SphereGeometry(0.014, 8, 8)), accentMat);
    button.position.set(0, 0.332, 0.005);
    headGroup.add(button);
  } else if (config.hairStyle === 'bob') {
    // Veya: Sleek layered asymmetrical bob wrapping cheeks with rose highlights
    [-1, 1].forEach((s) => {
      const sideLock = new THREE.Mesh(
        track(
          createHairLock(
            [
              new THREE.Vector3(s * 0.088, 0.26, 0.02),
              new THREE.Vector3(s * 0.125, 0.18, 0.03),
              new THREE.Vector3(s * 0.115, 0.09, 0.06),
            ],
            0.034,
            s === 1 ? hairHighlightMat : hairMat
          )
        ),
        s === 1 ? hairHighlightMat : hairMat
      );
      headGroup.add(sideLock);
      const backLock = new THREE.Mesh(
        track(
          createHairLock(
            [
              new THREE.Vector3(s * 0.065, 0.22, -0.09),
              new THREE.Vector3(s * 0.08, 0.12, -0.115),
              new THREE.Vector3(s * 0.06, 0.05, -0.09),
            ],
            0.038,
            hairMat
          )
        ),
        hairMat
      );
      headGroup.add(backLock);
    });
  } else if (config.hairStyle === 'swept') {
    // Rohan: Classic sculpted volume side-part pompadour
    const wave = new THREE.Mesh(
      track(
        createHairLock(
          [
            new THREE.Vector3(-0.06, 0.28, -0.06),
            new THREE.Vector3(-0.02, 0.33, 0.04),
            new THREE.Vector3(0.03, 0.31, 0.115),
            new THREE.Vector3(0.07, 0.26, 0.105),
          ],
          0.044,
          hairMat
        )
      ),
      hairMat
    );
    headGroup.add(wave);
    const crest = new THREE.Mesh(
      track(
        createHairLock(
          [
            new THREE.Vector3(-0.04, 0.3, 0.01),
            new THREE.Vector3(0.02, 0.34, 0.08),
            new THREE.Vector3(0.08, 0.29, 0.09),
          ],
          0.022,
          hairHighlightMat
        )
      ),
      hairHighlightMat
    );
    headGroup.add(crest);
  } else if (config.hairStyle === 'twintails') {
    // Zara: Dynamic braided twin-tails with aero bands
    [-1, 1].forEach((s) => {
      const braidPivot = new THREE.Group();
      braidPivot.position.set(s * 0.115, 0.2, -0.07);
      const braid = new THREE.Mesh(
        track(
          createHairLock(
            [
              new THREE.Vector3(0, 0, 0),
              new THREE.Vector3(s * 0.045, -0.06, -0.05),
              new THREE.Vector3(s * 0.055, -0.22, -0.08),
              new THREE.Vector3(s * 0.035, -0.34, -0.06),
            ],
            0.028,
            hairHighlightMat
          )
        ),
        hairHighlightMat
      );
      braid.castShadow = true;
      braidPivot.add(braid);

      const band = new THREE.Mesh(track(new THREE.TorusGeometry(0.03, 0.008, 6, 12)), accentMat);
      braidPivot.add(band);
      headGroup.add(braidPivot);
      secondaryHair.push(braidPivot);
    });
  } else if (config.hairStyle === 'crown') {
    // Creator Edition: Sharp executive athletic swept hair with subtle silver-blue sheen + metallic crown band
    const sweptA = new THREE.Mesh(
      track(
        createHairLock(
          [
            new THREE.Vector3(-0.05, 0.29, -0.06),
            new THREE.Vector3(0.0, 0.34, 0.03),
            new THREE.Vector3(0.04, 0.31, 0.115),
          ],
          0.042,
          hairMat
        )
      ),
      hairMat
    );
    const sweptB = new THREE.Mesh(
      track(
        createHairLock(
          [
            new THREE.Vector3(0.02, 0.31, 0.0),
            new THREE.Vector3(0.05, 0.35, 0.07),
            new THREE.Vector3(0.09, 0.29, 0.095),
          ],
          0.024,
          hairHighlightMat
        )
      ),
      hairHighlightMat
    );
    headGroup.add(sweptA, sweptB);

    // Subtle futuristic metallic silver & electric-blue brow circlet (signature look!)
    const circlet = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.125, 0.009, 6, 28, Math.PI * 1.3)),
      silverMetalMat
    );
    circlet.rotation.x = Math.PI / 2 - 0.1;
    circlet.rotation.z = -Math.PI * 0.15;
    circlet.position.set(0, 0.26, 0.01);
    headGroup.add(circlet);

    const crestNode = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.02, 0)), glowMat);
    crestNode.position.set(0, 0.275, 0.132);
    headGroup.add(crestNode);
  }

  // --- Character Accessories ---
  let capeMesh: THREE.Group | undefined;

  if (config.accessory === 'headphones') {
    const band = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.136, 0.012, 8, 22, Math.PI)),
      darkMetalMat
    );
    band.position.set(0, 0.195, 0);
    headGroup.add(band);
    [-1, 1].forEach((s) => {
      const cup = new THREE.Mesh(track(new THREE.CylinderGeometry(0.044, 0.044, 0.032, 16)), darkMetalMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(s * 0.132, 0.175, -0.004);
      headGroup.add(cup);
      const ring = new THREE.Mesh(track(new THREE.TorusGeometry(0.036, 0.005, 6, 16)), glowMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(s * 0.149, 0.175, -0.004);
      headGroup.add(ring);
    });
  } else if (config.accessory === 'visor') {
    const visorMat = track(
      new THREE.MeshPhysicalMaterial({
        color: '#f59e0b',
        emissive: '#d97706',
        emissiveIntensity: 0.2,
        transparent: true,
        opacity: 0.72,
        roughness: 0.08,
        metalness: 0.35,
        clearcoat: 1.0,
      })
    );
    const visor = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.128, 0.126, 0.046, 18, 1, true, -Math.PI * 0.34, Math.PI * 0.68)),
      visorMat
    );
    visor.position.set(0, 0.19, 0.006);
    headGroup.add(visor);
  } else if (config.accessory === 'bandana') {
    const scarf = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.072, 0.022, 8, 18)),
      accentMat
    );
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, 0.015, 0.0);
    headGroup.add(scarf);
  } else if (config.accessory === 'shades') {
    const frameMat = darkMetalMat;
    const lensMat = track(
      new THREE.MeshPhysicalMaterial({
        color: '#0f172a',
        roughness: 0.05,
        metalness: 0.9,
        clearcoat: 1.0,
      })
    );
    [-0.042, 0.042].forEach((lx) => {
      const lens = new THREE.Mesh(track(new THREE.BoxGeometry(0.056, 0.032, 0.012)), lensMat);
      lens.position.set(lx, 0.188, 0.124);
      headGroup.add(lens);
    });
    const bridge = new THREE.Mesh(track(new THREE.BoxGeometry(0.028, 0.008, 0.01)), frameMat);
    bridge.position.set(0, 0.192, 0.126);
    headGroup.add(bridge);
  } else if (config.accessory === 'goggles') {
    const strap = new THREE.Mesh(track(new THREE.TorusGeometry(0.126, 0.012, 6, 20)), darkMetalMat);
    strap.rotation.x = Math.PI / 2;
    strap.position.set(0, 0.25, 0.005);
    headGroup.add(strap);
    [-0.046, 0.046].forEach((gx) => {
      const rim = new THREE.Mesh(track(new THREE.CylinderGeometry(0.034, 0.034, 0.022, 14)), silverMetalMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(gx, 0.25, 0.12);
      headGroup.add(rim);
      const lens = new THREE.Mesh(track(new THREE.CircleGeometry(0.028, 12)), glowMat);
      lens.position.set(gx, 0.25, 0.132);
      headGroup.add(lens);
    });
  } else if (config.accessory === 'pack') {
    const pack = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.3, 0.11)), darkMetalMat);
    pack.position.set(0, 0.28, -0.165);
    pack.castShadow = true;
    spinePivot.add(pack);
    const packStrip = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.022, 0.014)), glowMat);
    packStrip.position.set(0, 0.34, -0.222);
    spinePivot.add(packStrip);
    [-0.085, 0.085].forEach((sx) => {
      const strap = new THREE.Mesh(track(new THREE.BoxGeometry(0.032, 0.42, 0.022)), accentMat);
      strap.position.set(sx, 0.29, 0.105);
      spinePivot.add(strap);
    });
  } else if (config.accessory === 'cape') {
    // Signature Creator Edition: Tailored metallic silver & electric-blue glasses + split-tail trench coat mantle!
    const glassesMat = track(
      new THREE.MeshPhysicalMaterial({
        color: '#0c192c',
        emissive: '#38bdf8',
        emissiveIntensity: 0.22,
        roughness: 0.06,
        metalness: 0.92,
        clearcoat: 1.0,
      })
    );
    const visorShield = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.126, 0.126, 0.038, 18, 1, true, -Math.PI * 0.3, Math.PI * 0.6)),
      glassesMat
    );
    visorShield.position.set(0, 0.188, 0.008);
    headGroup.add(visorShield);

    const visorRim = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.127, 0.005, 6, 18, Math.PI * 0.6)),
      silverMetalMat
    );
    visorRim.rotation.x = Math.PI / 2;
    visorRim.rotation.z = Math.PI * 0.2;
    visorRim.position.set(0, 0.207, 0.008);
    headGroup.add(visorRim);

    // Split-tail futuristic coat/cape anchored at shoulders
    capeMesh = new THREE.Group();
    capeMesh.position.set(0, 0.42, -0.115);

    const coatMat = track(
      new THREE.MeshPhysicalMaterial({
        color: '#0b1120',
        roughness: 0.44,
        metalness: 0.55,
        clearcoat: 0.35,
        side: THREE.DoubleSide,
      })
    );

    [-1, 1].forEach((side) => {
      const panelShape = new THREE.Shape();
      panelShape.moveTo(0.015 * side, 0);
      panelShape.lineTo(0.24 * side, -0.02);
      panelShape.lineTo(0.28 * side, -0.82);
      panelShape.lineTo(0.05 * side, -0.74);
      panelShape.closePath();

      const panelGeo = track(
        new THREE.ExtrudeGeometry(panelShape, { depth: 0.012, bevelEnabled: false })
      );
      const panel = new THREE.Mesh(panelGeo, coatMat);
      panel.castShadow = true;
      capeMesh!.add(panel);

      // Electric-blue neon edge piping along outer edge of split trench cape
      const edgeTrim = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.014, 0.78, 0.02)),
        glowMat
      );
      edgeTrim.position.set(0.255 * side, -0.42, 0.006);
      edgeTrim.rotation.z = side * 0.05;
      capeMesh!.add(edgeTrim);
    });

    // Subtle brushed silver shoulder crest clasp
    const clasp = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.036, 0)), silverMetalMat);
    clasp.position.set(0, -0.06, -0.018);
    clasp.scale.set(1.4, 1.0, 0.5);
    capeMesh.add(clasp);

    spinePivot.add(capeMesh);
  }

  // --- Articulated Realistic Arms (Shoulder -> Upper Arm -> Elbow -> Forearm -> Sculpted Hand) ---
  const buildArm = (side: -1 | 1): LimbRig => {
    const hipOrShoulder = new THREE.Group();
    hipOrShoulder.position.set(side * shoulderW, 0.41, 0);

    const upperGeo = track(createTaperedSegmentGeo(0.285, 0.056, 0.052, 0.045, 0.45, 12));
    const upper = new THREE.Mesh(upperGeo, jacketMat);
    upper.castShadow = true;
    hipOrShoulder.add(upper);

    // Sleeve trim band above elbow
    const cuffUpper = new THREE.Mesh(track(new THREE.TorusGeometry(0.046, 0.008, 6, 12)), accentMat);
    cuffUpper.rotation.x = Math.PI / 2;
    cuffUpper.position.y = -0.25;
    hipOrShoulder.add(cuffUpper);

    const kneeOrElbow = new THREE.Group();
    kneeOrElbow.position.y = -0.285;
    hipOrShoulder.add(kneeOrElbow);

    // Joint cap so elbow never shows a seam gap
    const elbowCap = new THREE.Mesh(track(new THREE.SphereGeometry(0.044, 10, 8)), jacketMat);
    kneeOrElbow.add(elbowCap);

    // Forearm sleeve (3/4 length) + bare skin wrist for natural realism
    const foreGeo = track(createTaperedSegmentGeo(0.22, 0.044, 0.04, 0.033, 0.36, 10));
    const fore = new THREE.Mesh(foreGeo, fem ? skinMat : jacketMat);
    fore.castShadow = true;
    kneeOrElbow.add(fore);

    const wristCuff = new THREE.Mesh(track(new THREE.CylinderGeometry(0.034, 0.032, 0.032, 10)), accentMat);
    wristCuff.position.y = -0.205;
    kneeOrElbow.add(wristCuff);

    const ankleOrWrist = new THREE.Group();
    ankleOrWrist.position.y = -0.235;
    kneeOrElbow.add(ankleOrWrist);

    // Sculpted hand (rounded palm + curved fingers mitt + thumb)
    const palm = new THREE.Mesh(track(new THREE.SphereGeometry(0.036, 10, 8)), skinMat);
    palm.scale.set(0.75, 1.15, 0.95);
    palm.position.y = -0.025;
    ankleOrWrist.add(palm);

    const fingers = new THREE.Mesh(track(new THREE.SphereGeometry(0.028, 8, 8)), skinMat);
    fingers.scale.set(0.72, 1.18, 0.85);
    fingers.position.set(0, -0.072, 0.012);
    fingers.rotation.x = 0.28;
    ankleOrWrist.add(fingers);

    const thumb = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.011, 0.032, 4, 6)), skinMat);
    thumb.position.set(-side * 0.022, -0.035, 0.026);
    thumb.rotation.set(0.4, 0, side * 0.55);
    ankleOrWrist.add(thumb);

    spinePivot.add(hipOrShoulder);
    return { hipOrShoulder, kneeOrElbow, ankleOrWrist };
  };

  // --- Articulated Realistic Legs (Hip -> Thigh -> Knee -> Calf -> Ankle -> Sculpted Sneaker) ---
  const buildLeg = (side: -1 | 1): LimbRig => {
    const hipOrShoulder = new THREE.Group();
    hipOrShoulder.position.set(side * hipSpacing, -0.04, 0);

    const thighGeo = track(createTaperedSegmentGeo(0.43, 0.088, 0.082, 0.066, 0.44, 14));
    const thigh = new THREE.Mesh(thighGeo, pantsMat);
    thigh.castShadow = true;
    hipOrShoulder.add(thigh);

    // Subtle athletic side stripe along outer thigh
    const stripe = new THREE.Mesh(track(new THREE.BoxGeometry(0.012, 0.34, 0.018)), glowMat);
    stripe.position.set(side * 0.075, -0.2, 0);
    hipOrShoulder.add(stripe);

    const kneeOrElbow = new THREE.Group();
    kneeOrElbow.position.y = -0.43;
    hipOrShoulder.add(kneeOrElbow);

    // Smooth knee joint sphere (prevents gaps on deep run bends!)
    const kneeCap = new THREE.Mesh(track(new THREE.SphereGeometry(0.064, 12, 10)), pantsMat);
    kneeOrElbow.add(kneeCap);

    // Sculpted calf / lower pant leg
    const shinGeo = track(createTaperedSegmentGeo(0.42, 0.065, 0.062, 0.044, 0.32, 12));
    const shin = new THREE.Mesh(shinGeo, pantsMat);
    shin.castShadow = true;
    kneeOrElbow.add(shin);

    // Ankle cuff
    const ankleCuff = new THREE.Mesh(track(new THREE.TorusGeometry(0.046, 0.011, 6, 12)), isCreator ? silverMetalMat : accentMat);
    ankleCuff.rotation.x = Math.PI / 2;
    ankleCuff.position.y = -0.39;
    kneeOrElbow.add(ankleCuff);

    const ankleOrWrist = new THREE.Group();
    ankleOrWrist.position.y = -0.42;
    kneeOrElbow.add(ankleOrWrist);

    // Sculpted Athletic Sneaker (grounded bottom = -0.11 relative to ankle => world y = 0!)
    const shoeGroup = new THREE.Group();
    ankleOrWrist.add(shoeGroup);

    // Upper heel & ankle collar
    const heel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.048, 0.052, 0.088, 12)), shoeUpperMat);
    heel.position.set(0, -0.04, -0.012);
    heel.scale.set(0.96, 1, 1.1);
    heel.castShadow = true;
    shoeGroup.add(heel);

    // Sculpted curved toe box
    const toe = new THREE.Mesh(track(new THREE.SphereGeometry(0.054, 12, 10)), shoeUpperMat);
    toe.position.set(0, -0.054, 0.078);
    toe.scale.set(0.92, 0.68, 1.55);
    toe.castShadow = true;
    shoeGroup.add(toe);

    // Raised padded tongue
    const tongue = new THREE.Mesh(track(new THREE.BoxGeometry(0.062, 0.045, 0.065)), accentMat);
    tongue.position.set(0, -0.018, 0.036);
    tongue.rotation.x = 0.55;
    shoeGroup.add(tongue);

    // Sculpted thick running midsole
    const midsole = new THREE.Mesh(track(new THREE.BoxGeometry(0.104, 0.028, 0.238)), shoeSoleMat);
    midsole.position.set(0, -0.086, 0.046);
    shoeGroup.add(midsole);

    // Glowing bottom rubber tread strip (sits at bottom y = -0.11)
    const outsole = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 0.018, 0.232)), soleGlowMat);
    outsole.position.set(0, -0.101, 0.046);
    shoeGroup.add(outsole);

    hipsPivot.add(hipOrShoulder);
    return { hipOrShoulder, kneeOrElbow, ankleOrWrist };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // --- Jetpack Power-Up Attachment (hidden until active) ---
  const jetpackGroup = new THREE.Group();
  jetpackGroup.visible = false;
  jetpackGroup.position.set(0, 0.3, -0.18);
  const jpCore = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.32, 0.13)), darkMetalMat);
  jetpackGroup.add(jpCore);
  const thrusterGeo = track(new THREE.CylinderGeometry(0.056, 0.075, 0.34, 12));
  const flameGeo = track(new THREE.ConeGeometry(0.07, 0.44, 10));
  const flameMat = track(
    new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.92 })
  );
  [-0.12, 0.12].forEach((tx) => {
    const t = new THREE.Mesh(thrusterGeo, silverMetalMat);
    t.position.set(tx, -0.02, 0);
    jetpackGroup.add(t);
    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.set(tx, -0.38, 0);
    flame.rotation.x = Math.PI;
    flame.name = 'jetpackFlame';
    jetpackGroup.add(flame);
  });
  spinePivot.add(jetpackGroup);

  // --- Energy Shield Dome (hidden until active) ---
  const shieldGeo = track(new THREE.IcosahedronGeometry(1.12, 1));
  const shieldMat = track(
    new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#38bdf8',
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0.28,
      wireframe: true,
      depthWrite: false,
    })
  );
  const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
  shieldMesh.position.y = 0.96;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  return {
    root,
    hipsPivot,
    spinePivot,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    secondaryHair,
    capeMesh,
    jetpackGroup,
    shieldMesh,
    glowMat,
    lastTime: 0,
    initialized: false,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

export interface CharacterAnimExtra {
  landingAmt?: number; // 0..1 knee-bend landing impact compression
  takeoffAmt?: number; // 0..1 upward athletic leap drive
}

/**
 * Smooth, frame-rate-independent biomechanical animation with exponential damping
 * across hips, phase-lagged thoracic spine twist, elbows, wrists, knees, ankles,
 * jump takeoff/landing absorption, hair, and cape.
 */
export function animateCharacter(
  rig: CharacterRig,
  state: CharacterAnimState,
  time: number,
  speedRatio = 1,
  laneTilt = 0,
  extra?: CharacterAnimExtra
): void {
  const {
    hipsPivot,
    spinePivot,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    secondaryHair,
    capeMesh,
    jetpackGroup,
    shieldMesh,
  } = rig;

  const dt = rig.initialized ? Math.min(0.06, Math.max(0.001, time - rig.lastTime)) : 0.016;
  rig.lastTime = time;
  const smooth = rig.initialized ? 15 : 100; // Instant on first frame, silky blended afterwards
  rig.initialized = true;

  const damp = (curr: number, target: number, lambda = smooth) =>
    THREE.MathUtils.damp(curr, target, lambda, dt);

  const landingAmt = THREE.MathUtils.clamp(extra?.landingAmt ?? 0, 0, 1);
  const takeoffAmt = THREE.MathUtils.clamp(extra?.takeoffAmt ?? 0, 0, 1);
  const clampedTilt = THREE.MathUtils.clamp(laneTilt, -1, 1);

  jetpackGroup.visible = state === 'jetpack';

  if (shieldMesh.visible) {
    shieldMesh.rotation.y = time * 1.4;
    shieldMesh.rotation.x = Math.sin(time * 2) * 0.14;
  }

  // Target joint angles
  let hipsY = 0.96;
  let hipsRotX = 0;
  let hipsRotY = 0;
  let hipsRotZ = 0;

  let spineRotX = 0;
  let spineRotY = 0;
  let spineRotZ = 0;

  let headRotX = 0;
  let headRotY = 0;
  let headRotZ = 0;

  let lArmX = 0, lArmZ = 0.12, lElbowX = -0.18, lWristX = 0;
  let rArmX = 0, rArmZ = -0.12, rElbowX = -0.18, rWristX = 0;

  let lLegX = 0, lKneeX = 0.06, lAnkleX = -0.04;
  let rLegX = 0, rKneeX = 0.06, rAnkleX = -0.04;

  let capeRotX = 0.12;
  let hairLagX = 0;

  if (state === 'run') {
    const freq = 8.4 + speedRatio * 3.8;
    const phase = time * freq;
    const stride = Math.sin(phase);
    const chestPhase = Math.sin(phase - 0.34); // Natural thoracic lag behind pelvis!
    const bounceRaw = Math.abs(Math.cos(phase));
    const bounce = Math.pow(bounceRaw, 1.3); // Crisp foot-contact dip, buoyant flight arc
    const speedLean = THREE.MathUtils.clamp((speedRatio - 0.7) * 0.09, 0, 0.12);

    // Subtle pelvic drop toward the stance leg + athletic forward run posture
    hipsY = 0.915 + bounce * 0.092;
    hipsRotX = 0.13 + speedLean;
    hipsRotY = -stride * 0.19;
    hipsRotZ = clampedTilt * 0.24 + Math.sin(phase) * 0.055;

    // Thoracic counter-rotation lagging slightly behind hips gives real human weight
    spineRotX = 0.16 + speedLean * 0.8 + bounceRaw * 0.03;
    spineRotY = chestPhase * 0.27 + clampedTilt * 0.16;
    spineRotZ = clampedTilt * 0.15 - Math.sin(phase) * 0.03;

    // Stabilize gaze cleanly down the tracks with subtle natural breathing nod
    headRotX = -(0.22 + speedLean) + Math.sin(phase * 2) * 0.025;
    headRotY = -spineRotY * 0.58 + clampedTilt * 0.12;
    headRotZ = -clampedTilt * 0.08;

    // Asymmetric human sprint legs: snappy high knee drive forward, strong push-off behind
    const lDrive = stride > 0 ? Math.pow(stride, 0.88) : stride * 0.78;
    const rDrive = -stride > 0 ? Math.pow(-stride, 0.88) : -stride * 0.78;
    lLegX = -lDrive * 0.94;
    rLegX = -rDrive * 0.94;

    // Deep knee fold during recovery swing, slight shock-absorb bend at stance
    lKneeX = stride > 0 ? 0.22 + Math.pow(stride, 1.25) * 1.18 : 0.2 + Math.abs(stride) * 0.52;
    rKneeX = -stride > 0 ? 0.22 + Math.pow(-stride, 1.25) * 1.18 : 0.2 + Math.abs(stride) * 0.52;

    // Ankle heel-strike into crisp toe push-off
    lAnkleX = stride > 0 ? -0.34 * stride : 0.3 * -stride;
    rAnkleX = -stride > 0 ? -0.34 * -stride : 0.3 * stride;

    // Opposite athletic arm swing with natural elbow fold & relaxed wrist follow-through
    const lSwing = Math.sin(phase - 0.12);
    const rSwing = -lSwing;
    lArmX = lSwing * 0.88;
    rArmX = rSwing * 0.88;
    lElbowX = -1.12 - Math.max(0, -lSwing) * 0.42 + Math.max(0, lSwing) * 0.22;
    rElbowX = -1.12 - Math.max(0, -rSwing) * 0.42 + Math.max(0, rSwing) * 0.22;
    lWristX = lSwing * 0.18;
    rWristX = rSwing * 0.18;
    lArmZ = 0.16 + Math.max(0, clampedTilt) * 0.1;
    rArmZ = -0.16 + Math.min(0, clampedTilt) * 0.1;

    capeRotX = 0.56 + bounce * 0.24 + speedRatio * 0.14;
    hairLagX = 0.28 + bounce * 0.2;

    // Overlay real landing shock absorption (knees bend, hips sink, arms widen slightly for balance!)
    if (landingAmt > 0.01) {
      hipsY -= landingAmt * 0.16;
      hipsRotX += landingAmt * 0.14;
      spineRotX += landingAmt * 0.2;
      headRotX -= landingAmt * 0.18;
      lLegX = THREE.MathUtils.lerp(lLegX, -0.45, landingAmt * 0.72);
      rLegX = THREE.MathUtils.lerp(rLegX, -0.42, landingAmt * 0.72);
      lKneeX = THREE.MathUtils.lerp(lKneeX, 0.92, landingAmt * 0.8);
      rKneeX = THREE.MathUtils.lerp(rKneeX, 0.88, landingAmt * 0.8);
      lArmZ += landingAmt * 0.24;
      rArmZ -= landingAmt * 0.24;
      hairLagX += landingAmt * 0.22;
      capeRotX -= landingAmt * 0.18;
    }
  } else if (state === 'jump') {
    const drive = takeoffAmt;
    hipsY = 1.03 - drive * 0.08;
    hipsRotX = 0.06 + drive * 0.1;
    hipsRotY = -0.1;
    hipsRotZ = clampedTilt * 0.26;

    spineRotX = 0.14 + drive * 0.08;
    spineRotY = 0.12 + clampedTilt * 0.14;
    headRotX = -0.2;
    headRotY = -0.08;

    // Expressive parkour hurdle leap (lead knee high, trail leg sweeping back)
    lLegX = -0.88 - drive * 0.12;
    lKneeX = 1.18;
    lAnkleX = -0.28;
    rLegX = 0.44 + drive * 0.16;
    rKneeX = 0.68;
    rAnkleX = 0.28;

    lArmX = -1.32;
    lElbowX = -0.82;
    lWristX = -0.15;
    rArmX = -0.35;
    rElbowX = -1.12;
    rWristX = 0.12;
    lArmZ = 0.28;
    rArmZ = -0.28;

    capeRotX = 0.92;
    hairLagX = 0.48;
  } else if (state === 'fall') {
    hipsY = 0.94;
    hipsRotX = 0.14;
    hipsRotY = 0.04;
    hipsRotZ = clampedTilt * 0.24;

    spineRotX = 0.22;
    spineRotZ = clampedTilt * 0.1;
    headRotX = -0.24;

    // Natural landing anticipation pose — knees slightly ready to absorb ground contact
    lLegX = -0.36;
    lKneeX = 0.56;
    lAnkleX = 0.12;
    rLegX = 0.14;
    rKneeX = 0.46;
    rAnkleX = 0.18;

    lArmX = -0.82;
    lElbowX = -0.62;
    rArmX = -0.76;
    rElbowX = -0.66;
    lArmZ = 0.52;
    rArmZ = -0.52;

    capeRotX = 1.12;
    hairLagX = 0.68;
  } else if (state === 'slide') {
    // Low dynamic parkour speed-slide clearing overhead gates cleanly
    hipsY = 0.34;
    hipsRotX = -0.92;
    hipsRotY = 0.22;
    hipsRotZ = clampedTilt * 0.18;

    spineRotX = -0.2;
    spineRotY = -0.18;
    headRotX = 0.84; // Keep eyes locked forward on upcoming rails!
    headRotY = 0.08;

    // Lead leg extended low with flexed foot, trailing leg tucked sharply underneath
    lLegX = 0.68;
    lKneeX = 0.2;
    lAnkleX = -0.26;
    rLegX = 0.94;
    rKneeX = 1.52;
    rAnkleX = 0.12;

    // Trailing arm sweeps low for balance, lead arm protects chest forward
    lArmX = 0.58;
    lElbowX = -0.58;
    rArmX = -0.36;
    rElbowX = -0.92;
    lArmZ = 0.48;
    rArmZ = -0.38;

    capeRotX = 0.36;
    hairLagX = -0.18;
  } else if (state === 'jetpack') {
    hipsY = 0.96 + Math.sin(time * 6.5) * 0.04;
    hipsRotX = 0.52;
    hipsRotZ = clampedTilt * 0.42;
    spineRotX = 0.24;
    spineRotZ = clampedTilt * 0.16;
    headRotX = -0.56;

    lLegX = 0.16 + Math.sin(time * 9) * 0.06;
    lKneeX = 0.3;
    rLegX = 0.24 - Math.sin(time * 9) * 0.06;
    rKneeX = 0.4;

    lArmX = -1.68;
    lElbowX = -0.48;
    rArmX = -1.68;
    rElbowX = -0.48;
    lArmZ = 0.28;
    rArmZ = -0.28;

    capeRotX = 0.18 + Math.sin(time * 16) * 0.1;
    hairLagX = 0.24 + Math.sin(time * 12) * 0.06;

    jetpackGroup.children.forEach((child) => {
      if (child.name === 'jetpackFlame') {
        child.scale.set(1, 0.86 + Math.sin(time * 42) * 0.26, 1);
      }
    });
  } else if (state === 'stumble') {
    hipsY = 0.82;
    hipsRotX = -0.28;
    hipsRotZ = Math.sin(time * 10) * 0.12;
    spineRotX = -0.18;
    headRotX = -0.14;

    lLegX = 0.32;
    lKneeX = 0.52;
    rLegX = -0.26;
    rKneeX = 0.38;
    lArmX = -1.48;
    lElbowX = -0.7;
    rArmX = -1.16;
    rElbowX = -0.8;

    capeRotX = 0.1;
  } else {
    // Relaxed, grounded athletic idle stance (Character Selection showcase)
    const breath = Math.sin(time * 2.0);
    const weightShift = Math.sin(time * 0.85) * 0.03;
    hipsY = 0.96 + breath * 0.008;
    hipsRotY = -0.06;
    hipsRotZ = weightShift;
    spineRotX = breath * 0.02;
    spineRotY = 0.07;
    spineRotZ = -weightShift * 0.7;
    headRotY = Math.sin(time * 0.9) * 0.12;
    headRotX = Math.sin(time * 1.35) * 0.028;

    lLegX = -0.05;
    lKneeX = 0.09;
    lAnkleX = -0.04;
    rLegX = 0.06;
    rKneeX = 0.12;
    rAnkleX = -0.05;

    lArmX = 0.06 + breath * 0.025;
    lArmZ = 0.15;
    lElbowX = -0.28;
    rArmX = -0.08 - breath * 0.025;
    rArmZ = -0.15;
    rElbowX = -0.32;

    capeRotX = 0.1 + Math.sin(time * 2.0) * 0.045;
    hairLagX = 0.04 + Math.sin(time * 2.2) * 0.022;
  }

  // Apply silky exponential damping across all joints
  const legRate = state === 'slide' ? 18 : landingAmt > 0.05 ? 22 : smooth;
  hipsPivot.position.y = damp(hipsPivot.position.y, hipsY, legRate);
  hipsPivot.rotation.x = damp(hipsPivot.rotation.x, hipsRotX);
  hipsPivot.rotation.y = damp(hipsPivot.rotation.y, hipsRotY);
  hipsPivot.rotation.z = damp(hipsPivot.rotation.z, hipsRotZ);

  spinePivot.rotation.x = damp(spinePivot.rotation.x, spineRotX);
  spinePivot.rotation.y = damp(spinePivot.rotation.y, spineRotY);
  spinePivot.rotation.z = damp(spinePivot.rotation.z, spineRotZ);

  headGroup.rotation.x = damp(headGroup.rotation.x, headRotX);
  headGroup.rotation.y = damp(headGroup.rotation.y, headRotY);
  headGroup.rotation.z = damp(headGroup.rotation.z, headRotZ);

  leftArm.hipOrShoulder.rotation.x = damp(leftArm.hipOrShoulder.rotation.x, lArmX);
  leftArm.hipOrShoulder.rotation.z = damp(leftArm.hipOrShoulder.rotation.z, lArmZ);
  leftArm.kneeOrElbow.rotation.x = damp(leftArm.kneeOrElbow.rotation.x, lElbowX);
  leftArm.ankleOrWrist.rotation.x = damp(leftArm.ankleOrWrist.rotation.x, lWristX);

  rightArm.hipOrShoulder.rotation.x = damp(rightArm.hipOrShoulder.rotation.x, rArmX);
  rightArm.hipOrShoulder.rotation.z = damp(rightArm.hipOrShoulder.rotation.z, rArmZ);
  rightArm.kneeOrElbow.rotation.x = damp(rightArm.kneeOrElbow.rotation.x, rElbowX);
  rightArm.ankleOrWrist.rotation.x = damp(rightArm.ankleOrWrist.rotation.x, rWristX);

  leftLeg.hipOrShoulder.rotation.x = damp(leftLeg.hipOrShoulder.rotation.x, lLegX, legRate);
  leftLeg.kneeOrElbow.rotation.x = damp(leftLeg.kneeOrElbow.rotation.x, lKneeX, legRate);
  leftLeg.ankleOrWrist.rotation.x = damp(leftLeg.ankleOrWrist.rotation.x, lAnkleX, legRate);

  rightLeg.hipOrShoulder.rotation.x = damp(rightLeg.hipOrShoulder.rotation.x, rLegX, legRate);
  rightLeg.kneeOrElbow.rotation.x = damp(rightLeg.kneeOrElbow.rotation.x, rKneeX, legRate);
  rightLeg.ankleOrWrist.rotation.x = damp(rightLeg.ankleOrWrist.rotation.x, rAnkleX, legRate);

  if (capeMesh) {
    capeMesh.rotation.x = damp(capeMesh.rotation.x, capeRotX, 9);
    capeMesh.rotation.z = damp(capeMesh.rotation.z, clampedTilt * 0.24, 9);
  }

  if (secondaryHair) {
    secondaryHair.forEach((h, i) => {
      h.rotation.x = damp(
        h.rotation.x,
        hairLagX + Math.sin(time * 7.5 + i) * (state === 'run' ? 0.085 : 0.02),
        9
      );
      h.rotation.z = damp(h.rotation.z, clampedTilt * 0.28, 9);
    });
  }
}
