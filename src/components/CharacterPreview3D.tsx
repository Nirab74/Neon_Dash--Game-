import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { CharacterConfig } from '../types/game';
import {
  animateCharacter,
  buildCharacterRig,
  type CharacterAnimState,
  type CharacterRig,
} from '../three/characters';

interface CharacterPreview3DProps {
  character: CharacterConfig;
  pose?: Extract<CharacterAnimState, 'idle' | 'run' | 'jump' | 'slide'>;
  cameraView?: 'full' | 'portrait';
  className?: string;
}

/**
 * High-fidelity interactive 3D studio showcase canvas for Character Selection.
 * Uses the exact same buildCharacterRig() used in gameplay so previews match 100%.
 */
export function CharacterPreview3D({
  character,
  pose = 'idle',
  cameraView = 'full',
  className = '',
}: CharacterPreview3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<CharacterRig | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const poseRef = useRef<CharacterAnimState>(pose);
  const viewRef = useRef<'full' | 'portrait'>(cameraView);
  const rotYRef = useRef(0.28);
  const dragRef = useRef<{ active: boolean; lastX: number }>({ active: false, lastX: 0 });
  const platformRingMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const rimLightRef = useRef<THREE.DirectionalLight | null>(null);

  poseRef.current = pose;
  viewRef.current = cameraView;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 1.32, 3.65);
    const lookCurrent = new THREE.Vector3(0, 0.96, 0);

    // Balanced studio 3-point portrait rig for crisp skin tone, eyes, hair & fabric folds
    scene.add(new THREE.HemisphereLight('#dbeafe', '#0f172a', 1.12));

    const key = new THREE.DirectionalLight('#fff5e4', 2.3);
    key.position.set(2.8, 4.6, 4.2);
    key.castShadow = !isSoftwareGl;
    key.shadow.mapSize.set(512, 512);
    key.shadow.bias = -0.0005;
    scene.add(key);

    const fill = new THREE.DirectionalLight('#bae6fd', 0.95);
    fill.position.set(-3.4, 2.4, 3.2);
    scene.add(fill);

    const rim = new THREE.DirectionalLight(character.emissiveColor, 1.65);
    rim.position.set(-2.5, 3.0, -3.5);
    rimLightRef.current = rim;
    scene.add(rim);

    // Multi-tiered metallic showcase pedestal
    const baseGeo = new THREE.CylinderGeometry(1.08, 1.24, 0.12, 36);
    const baseMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      metalness: 0.78,
      roughness: 0.28,
    });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = -0.06;
    base.receiveShadow = true;
    scene.add(base);

    const deckGeo = new THREE.CylinderGeometry(0.92, 0.95, 0.02, 36);
    const deckMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      metalness: 0.65,
      roughness: 0.38,
    });
    const deck = new THREE.Mesh(deckGeo, deckMat);
    deck.position.y = 0.005;
    deck.receiveShadow = true;
    scene.add(deck);

    const outerRingGeo = new THREE.TorusGeometry(1.09, 0.022, 8, 48);
    outerRingGeo.rotateX(Math.PI / 2);
    const ringMat = new THREE.MeshStandardMaterial({
      color: character.emissiveColor,
      emissive: character.emissiveColor,
      emissiveIntensity: 1.35,
      roughness: 0.18,
      metalness: 0.6,
    });
    platformRingMatRef.current = ringMat;
    const outerRing = new THREE.Mesh(outerRingGeo, ringMat);
    outerRing.position.y = 0.008;
    scene.add(outerRing);

    const innerRingGeo = new THREE.TorusGeometry(0.76, 0.01, 6, 48);
    innerRingGeo.rotateX(Math.PI / 2);
    const silverRingMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      metalness: 0.92,
      roughness: 0.2,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, silverRingMat);
    innerRing.position.y = 0.016;
    scene.add(innerRing);

    const onResize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const _camGoal = new THREE.Vector3();
    const _lookGoal = new THREE.Vector3();

    let frameId = 0;
    let disposed = false;
    let elapsed = 0;
    let last = performance.now();

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;

      if (!dragRef.current.active) {
        const autoSpin =
          viewRef.current === 'portrait' ? 0.12 : poseRef.current === 'run' ? 0.55 : 0.28;
        rotYRef.current += dt * autoSpin;
      }

      if (rigRef.current) {
        rigRef.current.root.rotation.y = rotYRef.current;
        animateCharacter(rigRef.current, poseRef.current, elapsed, 0.9, 0);
      }

      // Smoothly interpolate between full-body turntable and close-up face portrait!
      if (viewRef.current === 'portrait') {
        _camGoal.set(0, 1.68, 1.48);
        _lookGoal.set(0, 1.63, 0);
      } else if (poseRef.current === 'slide') {
        _camGoal.set(0.3, 1.0, 3.25);
        _lookGoal.set(0, 0.55, 0);
      } else {
        _camGoal.set(0, 1.32, 3.65);
        _lookGoal.set(0, 0.96, 0);
      }

      camera.position.lerp(_camGoal, 1 - Math.exp(-6.5 * dt));
      lookCurrent.lerp(_lookGoal, 1 - Math.exp(-6.5 * dt));
      camera.lookAt(lookCurrent);

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        frameId = window.setTimeout(tick, 85);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      if (rigRef.current) {
        scene.remove(rigRef.current.root);
        rigRef.current.dispose();
        rigRef.current = null;
      }
      baseGeo.dispose();
      baseMat.dispose();
      deckGeo.dispose();
      deckMat.dispose();
      outerRingGeo.dispose();
      innerRingGeo.dispose();
      ringMat.dispose();
      silverRingMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Swap 3D character mesh & accent rim lights smoothly when focused character changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (rigRef.current) {
      scene.remove(rigRef.current.root);
      rigRef.current.dispose();
    }
    const rig = buildCharacterRig(character);
    rig.root.rotation.y = rotYRef.current;
    scene.add(rig.root);
    rigRef.current = rig;

    if (platformRingMatRef.current) {
      platformRingMatRef.current.color.set(character.emissiveColor);
      platformRingMatRef.current.emissive.set(character.emissiveColor);
    }
    if (rimLightRef.current) {
      rimLightRef.current.color.set(character.emissiveColor);
    }
    // Reset to flattering front-3/4 angle when clicking a new character
    rotYRef.current = 0.24;
  }, [character]);

  return (
    <div
      ref={mountRef}
      className={`relative select-none touch-none cursor-grab active:cursor-grabbing ${className}`}
      onPointerDown={(e) => {
        dragRef.current.active = true;
        dragRef.current.lastX = e.clientX;
      }}
      onPointerMove={(e) => {
        if (!dragRef.current.active) return;
        const dx = e.clientX - dragRef.current.lastX;
        dragRef.current.lastX = e.clientX;
        rotYRef.current += dx * 0.012;
      }}
      onPointerUp={() => {
        dragRef.current.active = false;
      }}
      onPointerLeave={() => {
        dragRef.current.active = false;
      }}
      title="Drag to rotate character"
    />
  );
}
