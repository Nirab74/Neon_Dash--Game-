import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  getCharacterById,
  getPowerUpDuration,
  getTrailById,
} from '../data/catalog';
import type {
  ActivePowerUpHUD,
  GameSettings,
  GraphicsQuality,
  HudSnapshot,
  PowerUpType,
  RunSummary,
  ToastEvent,
  TrailId,
} from '../types/game';
import { audioEngine } from '../audio/AudioEngine';
import {
  animateCharacter,
  buildCharacterRig,
  type CharacterAnimState,
  type CharacterRig,
} from './characters';
import {
  BRIDGE_INNER_HEIGHT,
  TUNNEL_INNER_HALF_WIDTH,
  TUNNEL_INNER_HEIGHT,
  buildLowBarrier,
  buildOverheadGate,
  buildPowerUpMesh,
  buildRoadblock,
  buildScenerySegment,
  buildSignatureCollectible,
  buildTrain,
  createSharedPropResources,
  type SharedPropResources,
} from './props';
import {
  createProceduralTexturePack,
  type ProceduralTexturePack,
} from './textures';

const LANE_WIDTH = 2.6;
const LANE_X = [-LANE_WIDTH, 0, LANE_WIDTH];
const SEGMENT_LENGTH = 26;
const BASE_SPEED = 16.0; // Comfortable, inviting starting pace
const MAX_SPEED = 42;
const GRAVITY = 36; // Smooth hangtime (~0.82s airtime, ~3.0m peak)
const JUMP_VELOCITY = 14.8;
const SLIDE_DURATION = 0.78;
const JETPACK_HEIGHT = 5.8;

type ObstacleKind = 'barrier' | 'overhead' | 'roadblock' | 'train' | 'trainRamp' | 'movingTrain';

interface ActiveObstacle {
  kind: ObstacleKind;
  lane: number;
  mesh: THREE.Group;
  z: number;
  length: number;
  width: number;
  height: number;
  bottomY: number;
  hasRamp?: boolean;
  extraSpeed?: number;
  hitIgnored?: boolean;
  nearMissAwarded?: boolean;
}

type CollectibleKind = 'coin' | 'rare' | 'signature' | PowerUpType;

interface ActiveCollectible {
  kind: CollectibleKind;
  mesh: THREE.Object3D;
  lane: number;
  x: number;
  y: number;
  z: number;
  baseY: number;
  phase: number;
  collected: boolean;
}

interface ParticleItem {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  active: boolean;
}

interface SceneryChunk {
  group: THREE.Group;
  trackMesh: THREE.Mesh;
  z: number;
  index: number;
  isTunnel: boolean;
  hasBridge: boolean;
}

export interface GameEngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onGameOver: (summary: RunSummary) => void;
  onToast: (toast: ToastEvent) => void;
  onPauseRequest: () => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

export interface EngineRunConfig {
  characterId: string;
  trailId: TrailId;
  bestScore: number;
  powerUpLevels: Record<PowerUpType, number>;
  headstartCharges: number;
  shieldCharges: number;
  settings: GameSettings;
}

export class GameEngine {
  private container: HTMLElement;
  private callbacks: GameEngineCallbacks;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private textures!: ProceduralTexturePack;
  private props!: SharedPropResources;
  private isSoftwareGl = false;

  private keyLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;
  private tunnelLight!: THREE.PointLight;
  private tunnelBlend = 0;
  private camCeilingCap = 99;
  private readonly _fogOutside = new THREE.Color('#1b1a3b');
  private readonly _fogTunnel = new THREE.Color('#15243e');
  private readonly _hemiGroundOutside = new THREE.Color('#2e1065');
  private readonly _hemiGroundTunnel = new THREE.Color('#3a4a63');

  private playerRoot = new THREE.Group();
  private playerRig: CharacterRig | null = null;
  private currentCharacterId = '';
  private shadowPlane!: THREE.Mesh;
  private speedLinesGroup = new THREE.Group();

  private sceneryChunks: SceneryChunk[] = [];
  private obstacles: ActiveObstacle[] = [];
  private collectibles: ActiveCollectible[] = [];
  private particles: ParticleItem[] = [];
  private particleGeo!: THREE.BoxGeometry;

  private mode: 'menu' | 'playing' | 'paused' | 'gameover' = 'menu';
  private frameId = 0;
  private lastTime = 0;
  private elapsedTime = 0;
  private disposed = false;

  // Player physics
  private lane = 1;
  private playerX = 0;
  private playerY = 0;
  private playerVelY = 0;
  private isGrounded = true;
  private groundY = 0;
  private slideTimer = 0;
  private stumbleTimer = 0;
  private invulnTimer = 0;
  private coyoteTimer = 0;
  private landingTimer = 0;
  private landingStrength = 0;
  private takeoffTimer = 0;
  private nearMissCooldown = 0;
  private bufferedLaneDelta = 0;
  private bufferedJump = false;
  private bufferedSlide = false;

  // Run state
  private speed = BASE_SPEED;
  private distance = 0;
  private score = 0;
  private coins = 0;
  private rareCount = 0;
  private signatureCount = 0;
  private jumps = 0;
  private slides = 0;
  private powerUpsCollected = 0;
  private comboStreak = 0;
  private comboTimer = 0;
  private runStartTime = 0;
  private nextSpawnZ = -48;
  private patternCount = 0;
  private hudEmitAccum = 0;
  private trailEmitAccum = 0;
  private cameraShake = 0;
  private toastId = 1;

  // Active power-ups map (remaining / total duration)
  private activePowerUps: Map<PowerUpType, { remaining: number; duration: number }> = new Map();

  // Config synced from React
  private config: EngineRunConfig;

  // Reusable scratch math (zero GC in loop)
  private readonly _camTarget = new THREE.Vector3();
  private readonly _lookTarget = new THREE.Vector3();

  // Bound event listeners
  private onResizeBound: () => void;
  private onOrientationChangeBound: () => void;
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onBlurBound: () => void;
  private onContextLostBound: (e: Event) => void;
  private onContextRestoredBound: () => void;
  private onTouchStartBound: (e: TouchEvent) => void;
  private onTouchMoveBound: (e: TouchEvent) => void;
  private onTouchEndBound: (e: TouchEvent) => void;
  private onTouchCancelBound: () => void;
  private activeTouchId: number | null = null;
  private touchHandled = false;
  private touchStartX = 0;
  private touchStartY = 0;
  private touchStartTime = 0;
  private resizeTimers: number[] = [];

  constructor(
    container: HTMLElement,
    initialConfig: EngineRunConfig,
    callbacks: GameEngineCallbacks
  ) {
    this.container = container;
    this.config = { ...initialConfig };
    this.callbacks = callbacks;

    this.onResizeBound = () => this.handleResize();
    this.onOrientationChangeBound = () => this.handleOrientationChange();
    this.onKeyDownBound = (e) => this.handleKeyDown(e);
    this.onBlurBound = () => {
      if (this.mode === 'playing' && this.config.settings.autoPause) {
        this.callbacks.onPauseRequest();
      }
    };
    this.onContextLostBound = (e) => {
      e.preventDefault();
      this.callbacks.onContextLost?.();
    };
    this.onContextRestoredBound = () => {
      this.lastTime = performance.now();
      this.handleResize();
      this.callbacks.onContextRestored?.();
    };
    this.onTouchStartBound = (e) => this.handleTouchStart(e);
    this.onTouchMoveBound = (e) => this.handleTouchMove(e);
    this.onTouchEndBound = (e) => this.handleTouchEnd(e);
    this.onTouchCancelBound = () => this.resetTouchGesture();

    this.initScene();
    this.attachEvents();
    this.lastTime = performance.now();
    this.scheduleNextFrame();
  }

  private detectSoftwareGl(): boolean {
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
  }

  private initScene(): void {
    this.isSoftwareGl = this.detectSoftwareGl();
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setSize(width, height);
    this.applyQualityToRenderer(this.config.settings.graphicsQuality);

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    this.textures = createProceduralTexturePack(this.renderer);
    this.props = createSharedPropResources(this.textures);

    this.scene.background = this.textures.skyGradient;
    this.scene.fog = new THREE.FogExp2('#1b1a3b', this.getFogDensity(this.config.settings.graphicsQuality));

    // Procedural studio environment reflections so metallic coins & rails shine crisply
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 220);
    this.camera.position.set(0, 3.7, 6.8);
    this.camera.lookAt(0, 1.65, -18);

    // Balanced 3-point warm/cool lighting rig
    this.hemiLight = new THREE.HemisphereLight('#93c5fd', '#2e1065', 0.95);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#ffe8c2', 1.85);
    this.keyLight.position.set(16, 28, 18);
    this.keyLight.castShadow = !this.isSoftwareGl && this.config.settings.graphicsQuality !== 'low';
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 90;
    const d = 24;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight('#38bdf8', 0.95);
    this.rimLight.position.set(-14, 12, -26);
    this.scene.add(this.rimLight);

    // Single pre-allocated interior fill light (fades smoothly in/out inside tunnels — zero shader stalls)
    this.tunnelLight = new THREE.PointLight('#bae6fd', 0, 38, 1.25);
    this.tunnelLight.position.set(0, 5.2, -2.5);
    this.scene.add(this.tunnelLight);

    // Player group + contact shadow
    this.scene.add(this.playerRoot);
    const shadowGeo = new THREE.PlaneGeometry(1.7, 1.7);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    });
    this.shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowPlane.position.y = 0.03;
    this.scene.add(this.shadowPlane);

    // Build initial character
    this.setCharacter(this.config.characterId);

    // Build speed lines (visible during Speed Boost / Jetpack / High speed)
    this.initSpeedLines();

    // Build reusable particle pool
    this.initParticles();

    // Build scrolling urban railway chunks
    this.rebuildScenery();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private getFogDensity(quality: GraphicsQuality): number {
    if (quality === 'low') return 0.014;
    if (quality === 'high') return 0.0085;
    return 0.0108;
  }

  private applyQualityToRenderer(quality: GraphicsQuality): void {
    const dprCap = quality === 'high' ? 2 : quality === 'medium' ? 1.5 : 1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, dprCap));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && quality !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if (this.scene && this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = this.getFogDensity(quality);
    }
    if (this.keyLight) {
      this.keyLight.castShadow = !this.isSoftwareGl && quality !== 'low';
    }
  }

  private initSpeedLines(): void {
    const lineGeo = new THREE.BoxGeometry(0.05, 0.05, 4.5);
    const lineMat = new THREE.MeshBasicMaterial({
      color: '#67e8f9',
      transparent: true,
      opacity: 0.55,
    });
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(lineGeo, lineMat);
      const side = i % 2 === 0 ? -1 : 1;
      m.position.set(
        side * (4.6 + Math.random() * 4.5),
        1.2 + Math.random() * 6.5,
        -Math.random() * 45
      );
      this.speedLinesGroup.add(m);
    }
    this.speedLinesGroup.visible = false;
    this.scene.add(this.speedLinesGroup);
  }

  private initParticles(): void {
    this.particleGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const count = 68;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.4,
        active: false,
      });
    }
  }

  private spawnBurst(x: number, y: number, z: number, color: string, count = 8, speed = 5.5): void {
    if (this.config.settings.graphicsQuality === 'low') {
      count = Math.max(3, Math.floor(count * 0.5));
    }
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.life = 0;
        p.maxLife = 0.28 + Math.random() * 0.28;
        p.mesh.position.set(x, y, z);
        p.mesh.scale.setScalar(0.8 + Math.random() * 0.65);
        p.mesh.visible = true;
        (p.mesh.material as THREE.MeshBasicMaterial).color.set(color);
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = 1;
        const a = Math.random() * Math.PI * 2;
        const spd = speed * (0.45 + Math.random() * 0.75);
        p.vx = Math.cos(a) * spd;
        p.vy = 1.5 + Math.random() * spd * 0.9;
        p.vz = Math.sin(a) * spd + 2;
        spawned++;
      }
    }
  }

  private rebuildScenery(): void {
    this.sceneryChunks.forEach((c) => this.scene.remove(c.group));
    this.sceneryChunks = [];

    const chunkCount = this.config.settings.graphicsQuality === 'low' ? 6 : 8;
    const trackGeo = new THREE.PlaneGeometry(9.2, SEGMENT_LENGTH);
    trackGeo.rotateX(-Math.PI / 2);
    const trackMat = new THREE.MeshStandardMaterial({
      map: this.textures.trackBed,
      roughness: 0.82,
      metalness: 0.14,
    });

    for (let i = 0; i < chunkCount; i++) {
      const group = new THREE.Group();
      const trackMesh = new THREE.Mesh(trackGeo, trackMat);
      trackMesh.receiveShadow = true;
      group.add(trackMesh);

      const propsGroup = buildScenerySegment(
        this.props,
        SEGMENT_LENGTH,
        i,
        this.config.settings.graphicsQuality
      );
      group.add(propsGroup);

      const isTunnel = i % 5 === 2;
      const hasBridge = !isTunnel && i % 4 === 1;
      const z = SEGMENT_LENGTH * 0.8 - i * SEGMENT_LENGTH;
      group.position.z = z;
      this.scene.add(group);
      this.sceneryChunks.push({ group, trackMesh, z, index: i, isTunnel, hasBridge });
    }
  }

  public setCharacter(characterId: string): void {
    if (this.currentCharacterId === characterId && this.playerRig) return;
    if (this.playerRig) {
      this.playerRoot.remove(this.playerRig.root);
      this.playerRig.dispose();
    }
    this.currentCharacterId = characterId;
    const cfg = getCharacterById(characterId);
    this.playerRig = buildCharacterRig(cfg);
    // Orient character facing forward along -Z
    this.playerRig.root.rotation.y = Math.PI;
    this.playerRoot.add(this.playerRig.root);
  }

  public updateConfig(next: EngineRunConfig): void {
    const qualityChanged =
      next.settings.graphicsQuality !== this.config.settings.graphicsQuality;
    const charChanged = next.characterId !== this.currentCharacterId;
    this.config = { ...next };
    audioEngine.applySettings(next.settings);
    if (charChanged) {
      this.setCharacter(next.characterId);
    }
    if (qualityChanged) {
      this.applyQualityToRenderer(next.settings.graphicsQuality);
      this.rebuildScenery();
    }
  }

  public setMode(mode: 'menu' | 'playing' | 'paused' | 'gameover'): void {
    this.mode = mode;
    if (mode === 'menu') {
      audioEngine.setMusicMode('menu');
      this.clearRunObjects();
      this.lane = 1;
      this.playerX = 0;
      this.playerY = 0;
      this.playerRoot.position.set(0, 0, 0);
      if (this.playerRig) {
        this.playerRig.shieldMesh.visible = false;
        this.playerRig.jetpackGroup.visible = false;
      }
      this.speed = 11;
    } else if (mode === 'paused') {
      audioEngine.setMusicMode('paused');
    } else if (mode === 'playing') {
      audioEngine.setMusicMode('playing');
      this.lastTime = performance.now();
    }
  }

  public startRun(): void {
    this.clearRunObjects();
    this.mode = 'playing';
    audioEngine.unlock();
    audioEngine.setMusicMode('playing');

    this.lane = 1;
    this.playerX = 0;
    this.playerY = 0;
    this.playerVelY = 0;
    this.groundY = 0;
    this.isGrounded = true;
    this.slideTimer = 0;
    this.stumbleTimer = 0;
    this.invulnTimer = 0;
    this.coyoteTimer = 0;
    this.landingTimer = 0;
    this.landingStrength = 0;
    this.takeoffTimer = 0;
    this.nearMissCooldown = 0;
    this.bufferedLaneDelta = 0;
    this.bufferedJump = false;
    this.bufferedSlide = false;

    this.speed = BASE_SPEED;
    this.distance = 0;
    this.score = 0;
    this.coins = 0;
    this.rareCount = 0;
    this.signatureCount = 0;
    this.jumps = 0;
    this.slides = 0;
    this.powerUpsCollected = 0;
    this.comboStreak = 0;
    this.comboTimer = 0;
    this.runStartTime = performance.now();
    this.nextSpawnZ = -34;
    this.patternCount = 0;
    this.cameraShake = 0;
    this.activePowerUps.clear();
    if (this.playerRig) {
      this.playerRig.shieldMesh.visible = false;
      this.playerRig.jetpackGroup.visible = false;
    }

    // Seed initial friendly coin runway and early patterns
    this.spawnCoinLine(1, -14, 5, 0.95);
    while (this.nextSpawnZ > -145) {
      this.spawnNextPattern();
    }

    this.lastTime = performance.now();
    this.emitHud();
  }

  public activateHeadstart(): boolean {
    if (this.mode !== 'playing') return false;
    if (this.activePowerUps.has('jetpack')) return false;
    this.activatePowerUp('jetpack', true);
    this.activatePowerUp('boost', true);
    this.callbacks.onToast({
      id: this.toastId++,
      title: 'Headstart Activated',
      subtitle: 'Sky surge engaged',
      accent: 'amber',
    });
    return true;
  }

  public activateShieldCharge(): boolean {
    if (this.mode !== 'playing') return false;
    this.activatePowerUp('shield', true);
    this.callbacks.onToast({
      id: this.toastId++,
      title: 'Shield Equipped',
      subtitle: 'Protected from one hit',
      accent: 'cyan',
    });
    return true;
  }

  private clearRunObjects(): void {
    this.obstacles.forEach((o) => this.scene.remove(o.mesh));
    this.obstacles = [];
    this.collectibles.forEach((c) => this.scene.remove(c.mesh));
    this.collectibles = [];
    this.activePowerUps.clear();
    this.particles.forEach((p) => {
      p.active = false;
      p.mesh.visible = false;
    });
    this.speedLinesGroup.visible = false;
  }

  private attachEvents(): void {
    window.addEventListener('resize', this.onResizeBound);
    window.addEventListener('orientationchange', this.onOrientationChangeBound);
    window.visualViewport?.addEventListener('resize', this.onResizeBound);
    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('blur', this.onBlurBound);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestoredBound);
    this.renderer.domElement.addEventListener('touchstart', this.onTouchStartBound, { passive: false });
    this.renderer.domElement.addEventListener('touchmove', this.onTouchMoveBound, { passive: false });
    this.renderer.domElement.addEventListener('touchend', this.onTouchEndBound, { passive: true });
    this.renderer.domElement.addEventListener('touchcancel', this.onTouchCancelBound, { passive: true });
  }

  private getPortraitFactor(): number {
    const aspect = this.camera.aspect || 1;
    // Smoothly ramps from 0 at ~landscape/square (1.05) to 1 on narrow portrait phones (0.50)
    return THREE.MathUtils.clamp((1.05 - aspect) / 0.55, 0, 1);
  }

  private handleOrientationChange(): void {
    this.handleResize();
    // Re-measure after mobile browser toolbars settle post-rotation
    const t1 = window.setTimeout(() => this.handleResize(), 120);
    const t2 = window.setTimeout(() => this.handleResize(), 320);
    this.resizeTimers.push(t1, t2);
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth || window.visualViewport?.width || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.visualViewport?.height || window.innerHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      if (this.mode === 'playing' || this.mode === 'paused') {
        e.preventDefault();
        this.callbacks.onPauseRequest();
      }
      return;
    }
    if (this.mode !== 'playing') return;

    const key = e.key.toLowerCase();
    if (key === 'a' || e.key === 'ArrowLeft') {
      e.preventDefault();
      this.moveLane(-1);
    } else if (key === 'd' || e.key === 'ArrowRight') {
      e.preventDefault();
      this.moveLane(1);
    } else if (key === 'w' || e.key === 'ArrowUp' || e.code === 'Space') {
      e.preventDefault();
      this.triggerJump();
    } else if (key === 's' || e.key === 'ArrowDown') {
      e.preventDefault();
      this.triggerSlide();
    }
  }

  private getSwipeThreshold(): number {
    const minDim = Math.min(
      this.container.clientWidth || window.innerWidth,
      this.container.clientHeight || window.innerHeight
    );
    return Math.max(24, Math.min(44, minDim * 0.065));
  }

  private resetTouchGesture(): void {
    this.activeTouchId = null;
    this.touchHandled = false;
  }

  private findTouchById(list: TouchList, id: number): Touch | null {
    for (let i = 0; i < list.length; i++) {
      if (list[i].identifier === id) return list[i];
    }
    return null;
  }

  private fireSwipeAction(dx: number, dy: number): void {
    if (Math.abs(dx) > Math.abs(dy)) {
      this.moveLane(dx > 0 ? 1 : -1);
    } else {
      if (dy < 0) this.triggerJump();
      else this.triggerSlide();
    }
    this.touchHandled = true;
  }

  private handleTouchStart(e: TouchEvent): void {
    if (this.mode !== 'playing') return;
    // Prevent unwanted page scroll / callouts on the active gameplay canvas
    if (e.cancelable) e.preventDefault();
    if (this.activeTouchId !== null || e.changedTouches.length === 0) return;

    const touch = e.changedTouches[0];
    this.activeTouchId = touch.identifier;
    this.touchHandled = false;
    this.touchStartX = touch.clientX;
    this.touchStartY = touch.clientY;
    this.touchStartTime = performance.now();
  }

  private handleTouchMove(e: TouchEvent): void {
    if (this.mode !== 'playing') return;
    // Block Safari/Chrome pull-to-refresh, scroll, and rubber-band bounce while running
    if (e.cancelable) e.preventDefault();
    if (this.activeTouchId === null || this.touchHandled) return;

    const touch = this.findTouchById(e.touches, this.activeTouchId);
    if (!touch) return;

    const dx = touch.clientX - this.touchStartX;
    const dy = touch.clientY - this.touchStartY;
    const threshold = this.getSwipeThreshold();
    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    // Fire immediately upon crossing threshold for arcade-snappy mobile response
    this.fireSwipeAction(dx, dy);
  }

  private handleTouchEnd(e: TouchEvent): void {
    if (this.activeTouchId === null) return;
    const touch = this.findTouchById(e.changedTouches, this.activeTouchId);
    if (!touch) return;

    if (this.mode === 'playing' && !this.touchHandled) {
      const dx = touch.clientX - this.touchStartX;
      const dy = touch.clientY - this.touchStartY;
      const dt = performance.now() - this.touchStartTime;
      const threshold = this.getSwipeThreshold() * 0.85;
      if (dt <= 500 && (Math.abs(dx) >= threshold || Math.abs(dy) >= threshold)) {
        this.fireSwipeAction(dx, dy);
      }
    }

    this.resetTouchGesture();
  }

  public moveLane(delta: -1 | 1): void {
    if (this.mode !== 'playing') return;
    const target = Math.max(0, Math.min(2, this.lane + delta));
    if (target !== this.lane) {
      this.lane = target;
      audioEngine.playLaneSwitch();
    } else {
      this.bufferedLaneDelta = delta;
    }
  }

  public triggerJump(): void {
    if (this.mode !== 'playing') return;
    if (this.activePowerUps.has('jetpack')) return;
    if (this.isGrounded || this.coyoteTimer > 0) {
      this.playerVelY = JUMP_VELOCITY;
      this.isGrounded = false;
      this.coyoteTimer = 0;
      this.slideTimer = 0;
      this.takeoffTimer = 0.14;
      this.landingTimer = 0;
      this.jumps++;
      audioEngine.playJump();
      this.spawnBurst(this.playerX, this.playerY + 0.15, 0, '#67e8f9', 5, 3.0);
    } else {
      this.bufferedJump = true;
    }
  }

  public triggerSlide(): void {
    if (this.mode !== 'playing') return;
    if (this.activePowerUps.has('jetpack')) return;
    if (!this.isGrounded) {
      // Fast-fall slam into slide!
      this.playerVelY = Math.min(this.playerVelY, -24);
      this.bufferedSlide = true;
    } else {
      this.slideTimer = SLIDE_DURATION;
      this.slides++;
      audioEngine.playSlide();
      this.spawnBurst(this.playerX, this.playerY + 0.18, 0.3, '#f59e0b', 4, 2.8);
    }
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(() => this.tick(), 65);
        }
      };
      this.frameId = window.setTimeout(poll, 6);
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    if (this.mode !== 'paused') {
      this.elapsedTime += dt;
      this.update(dt);
    }

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  }

  private update(dt: number): void {
    const isPlaying = this.mode === 'playing';
    const isJetpack = this.activePowerUps.has('jetpack');
    const isBoost = this.activePowerUps.has('boost');

    let effectiveSpeed = isPlaying ? this.speed : this.mode === 'gameover' ? 0 : 10.5;
    if (isPlaying && isBoost) effectiveSpeed = Math.min(MAX_SPEED + 14, this.speed * 1.48);
    if (isPlaying && isJetpack) effectiveSpeed = Math.max(effectiveSpeed, this.speed * 1.28);

    // Move scenery chunks seamlessly forward
    for (const chunk of this.sceneryChunks) {
      chunk.z += effectiveSpeed * dt;
      chunk.group.position.z = chunk.z;
    }
    const maxBehind = SEGMENT_LENGTH * 1.25;
    let minZ = Infinity;
    for (const c of this.sceneryChunks) {
      if (c.z < minZ) minZ = c.z;
    }
    for (const chunk of this.sceneryChunks) {
      if (chunk.z > maxBehind) {
        chunk.z = minZ - SEGMENT_LENGTH;
        chunk.group.position.z = chunk.z;
        minZ = chunk.z;
      }
    }

    if (this.mode === 'menu') {
      // Gentle living showcase camera framing character + neon railway city
      this.playerX = THREE.MathUtils.damp(this.playerX, 0, 6, dt);
      this.playerRoot.position.set(this.playerX, 0, 0);
      this.shadowPlane.position.set(this.playerX, 0.03, 0);
      this.shadowPlane.scale.setScalar(1);
      if (this.playerRig) {
        animateCharacter(this.playerRig, 'run', this.elapsedTime, 0.7, 0);
      }
      const portrait = this.getPortraitFactor();
      const targetMenuZ = 6.2 + portrait * 2.2;
      const env = this.evaluateEnvironmentBounds(targetMenuZ);
      this.updateTunnelLighting(dt, env.targetTunnelBlend);
      this._camTarget.set(
        Math.sin(this.elapsedTime * 0.35) * (0.95 - portrait * 0.35),
        Math.min(2.9 + portrait * 0.45 + Math.sin(this.elapsedTime * 0.5) * 0.18, env.rawMaxCamY),
        targetMenuZ
      );
      this.camera.position.lerp(this._camTarget, 1 - Math.exp(-3 * dt));
      this.applyCameraSafetyClamp(env.rawMaxCamY, env.inTunnelWallZone);
      this._lookTarget.set(0, 1.55, -18);
      this.camera.lookAt(this._lookTarget);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 48 + portrait * 12, 5, dt);
      this.camera.updateProjectionMatrix();
      return;
    }

    if (this.mode === 'gameover') {
      if (this.playerRig) {
        animateCharacter(this.playerRig, 'stumble', this.elapsedTime, 0, 0);
      }
      this.updateParticles(dt);
      this.cameraShake = Math.max(0, this.cameraShake - dt * 2.4);
      const sx = (Math.random() - 0.5) * this.cameraShake;
      const sy = (Math.random() - 0.5) * this.cameraShake;
      const portrait = this.getPortraitFactor();
      const targetGoZ = 9.2 + portrait * 2.5;
      const env = this.evaluateEnvironmentBounds(targetGoZ);
      this.updateTunnelLighting(dt, env.targetTunnelBlend);
      this.camera.position.set(
        this.playerX * 0.4 + sx,
        Math.min(4.6 + portrait * 0.5 + sy, env.rawMaxCamY),
        targetGoZ
      );
      this.applyCameraSafetyClamp(env.rawMaxCamY, env.inTunnelWallZone);
      this.camera.lookAt(this.playerX * 0.4, 1.2, -2);
      return;
    }

    // --- PLAYING ---
    // Smooth, beginner-friendly speed curve that ramps gradually with distance
    this.speed = Math.min(MAX_SPEED, BASE_SPEED + this.distance * 0.0085);
    this.distance += effectiveSpeed * dt;
    const scoreMult = this.activePowerUps.has('multiplier') ? 2 : 1;
    this.score += effectiveSpeed * dt * 1.35 * scoreMult;

    // Power-up timers
    for (const [type, state] of this.activePowerUps.entries()) {
      state.remaining -= dt;
      if (state.remaining <= 0) {
        this.activePowerUps.delete(type);
        if (type === 'shield' && this.playerRig) {
          this.playerRig.shieldMesh.visible = false;
        }
        if (type === 'jetpack') {
          this.isGrounded = false;
          this.playerVelY = -2;
          this.invulnTimer = Math.max(this.invulnTimer, 1.2);
        }
      }
    }

    if (this.playerRig) {
      this.playerRig.shieldMesh.visible = this.activePowerUps.has('shield');
    }

    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.stumbleTimer > 0) this.stumbleTimer -= dt;
    if (this.coyoteTimer > 0) this.coyoteTimer -= dt;
    if (this.landingTimer > 0) this.landingTimer -= dt;
    if (this.takeoffTimer > 0) this.takeoffTimer -= dt;
    if (this.nearMissCooldown > 0) this.nearMissCooldown -= dt;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboStreak = 0;
    }

    // Move obstacles & spawn ahead
    this.nextSpawnZ += effectiveSpeed * dt;
    while (this.nextSpawnZ > -148) {
      this.spawnNextPattern();
    }

    // Smooth, natural horizontal lane easing with expressive body lean
    const targetX = LANE_X[this.lane];
    const prevX = this.playerX;
    this.playerX = THREE.MathUtils.damp(this.playerX, targetX, 13.5, dt);
    const laneTilt = THREE.MathUtils.clamp((prevX - this.playerX) * 4.2, -1, 1);

    // Move obstacles and compute roof/ramp ground height under player
    let surfaceUnderPlayer = 0;
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      const obsMove = effectiveSpeed + (obs.extraSpeed ?? 0);
      obs.z += obsMove * dt;
      obs.mesh.position.z = obs.z;

      // Check walkable train ramps & roofs
      if (obs.kind === 'train' || obs.kind === 'trainRamp' || obs.kind === 'movingTrain') {
        const halfL = obs.length / 2;
        const laneMatch = Math.abs(this.playerX - LANE_X[obs.lane]) < 1.15;
        if (laneMatch) {
          // On top of train roof
          if (obs.z - halfL <= 0.35 && obs.z + halfL >= -0.35) {
            if (this.playerY >= obs.height - 0.72) {
              surfaceUnderPlayer = Math.max(surfaceUnderPlayer, obs.height);
            }
          }
          // On front ramp sloped up to roof
          if (obs.hasRamp) {
            const rampStart = obs.z + halfL + 5.6;
            const rampEnd = obs.z + halfL;
            if (0 >= rampEnd - 0.25 && 0 <= rampStart + 0.25) {
              const t = THREE.MathUtils.clamp((rampStart - 0) / 5.6, 0, 1);
              const rampY = t * obs.height;
              if (this.playerY >= rampY - 0.95) {
                surfaceUnderPlayer = Math.max(surfaceUnderPlayer, rampY);
              }
            }
          }
        }
      }

      if (obs.z > 24) {
        this.scene.remove(obs.mesh);
        this.obstacles.splice(i, 1);
      }
    }
    this.groundY = surfaceUnderPlayer;

    // Vertical physics
    if (isJetpack) {
      this.playerY = THREE.MathUtils.damp(this.playerY, JETPACK_HEIGHT, 6, dt);
      this.playerVelY = 0;
      this.isGrounded = false;
      this.slideTimer = 0;
      // Jetpack thruster particles
      this.trailEmitAccum += dt;
      if (this.trailEmitAccum > 0.035) {
        this.trailEmitAccum = 0;
        this.spawnBurst(this.playerX - 0.16, this.playerY + 0.65, 0.35, '#fbbf24', 1, 1.8);
        this.spawnBurst(this.playerX + 0.16, this.playerY + 0.65, 0.35, '#f97316', 1, 1.8);
      }
    } else {
      if (this.slideTimer > 0) this.slideTimer -= dt;

      const wasGrounded = this.isGrounded;
      if (!this.isGrounded || this.playerY > this.groundY + 0.02) {
        if (wasGrounded && this.playerVelY === 0) {
          // Just stepped off a train roof edge: grant brief coyote time for fair jumping!
          this.coyoteTimer = 0.1;
        }
        this.playerVelY -= GRAVITY * dt;
        this.playerY += this.playerVelY * dt;
        if (this.playerY <= this.groundY) {
          const impactVel = Math.abs(this.playerVelY);
          this.playerY = this.groundY;
          this.playerVelY = 0;
          this.isGrounded = true;
          this.coyoteTimer = 0;
          // Trigger realistic knee-bend landing absorption & dust puff!
          if (impactVel > 4.5) {
            this.landingTimer = 0.22;
            this.landingStrength = THREE.MathUtils.clamp(impactVel / 18, 0.35, 1.0);
            this.spawnBurst(this.playerX, this.playerY + 0.08, 0.1, '#cbd5e1', 5, 2.4);
          }
          if (this.bufferedJump) {
            this.bufferedJump = false;
            this.triggerJump();
          } else if (this.bufferedSlide) {
            this.bufferedSlide = false;
            this.slideTimer = SLIDE_DURATION;
            this.slides++;
            audioEngine.playSlide();
          }
        }
      } else {
        this.playerY = this.groundY;
        this.isGrounded = true;
      }

      // Footstep trail sparks from equipped Trail!
      this.trailEmitAccum += dt;
      if (this.trailEmitAccum > 0.055 && this.isGrounded) {
        this.trailEmitAccum = 0;
        const trail = getTrailById(this.config.trailId);
        this.spawnBurst(
          this.playerX + (Math.random() - 0.5) * 0.3,
          this.playerY + 0.12,
          0.3,
          Math.random() > 0.4 ? trail.color : trail.secondaryColor,
          1,
          1.4
        );
      }
    }

    if (this.bufferedLaneDelta !== 0 && Math.abs(this.playerX - targetX) < 0.25) {
      const bd = this.bufferedLaneDelta as -1 | 1;
      this.bufferedLaneDelta = 0;
      this.moveLane(bd);
    }

    // Apply player transform & shadow grounding
    this.playerRoot.position.set(this.playerX, this.playerY, 0);
    if (this.invulnTimer > 0) {
      this.playerRoot.visible = Math.floor(this.invulnTimer * 18) % 2 === 0;
    } else {
      this.playerRoot.visible = true;
    }

    const heightAboveGround = Math.max(0, this.playerY - this.groundY);
    this.shadowPlane.position.set(this.playerX, this.groundY + 0.04, 0);
    const shadowScale = Math.max(0.35, 1 - heightAboveGround * 0.14);
    this.shadowPlane.scale.setScalar(shadowScale);

    // Animate character rig with natural landing compression & takeoff drive
    if (this.playerRig) {
      let anim: CharacterAnimState = 'run';
      if (isJetpack) anim = 'jetpack';
      else if (this.stumbleTimer > 0) anim = 'stumble';
      else if (this.slideTimer > 0 && this.isGrounded) anim = 'slide';
      else if (!this.isGrounded) anim = this.playerVelY > 0 ? 'jump' : 'fall';
      const landingAmt = this.landingTimer > 0 ? (this.landingTimer / 0.22) * this.landingStrength : 0;
      const takeoffAmt = this.takeoffTimer > 0 ? this.takeoffTimer / 0.14 : 0;
      animateCharacter(this.playerRig, anim, this.elapsedTime, this.speed / BASE_SPEED, laneTilt, {
        landingAmt,
        takeoffAmt,
      });
    }

    // Speed lines
    const showLines = isBoost || isJetpack || this.speed > 32;
    this.speedLinesGroup.visible = showLines;
    if (showLines) {
      this.speedLinesGroup.children.forEach((child) => {
        child.position.z += effectiveSpeed * 2.1 * dt;
        if (child.position.z > 12) child.position.z = -38 - Math.random() * 14;
      });
    }

    // Collision detection against obstacles
    if (!isJetpack) {
      this.checkObstacleCollisions(isBoost);
    }

    // Update & collect coins / rare gems / Nirab's Signature / power-ups
    this.updateCollectibles(dt, effectiveSpeed);

    // Update particles
    this.updateParticles(dt);

    // Adaptive third-person camera with intelligent tunnel adaptation & obstruction handling
    this.updateGameplayCamera(dt, isBoost, isJetpack);

    // Throttled React HUD sync (~20Hz) for crisp performance
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.05) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  /**
   * Computes exact tunnel & overhead bridge bounds relative to the player (z=0) and camera (z>0).
   * Zero allocations, O(chunkCount) checks per frame — replaces expensive raycasting.
   */
  private evaluateEnvironmentBounds(cameraZ: number): {
    targetTunnelBlend: number;
    rawMaxCamY: number;
    inTunnelWallZone: boolean;
  } {
    const halfLen = SEGMENT_LENGTH * 0.5;
    let targetTunnelBlend = 0;
    let rawMaxCamY = 99;
    let inTunnelWallZone = false;

    for (let i = 0; i < this.sceneryChunks.length; i++) {
      const chunk = this.sceneryChunks[i];
      const minZ = chunk.z - halfLen;
      const maxZ = chunk.z + halfLen;

      if (chunk.isTunnel) {
        // Inside or trailing exit portal (keeps camera low & lit until camera clears tunnel!)
        if (maxZ >= -0.8 && minZ <= cameraZ + 2.5) {
          targetTunnelBlend = 1;
        } else if (maxZ >= -22 && maxZ < -0.8) {
          // Smooth anticipation ramp as player approaches tunnel entrance
          const approach = THREE.MathUtils.clamp((maxZ + 22) / 21.2, 0, 1);
          if (approach > targetTunnelBlend) targetTunnelBlend = approach;
        }

        // Exact overhead ceiling clearance & side-wall containment while camera is near/in tunnel
        if (maxZ >= -0.6 && minZ <= cameraZ + 2.8) {
          // 0.85m clearance below inner ceiling (9.4m) keeps fixtures & roof slab cleanly above lens
          rawMaxCamY = Math.min(rawMaxCamY, TUNNEL_INNER_HEIGHT - 0.85);
          inTunnelWallZone = true;
        }
      } else if (chunk.hasBridge) {
        // Smoothly anticipate & stay cleanly under overhead bridge girders during high jumps/jetpack
        const girderMinZ = chunk.z - 2.0;
        const girderMaxZ = chunk.z + 2.4;
        const bridgeSafeY = BRIDGE_INNER_HEIGHT - 0.72;
        if (girderMaxZ >= -0.4 && girderMinZ <= cameraZ + 2.2) {
          rawMaxCamY = Math.min(rawMaxCamY, bridgeSafeY);
        } else if (girderMaxZ >= -14 && girderMaxZ < -0.4) {
          // Anticipate bridge girder smoothly so Jetpack camera ducks gracefully without snapping
          const t = THREE.MathUtils.clamp((girderMaxZ + 14) / 13.6, 0, 1);
          rawMaxCamY = Math.min(rawMaxCamY, THREE.MathUtils.lerp(12, bridgeSafeY, t));
        }
      }
    }

    return { targetTunnelBlend, rawMaxCamY, inTunnelWallZone };
  }

  /**
   * Smoothly transitions ambient illumination, fog clarity, exposure, and single interior fill light
   * as the player approaches, runs through, and exits a tunnel.
   */
  private updateTunnelLighting(dt: number, targetTunnelBlend: number): void {
    const rate = targetTunnelBlend > this.tunnelBlend ? 4.4 : 2.6;
    this.tunnelBlend = THREE.MathUtils.damp(this.tunnelBlend, targetTunnelBlend, rate, dt);
    const tb = this.tunnelBlend;

    this.hemiLight.intensity = THREE.MathUtils.lerp(0.95, 1.52, tb);
    this.hemiLight.groundColor.lerpColors(this._hemiGroundOutside, this._hemiGroundTunnel, tb);
    this.keyLight.intensity = THREE.MathUtils.lerp(1.85, 2.2, tb);
    this.rimLight.intensity = THREE.MathUtils.lerp(0.95, 1.3, tb);
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(1.12, 1.24, tb);

    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.lerpColors(this._fogOutside, this._fogTunnel, tb);
      const baseDensity = this.getFogDensity(this.config.settings.graphicsQuality);
      // Slightly reduce fog density inside tunnels so oncoming trains/barriers read earlier
      this.scene.fog.density = baseDensity * THREE.MathUtils.lerp(1.0, 0.76, tb);
    }

    // Move & fade single pre-allocated interior fill light (lights both player silhouette & upcoming obstacles)
    this.tunnelLight.intensity = tb * 2.5;
    if (tb > 0.01) {
      this.tunnelLight.position.set(
        this.playerX * 0.55,
        Math.min(TUNNEL_INNER_HEIGHT - 1.1, this.playerY + 4.4),
        -2.5
      );
    }
  }

  /**
   * Enforces hard safety boundaries so the camera can never enter solid tunnel walls or ceilings.
   */
  private applyCameraSafetyClamp(rawMaxCamY: number, inTunnelWallZone: boolean): void {
    if (this.camera.position.y > rawMaxCamY + 0.14) {
      this.camera.position.y = rawMaxCamY + 0.14;
    }
    if (inTunnelWallZone) {
      const safeHalfW = TUNNEL_INNER_HALF_WIDTH - 1.05;
      this.camera.position.x = THREE.MathUtils.clamp(this.camera.position.x, -safeHalfW, safeHalfW);
    }
  }

  private updateGameplayCamera(dt: number, isBoost: boolean, isJetpack: boolean): void {
    const portrait = this.getPortraitFactor();
    const estZ = (isJetpack ? 8.8 : 6.75) + portrait * 2.25;
    const env = this.evaluateEnvironmentBounds(Math.max(this.camera.position.z, estZ));
    this.updateTunnelLighting(dt, env.targetTunnelBlend);
    const tb = this.tunnelBlend;

    // Smoothly adapt overhead clearance (fast duck when entering, graceful rise when leaving)
    const capRate = env.rawMaxCamY < this.camCeilingCap ? 14 : 4.2;
    this.camCeilingCap = THREE.MathUtils.damp(this.camCeilingCap, env.rawMaxCamY, capRate, dt);

    // Natural commercial third-person lens (tight, heroic framing — NO wide fisheye!)
    const speedFovAdd = Math.min(3.5, (this.speed - BASE_SPEED) * 0.12);
    const baseDesktopFov = isBoost ? 55 : isJetpack ? 53 : 48 + speedFovAdd;
    const portraitFovAdd = portrait * 12.5; // Just enough width for 3 lanes on narrow portrait phones
    const targetFov = Math.min(64, baseDesktopFov + portraitFovAdd + tb * 1.5);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 4.5, dt);
    this.camera.updateProjectionMatrix();

    this.cameraShake = Math.max(0, this.cameraShake - dt * 2.4);
    const shakeScale = this.config.settings.cameraShake ? this.cameraShake * (1 - tb * 0.4) * 0.8 : 0;
    const sx = (Math.random() - 0.5) * shakeScale;
    const sy = (Math.random() - 0.5) * shakeScale;

    const outXFollow = 0.58 - portrait * 0.12;
    const tunXFollow = 0.50 - portrait * 0.1;
    const xFollow = THREE.MathUtils.lerp(outXFollow, tunXFollow, tb);

    // Slightly above runner head height, subtle damped vertical jump follow
    const outY = (isJetpack ? 7.7 : 3.68 + this.playerY * 0.56) + portrait * 0.72;
    const tunY = (isJetpack ? 7.4 : 3.48 + this.playerY * 0.50) + portrait * 0.45;
    const rawTargetY = THREE.MathUtils.lerp(outY, tunY, tb) + sy;
    const safeTargetY = Math.min(rawTargetY, this.camCeilingCap);

    // Comfortable close-behind distance keeping runner prominent & rails clearly readable
    const outZ = (isJetpack ? 8.8 : 6.75) + portrait * 2.25;
    const tunZ = (isJetpack ? 8.2 : 6.35) + portrait * 1.95;
    const targetZ = THREE.MathUtils.lerp(outZ, tunZ, tb);

    const safeHalfW = env.inTunnelWallZone ? TUNNEL_INNER_HALF_WIDTH - 1.05 : 99;
    const targetX = THREE.MathUtils.clamp(this.playerX * xFollow + sx, -safeHalfW, safeHalfW);

    this._camTarget.set(targetX, safeTargetY, targetZ);
    this.camera.position.lerp(this._camTarget, 1 - Math.exp(-7.5 * dt));
    this.applyCameraSafetyClamp(env.rawMaxCamY, env.inTunnelWallZone);

    // Balanced horizon looking smoothly down the player's forward path
    const outLookY = 1.68 + this.playerY * 0.54;
    const tunLookY = 1.56 + this.playerY * 0.48;
    const lookY = Math.min(
      THREE.MathUtils.lerp(outLookY, tunLookY, tb),
      this.camera.position.y - 0.3
    );
    const lookZ = THREE.MathUtils.lerp(-18, -20.5, tb);
    this._lookTarget.set(this.playerX * 0.42, lookY, lookZ);
    this.camera.lookAt(this._lookTarget);
  }

  private checkObstacleCollisions(isBoost: boolean): void {
    const pHalfW = 0.31;
    const pBottom = this.playerY + 0.1;
    const pTop = this.playerY + (this.slideTimer > 0 ? 0.8 : 1.7);
    const pHalfZ = 0.3;

    for (const obs of this.obstacles) {
      if (obs.hitIgnored) continue;
      const dx = Math.abs(this.playerX - LANE_X[obs.lane]);
      const zHalf = obs.length / 2;

      // Check close-call near-miss reward when cleanly passing an obstacle!
      if (
        !obs.nearMissAwarded &&
        this.nearMissCooldown <= 0 &&
        obs.z > zHalf + 0.1 &&
        obs.z < zHalf + 1.8
      ) {
        const closeLane = dx > pHalfW + obs.width * 0.4 && dx < pHalfW + obs.width * 0.4 + 1.9;
        const cleanJumpOver = dx <= pHalfW + obs.width * 0.4 && obs.kind === 'barrier' && pBottom >= obs.height - 0.05;
        const cleanSlideUnder = dx <= pHalfW + obs.width * 0.4 && obs.kind === 'overhead' && this.slideTimer > 0;
        if (closeLane || cleanJumpOver || cleanSlideUnder) {
          obs.nearMissAwarded = true;
          this.nearMissCooldown = 1.4;
          const mult = this.activePowerUps.has('multiplier') ? 2 : 1;
          this.score += 25 * mult;
          this.spawnBurst(this.playerX, this.playerY + 1.0, 0, '#38bdf8', 5, 3.2);
          this.callbacks.onToast({
            id: this.toastId++,
            title: cleanSlideUnder ? 'Clean Slide!' : cleanJumpOver ? 'Great Jump!' : 'Close Call!',
            subtitle: `+${25 * mult} bonus score`,
            accent: 'cyan',
          });
        }
      }

      if (dx > pHalfW + obs.width * 0.4) continue;
      if (Math.abs(obs.z) > zHalf + pHalfZ) continue;

      // Ignore front solid hit if player is riding onto a train roof or ramp safely
      if (obs.kind === 'train' || obs.kind === 'trainRamp' || obs.kind === 'movingTrain') {
        if (pBottom >= obs.height - 0.65) continue;
        if (obs.hasRamp && obs.z < -zHalf + 1.2) continue;
      }

      const overlapY = pBottom < obs.bottomY + obs.height - 0.06 && pTop > obs.bottomY + 0.06;
      if (!overlapY) continue;

      // Hit!
      if (isBoost) {
        // Speed boost smashes right through obstacles!
        obs.hitIgnored = true;
        this.spawnBurst(LANE_X[obs.lane], obs.bottomY + 1.2, obs.z, '#10b981', 12, 7.5);
        this.cameraShake = 0.42;
        audioEngine.playShieldBreak();
        continue;
      }

      if (this.invulnTimer > 0) continue;

      if (this.activePowerUps.has('shield')) {
        this.activePowerUps.delete('shield');
        obs.hitIgnored = true;
        this.invulnTimer = 1.65;
        this.cameraShake = 0.55;
        audioEngine.playShieldBreak();
        this.spawnBurst(this.playerX, this.playerY + 1.1, 0, '#22d3ee', 16, 8);
        this.callbacks.onToast({
          id: this.toastId++,
          title: 'Shield Absorbed Hit',
          subtitle: 'Keep running!',
          accent: 'cyan',
        });
        continue;
      }

      // Game Over!
      this.triggerGameOver();
      return;
    }
  }

  private triggerGameOver(): void {
    this.mode = 'gameover';
    this.cameraShake = 0.85;
    this.playerRoot.visible = true;
    audioEngine.playCrash();
    audioEngine.setMusicMode('menu');
    this.spawnBurst(this.playerX, this.playerY + 1.1, 0, '#f43f5e', 18, 8.5);
    this.spawnBurst(this.playerX, this.playerY + 1.1, 0, '#fbbf24', 10, 6);

    const finalScore = Math.floor(this.score);
    const prevBest = this.config.bestScore;
    const isNewBest = finalScore > prevBest;

    this.callbacks.onGameOver({
      score: finalScore,
      distance: Math.floor(this.distance),
      coins: this.coins,
      rareCount: this.rareCount,
      signatureCount: this.signatureCount,
      jumps: this.jumps,
      slides: this.slides,
      powerUpsCollected: this.powerUpsCollected,
      isNewBest,
      previousBest: prevBest,
      durationSec: Math.round((performance.now() - this.runStartTime) / 1000),
    });
  }

  private updateCollectibles(dt: number, effectiveSpeed: number): void {
    const hasMagnet = this.activePowerUps.has('magnet');
    const scoreMult = this.activePowerUps.has('multiplier') ? 2 : 1;

    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const col = this.collectibles[i];
      col.z += effectiveSpeed * dt;

      // Magnet pulls coins across all lanes directly to player!
      if (hasMagnet && col.kind === 'coin' && col.z > -19 && col.z < 2.2) {
        col.x = THREE.MathUtils.damp(col.x, this.playerX, 12, dt);
        col.y = THREE.MathUtils.damp(col.y, this.playerY + 1.0, 12, dt);
        col.z = THREE.MathUtils.damp(col.z, 0, 8, dt);
      } else {
        col.y = col.baseY + Math.sin(this.elapsedTime * 3.8 + col.phase) * 0.16;
      }

      col.mesh.position.set(col.x, col.y, col.z);
      col.mesh.rotation.y += (col.kind === 'coin' ? 3.2 : 2.2) * dt;
      if (col.kind === 'signature') {
        const ring = col.mesh.getObjectByName('outerRing');
        if (ring) ring.rotation.x += 2.6 * dt;
      } else if (col.kind !== 'coin' && col.kind !== 'rare') {
        const halo = col.mesh.getObjectByName('halo');
        if (halo) halo.rotation.x += 3 * dt;
      }

      // Check pickup distance
      const dx = Math.abs(col.x - this.playerX);
      const dy = Math.abs(col.y - (this.playerY + (this.slideTimer > 0 ? 0.65 : 1.0)));
      const dz = Math.abs(col.z);
      const pickRadius = col.kind === 'coin' ? 1.15 : 1.25;

      if (!col.collected && dx < pickRadius && dy < 1.28 && dz < 1.15) {
        col.collected = true;
        this.handleCollectiblePickup(col, scoreMult);
        this.scene.remove(col.mesh);
        this.collectibles.splice(i, 1);
        continue;
      }

      if (col.z > 16) {
        this.scene.remove(col.mesh);
        this.collectibles.splice(i, 1);
      }
    }
  }

  private handleCollectiblePickup(col: ActiveCollectible, scoreMult: number): void {
    if (col.kind === 'coin') {
      this.coins += 1;
      this.score += 12 * scoreMult;
      this.comboStreak += 1;
      this.comboTimer = 1.6;
      audioEngine.playCoin();
      this.spawnBurst(col.x, col.y, col.z, '#fbbf24', 5, 3.8);
    } else if (col.kind === 'rare') {
      this.rareCount += 1;
      this.coins += 50;
      this.score += 250 * scoreMult;
      audioEngine.playRare();
      this.spawnBurst(col.x, col.y, col.z, '#c084fc', 12, 6.5);
      this.callbacks.onToast({
        id: this.toastId++,
        title: 'Rare Prism Found',
        subtitle: '+50 coins  ·  +250 score',
        accent: 'rose',
      });
    } else if (col.kind === 'signature') {
      this.signatureCount += 1;
      this.coins += 100;
      this.score += 500 * scoreMult;
      audioEngine.playSignature();
      this.spawnBurst(col.x, col.y, col.z, '#facc15', 16, 7.8);
      this.spawnBurst(col.x, col.y, col.z, '#22d3ee', 12, 6.2);
      this.callbacks.onToast({
        id: this.toastId++,
        title: "Nirab's Signature!",
        subtitle: '+100 coins  ·  +500 score',
        accent: 'gold',
      });
    } else {
      this.powerUpsCollected += 1;
      this.activatePowerUp(col.kind);
      audioEngine.playPowerUp();
      const labelMap: Record<PowerUpType, string> = {
        magnet: 'Coin Magnet',
        jetpack: 'Jetpack Surge',
        shield: 'Energy Shield',
        multiplier: '2x Score Multiplier',
        boost: 'Speed Boost',
      };
      const accentMap: Record<PowerUpType, ToastEvent['accent']> = {
        magnet: 'rose',
        jetpack: 'amber',
        shield: 'cyan',
        multiplier: 'cyan',
        boost: 'emerald',
      };
      this.spawnBurst(col.x, col.y, col.z, '#22d3ee', 12, 6.5);
      this.callbacks.onToast({
        id: this.toastId++,
        title: labelMap[col.kind],
        subtitle: 'Active now',
        accent: accentMap[col.kind],
      });
    }
  }

  private activatePowerUp(type: PowerUpType, silent = false): void {
    const level = this.config.powerUpLevels[type] ?? 1;
    const duration = getPowerUpDuration(type, level);
    this.activePowerUps.set(type, { remaining: duration, duration });
    if (type === 'jetpack') {
      // Spawn thrilling sky coin ribbon ahead across all 3 lanes!
      for (let zOff = -18; zOff > -86; zOff -= 4.2) {
        const l = Math.floor((Math.abs(zOff) / 4.2) % 3);
        this.spawnCoinAt(l, JETPACK_HEIGHT + 0.65, zOff);
        if (Math.random() > 0.35) {
          this.spawnCoinAt((l + 1) % 3, JETPACK_HEIGHT + 0.65, zOff);
        }
      }
      if (!silent) this.cameraShake = 0.25;
    }
    if (type === 'shield' && this.playerRig) {
      this.playerRig.shieldMesh.visible = true;
    }
  }

  private spawnNextPattern(): void {
    this.patternCount++;
    const z = this.nextSpawnZ;
    const difficulty = Math.min(1, this.distance / 1600);
    const isEarlyGame = this.distance < 180;

    // Periodic Power-Up, Rare Prism, or Nirab's Signature!
    const shouldSpawnSpecial = this.patternCount % 5 === 0;

    // Friendly early-game patterns teach jumping, sliding, and lane switching with generous breathing room
    if (isEarlyGame) {
      const lane = this.patternCount % 3;
      if (this.patternCount % 3 === 1) {
        this.spawnObstacle('barrier', lane, z);
        this.spawnCoinArc(lane, z, 5);
        this.spawnCoinLine((lane + 1) % 3, z + 2, 4, 0.95);
        this.nextSpawnZ -= 29;
      } else if (this.patternCount % 3 === 2) {
        this.spawnObstacle('overhead', lane, z);
        this.spawnCoinLine(lane, z - 3, 4, 0.72);
        this.spawnCoinLine((lane + 2) % 3, z + 2, 4, 0.95);
        this.nextSpawnZ -= 30;
      } else {
        this.spawnObstacle('trainRamp', lane, z);
        for (let cz = z - 5; cz <= z + 5; cz += 2.6) {
          this.spawnCoinAt(lane, 4.15, cz);
        }
        this.spawnCoinLine((lane + 1) % 3, z + 4, 5, 0.95);
        this.nextSpawnZ -= 35;
      }
    } else {
      const roll = Math.random();
      if (roll < 0.24) {
        // Barrier + Overhead combo with guaranteed clean escape lane
        const bLane = Math.floor(Math.random() * 3);
        const oLane = (bLane + 1) % 3;
        this.spawnObstacle('barrier', bLane, z);
        this.spawnCoinArc(bLane, z, 5);
        this.spawnObstacle('overhead', oLane, z - 1);
        this.spawnCoinLine(oLane, z - 4, 4, 0.72);
        if (difficulty > 0.45) {
          this.spawnObstacle('roadblock', (bLane + 2) % 3, z);
        } else {
          this.spawnCoinLine((bLane + 2) % 3, z + 2, 4, 0.95);
        }
        this.nextSpawnZ -= 27 - difficulty * 5;
      } else if (roll < 0.48) {
        // Parked train with walkable ramp + roof coins!
        const tLane = Math.floor(Math.random() * 3);
        this.spawnObstacle('trainRamp', tLane, z);
        for (let cz = z - 5; cz <= z + 5; cz += 2.6) {
          this.spawnCoinAt(tLane, 4.15, cz);
        }
        const sideLane = (tLane + 1 + Math.floor(Math.random() * 2)) % 3;
        if (difficulty > 0.2) {
          this.spawnObstacle('barrier', sideLane, z + 3);
          this.spawnCoinArc(sideLane, z + 3, 3);
        } else {
          this.spawnCoinLine(sideLane, z + 4, 5, 0.95);
        }
        this.nextSpawnZ -= 34 - difficulty * 5;
      } else if (roll < 0.68) {
        // Moving oncoming express train in 1 lane + clearly marked safe coin lane
        const mLane = Math.floor(Math.random() * 3);
        this.spawnObstacle('movingTrain', mLane, z - 18);
        const safeLane = (mLane + 1) % 3;
        this.spawnCoinLine(safeLane, z + 4, 6, 0.95);
        if (difficulty > 0.35) {
          this.spawnObstacle('overhead', (mLane + 2) % 3, z);
        }
        this.nextSpawnZ -= 33 - difficulty * 5;
      } else if (roll < 0.85) {
        // Staggered dual trains leaving 1 wide clear coin lane
        const openLane = Math.floor(Math.random() * 3);
        for (let l = 0; l < 3; l++) {
          if (l !== openLane) {
            this.spawnObstacle('train', l, z - (l === 0 ? 0 : 2));
          }
        }
        this.spawnCoinLine(openLane, z + 5, 7, 0.95);
        this.nextSpawnZ -= 32 - difficulty * 5;
      } else {
        // Fair triple wave — always keeps a jumpable/slidable gap with guiding coin arc
        const safeLane = Math.floor(Math.random() * 3);
        for (let l = 0; l < 3; l++) {
          if (l === safeLane) {
            this.spawnObstacle('barrier', l, z);
            this.spawnCoinArc(l, z, 5);
          } else {
            this.spawnObstacle(difficulty > 0.4 && Math.random() > 0.5 ? 'roadblock' : 'overhead', l, z);
          }
        }
        this.nextSpawnZ -= 26 - difficulty * 4;
      }
    }

    if (shouldSpawnSpecial) {
      const spLane = Math.floor(Math.random() * 3);
      const spZ = z + 9;
      if (this.patternCount % 20 === 10) {
        this.spawnSignatureAt(spLane, 1.35, spZ);
      } else if (this.patternCount % 15 === 5) {
        this.spawnRareAt(spLane, 1.25, spZ);
      } else {
        const types: PowerUpType[] = ['magnet', 'jetpack', 'shield', 'multiplier', 'boost'];
        const chosen = types[Math.floor(Math.random() * types.length)];
        this.spawnPowerUpAt(chosen, spLane, 1.3, spZ);
      }
    }
  }

  private spawnObstacle(kind: ObstacleKind, lane: number, z: number): void {
    let mesh: THREE.Group;
    let length = 0.8;
    let width = 2.1;
    let height = 1.2;
    let bottomY = 0;
    let hasRamp = false;
    let extraSpeed = 0;

    if (kind === 'barrier') {
      mesh = buildLowBarrier(this.props);
      length = 0.55;
      width = 2.15;
      height = 1.22;
    } else if (kind === 'overhead') {
      mesh = buildOverheadGate(this.props);
      length = 0.55;
      width = 2.2;
      bottomY = 1.32;
      height = 1.5;
    } else if (kind === 'roadblock') {
      mesh = buildRoadblock(this.props);
      length = 1.0;
      width = 2.25;
      height = 2.4;
    } else if (kind === 'trainRamp') {
      mesh = buildTrain(this.props, this.patternCount, true, false);
      length = 14;
      width = 2.2;
      height = 3.25;
      hasRamp = true;
    } else if (kind === 'movingTrain') {
      mesh = buildTrain(this.props, this.patternCount + 2, false, true);
      length = 14;
      width = 2.2;
      height = 3.25;
      extraSpeed = 14 + Math.min(10, this.distance * 0.008);
    } else {
      mesh = buildTrain(this.props, this.patternCount + 1, false, false);
      length = 14;
      width = 2.2;
      height = 3.25;
    }

    mesh.position.set(LANE_X[lane], 0, z);
    this.scene.add(mesh);
    this.obstacles.push({
      kind,
      lane,
      mesh,
      z,
      length,
      width,
      height,
      bottomY,
      hasRamp,
      extraSpeed,
    });
  }

  private spawnCoinAt(lane: number, y: number, z: number): void {
    const mesh = new THREE.Mesh(this.props.coinGeo, this.props.coinMat);
    const x = LANE_X[lane];
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.collectibles.push({
      kind: 'coin',
      mesh,
      lane,
      x,
      y,
      z,
      baseY: y,
      phase: z * 0.25,
      collected: false,
    });
  }

  private spawnCoinLine(lane: number, startZ: number, count: number, y: number): void {
    for (let i = 0; i < count; i++) {
      this.spawnCoinAt(lane, y, startZ - i * 2.5);
    }
  }

  private spawnCoinArc(lane: number, centerZ: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const y = 0.95 + Math.sin(t * Math.PI) * 2.25;
      const z = centerZ + 4.4 - t * 8.8;
      this.spawnCoinAt(lane, y, z);
    }
  }

  private spawnRareAt(lane: number, y: number, z: number): void {
    const mesh = new THREE.Mesh(this.props.rareGeo, this.props.rareMat);
    const x = LANE_X[lane];
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.collectibles.push({
      kind: 'rare',
      mesh,
      lane,
      x,
      y,
      z,
      baseY: y,
      phase: 0,
      collected: false,
    });
  }

  private spawnSignatureAt(lane: number, y: number, z: number): void {
    const mesh = buildSignatureCollectible(this.props);
    const x = LANE_X[lane];
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.collectibles.push({
      kind: 'signature',
      mesh,
      lane,
      x,
      y,
      z,
      baseY: y,
      phase: 0,
      collected: false,
    });
  }

  private spawnPowerUpAt(type: PowerUpType, lane: number, y: number, z: number): void {
    const mesh = buildPowerUpMesh(this.props, type);
    const x = LANE_X[lane];
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.collectibles.push({
      kind: type,
      mesh,
      lane,
      x,
      y,
      z,
      baseY: y,
      phase: 0.8,
      collected: false,
    });
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vy -= 14 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      const ratio = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(ratio);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = ratio;
    }
  }

  private emitHud(): void {
    const activePowerUps: ActivePowerUpHUD[] = [];
    for (const [type, st] of this.activePowerUps.entries()) {
      activePowerUps.push({ type, remaining: Math.max(0, st.remaining), duration: st.duration });
    }
    this.callbacks.onHudUpdate({
      score: Math.floor(this.score),
      bestScore: Math.max(this.config.bestScore, Math.floor(this.score)),
      coins: this.coins,
      distance: Math.floor(this.distance),
      speed: Math.round(this.speed),
      multiplier: this.activePowerUps.has('multiplier') ? 2 : 1,
      rareCount: this.rareCount,
      signatureCount: this.signatureCount,
      activePowerUps,
      hasShield: this.activePowerUps.has('shield'),
      headstartAvailable: this.config.headstartCharges > 0 && !this.activePowerUps.has('jetpack') && this.distance < 120,
      shieldChargeAvailable: this.config.shieldCharges > 0 && !this.activePowerUps.has('shield'),
      comboStreak: this.comboStreak,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    this.resizeTimers.forEach((id) => window.clearTimeout(id));
    this.resizeTimers = [];
    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('orientationchange', this.onOrientationChangeBound);
    window.visualViewport?.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('blur', this.onBlurBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestoredBound);
    this.renderer.domElement.removeEventListener('touchstart', this.onTouchStartBound);
    this.renderer.domElement.removeEventListener('touchmove', this.onTouchMoveBound);
    this.renderer.domElement.removeEventListener('touchend', this.onTouchEndBound);
    this.renderer.domElement.removeEventListener('touchcancel', this.onTouchCancelBound);

    this.clearRunObjects();
    if (this.playerRig) {
      this.playerRig.dispose();
    }
    this.particleGeo.dispose();
    this.props.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
