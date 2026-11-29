import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AGENT_ORDER, AGENT_PROFILES } from '../../data/employees';
import { OFFICE_ROOMS } from '../../data/rooms';
import {
  AgentId,
  AgentRuntimeState,
  CameraPreset,
  CharacterAppearance,
  GraphicsQuality,
  LightingMode,
  RoomId,
} from '../../types/domain';
import { animateOfficeFrame } from '../animations/animateOffice';
import { applyCharacterCustomization, buildAllCharacters, CharacterRig } from '../characters/buildCharacter';
import { AmbientPropRefs, buildOfficeFurniture, WorkstationHandle } from '../furniture/buildFurniture';
import { buildAllIndicators, IndicatorHandle } from '../indicators/buildIndicators';
import {
  applyDayNightLighting,
  dampCircularHour,
  getSystemDecimalHour,
  OfficeLightingRig,
} from '../lighting/dayNightCycle';
import { buildOfficeLayout, AdaptiveWallRef } from '../rooms/buildOfficeLayout';

export interface EngineCallbacks {
  onHoverAgent: (agentId: AgentId | null, screenPos: { x: number; y: number } | null) => void;
  onClickEmployee: (agentId: AgentId) => void;
  onDoubleClickEmployee: (agentId: AgentId) => void;
  onClickIndicator: (agentId: AgentId) => void;
  onClickRoom: (roomId: RoomId) => void;
  onContextLost: (lost: boolean) => void;
  onFpsUpdate?: (fps: number) => void;
  onUserInteractCamera?: () => void;
}

export interface EngineStateSnapshot {
  agentStates: Record<AgentId, AgentRuntimeState>;
  agentCustomizations?: Partial<Record<AgentId, CharacterAppearance>>;
  selectedAgentId: AgentId | null;
  hoveredAgentId: AgentId | null;
  quality: GraphicsQuality;
  reducedMotion: boolean;
  disableUrgentBlinking: boolean;
  showNameplates: boolean;
  lightingMode: LightingMode;
  manualHour: number;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class OfficeEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private controls: OrbitControls;
  private clock = new THREE.Clock();

  private keyLight: THREE.DirectionalLight;
  private fillLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private interiorLights: THREE.PointLight[] = [];
  private lightingRig: OfficeLightingRig;
  private displayedHour: number;

  private rigs: Record<AgentId, CharacterRig>;
  private workstations: Record<AgentId, WorkstationHandle>;
  private indicators: Record<AgentId, IndicatorHandle>;
  private texturesByStatus: Record<string, THREE.CanvasTexture>;
  private adaptiveWalls: AdaptiveWallRef[];
  private ambientProps: AmbientPropRefs;

  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private employeeAndBubbleTargets: THREE.Mesh[] = [];
  private roomTargets: THREE.Mesh[] = [];
  private lastHoverCheck = 0;

  // Smooth camera transition & live close-up agent tracking state
  private camTransitionActive = false;
  private trackedAgentId: AgentId | null = null;
  private camGoalPos = new THREE.Vector3(20, 20, 20);
  private camGoalTarget = new THREE.Vector3(0, 0.5, 0);
  private camGoalZoom = 0.95;

  // Frame loop management
  private frameId = 0;
  private disposed = false;
  private fpsFrames = 0;
  private fpsAccum = 0;

  private snapshot: EngineStateSnapshot;
  private disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  } = { geometries: [], materials: [], textures: [] };

  private frustumSize = 18.5;

  constructor(
    container: HTMLElement,
    initialSnapshot: EngineStateSnapshot,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.snapshot = initialSnapshot;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);
    const aspect = width / height;

    // Renderer setup with Software-WebGL guard
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    // Scene & Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#080C14');
    this.scene.fog = new THREE.Fog('#080C14', 42, 85);

    // Studio Environment Map (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = envRT.texture;
    this.disposables.textures.push(envRT.texture);
    pmrem.dispose();

    // Orthographic Isometric Camera (45° azimuth, 35.264° elevation)
    this.camera = new THREE.OrthographicCamera(
      (-this.frustumSize * aspect) / 2,
      (this.frustumSize * aspect) / 2,
      this.frustumSize / 2,
      -this.frustumSize / 2,
      0.1,
      160
    );
    this.camera.position.set(20, 20, 20);
    this.camera.zoom = width < 768 ? 0.72 : 0.95;
    this.camera.updateProjectionMatrix();

    // OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 0.5, 0);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.08;
    this.controls.enableRotate = true;
    this.controls.enableZoom = true;
    this.controls.enablePan = true;
    this.controls.minZoom = 0.55;
    this.controls.maxZoom = 4.2;
    this.controls.maxPolarAngle = Math.PI / 2.15;
    this.controls.minPolarAngle = 0.08;
    this.controls.addEventListener('start', () => {
      // Cancel scripted camera transition & live close-up tracking immediately so we never fight user input
      this.camTransitionActive = false;
      this.trackedAgentId = null;
      this.callbacks.onUserInteractCamera?.();
    });

    // 3-Point Studio Lighting Rig (Warm Key + Cool Sky/Ground Hemi + Cool Rim)
    this.fillLight = new THREE.HemisphereLight('#CBD5E1', '#1E293B', 0.85);
    this.scene.add(this.fillLight);

    this.keyLight = new THREE.DirectionalLight('#FFF7ED', 1.65);
    this.keyLight.position.set(16, 26, 14);
    this.keyLight.shadow.camera.left = -16;
    this.keyLight.shadow.camera.right = 16;
    this.keyLight.shadow.camera.top = 16;
    this.keyLight.shadow.camera.bottom = -16;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 64;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight('#818CF8', 0.55);
    this.rimLight.position.set(-18, 12, -16);
    this.scene.add(this.rimLight);

    // Interior practical PointLights (non-shadow-casting for <=1 shadow caster budget)
    const addInteriorLight = (color: string, x: number, y: number, z: number, distance: number) => {
      const pl = new THREE.PointLight(color, 0, distance, 1.6);
      pl.position.set(x, y, z);
      this.scene.add(pl);
      this.interiorLights.push(pl);
    };
    addInteriorLight('#FDBA74', 0.6, 2.55, 4.1, 14); // Lobby & Tempat Ngopi warm pendant glow
    addInteriorLight('#FDE68A', 0, 2.55, -4.3, 14); // Ruang Rapat warm core
    addInteriorLight('#FEF3C7', -7.2, 2.55, 0, 13.5); // West Executive & Finance wing
    addInteriorLight('#E0F2FE', 7.2, 2.55, 0, 13.5); // East Tech & Creative wing

    // Build Procedural Office Architecture, Furniture, Characters & Indicators
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    const layout = buildOfficeLayout(maxAniso);
    this.scene.add(layout.group);
    this.adaptiveWalls = layout.adaptiveWalls;
    this.roomTargets = layout.roomHitTargets;
    this.collectDisposables(layout.disposables);

    const furniture = buildOfficeFurniture(maxAniso);
    this.scene.add(furniture.group);
    this.workstations = furniture.workstations;
    this.ambientProps = furniture.ambientProps;
    this.collectDisposables(furniture.disposables);

    this.lightingRig = {
      scene: this.scene,
      renderer: this.renderer,
      keyLight: this.keyLight,
      fillLight: this.fillLight,
      rimLight: this.rimLight,
      interiorLights: this.interiorLights,
      lampMaterials: furniture.lampMaterials,
      trimMaterials: layout.trimMaterials,
      exposureOffset: 0,
    };

    this.displayedHour =
      initialSnapshot.lightingMode === 'MANUAL_TIME'
        ? initialSnapshot.manualHour
        : getSystemDecimalHour();
    applyDayNightLighting(this.lightingRig, this.displayedHour);

    const chars = buildAllCharacters(maxAniso);
    this.scene.add(chars.group);
    this.rigs = chars.rigs;
    this.collectDisposables(chars.disposables);
    this.syncCharacterAppearances(initialSnapshot.agentCustomizations);

    const inds = buildAllIndicators(chars.rigs, maxAniso);
    this.indicators = inds.indicators;
    this.texturesByStatus = inds.texturesByStatus;
    this.collectDisposables(inds.disposables);

    // Order priority: Bubbles first, then Employees, then Rooms
    this.employeeAndBubbleTargets = [...inds.bubbleHitTargets, ...chars.hitTargets];

    // Raycaster strictly queries Layer 1 hit proxies
    this.raycaster.layers.set(1);

    // Apply initial quality
    this.applyQuality(this.snapshot.quality);

    // Pre-compile shaders on hardware GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind DOM events
    this.bindEvents();

    // Start paced render loop
    this.tick();
  }

  private collectDisposables(d: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  }) {
    this.disposables.geometries.push(...d.geometries);
    this.disposables.materials.push(...d.materials);
    this.disposables.textures.push(...d.textures);
  }

  private syncCharacterAppearances(customizations?: Partial<Record<AgentId, CharacterAppearance>>) {
    for (const id of AGENT_ORDER) {
      const rig = this.rigs[id];
      if (!rig) continue;
      const app = customizations?.[id] ?? AGENT_PROFILES[id].appearance;
      applyCharacterCustomization(rig, app);
    }
  }

  public updateSnapshot(next: Partial<EngineStateSnapshot>) {
    const prevQuality = this.snapshot.quality;
    this.snapshot = { ...this.snapshot, ...next };
    if (next.quality && next.quality !== prevQuality) {
      this.applyQuality(next.quality);
    }
    if (next.agentCustomizations !== undefined) {
      this.syncCharacterAppearances(next.agentCustomizations);
    }
  }

  private applyQuality(quality: GraphicsQuality) {
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.keyLight.castShadow = false;
      this.rimLight.visible = quality !== 'LOW';
      return;
    }

    const dpr = window.devicePixelRatio || 1;
    this.lightingRig.exposureOffset = quality === 'ULTRA' ? 0.05 : 0;
    if (quality === 'LOW') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.keyLight.castShadow = false;
      this.rimLight.visible = false;
    } else if (quality === 'MEDIUM') {
      this.renderer.setPixelRatio(Math.min(dpr, 1.5));
      this.renderer.shadowMap.enabled = true;
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(1024, 1024);
      this.rimLight.visible = true;
    } else if (quality === 'HIGH') {
      this.renderer.setPixelRatio(Math.min(dpr, 2));
      this.renderer.shadowMap.enabled = true;
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(2048, 2048);
      this.rimLight.visible = true;
    } else {
      // ULTRA
      this.renderer.setPixelRatio(Math.min(dpr, 2));
      this.renderer.shadowMap.enabled = true;
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(2048, 2048);
      this.rimLight.visible = true;
    }
    this.keyLight.shadow.map?.dispose();
    this.keyLight.shadow.map = null;
  }

  public focusPreset(preset: CameraPreset) {
    this.trackedAgentId = null;
    const isNarrow = this.container.clientWidth < 768;
    if (preset === 'full-office') {
      this.camGoalTarget.set(0, 0.4, 0);
      this.camGoalPos.set(20, 20, 20);
      this.camGoalZoom = isNarrow ? 0.72 : 0.95;
    } else if (preset === 'top-down') {
      this.camGoalTarget.set(0, 0, 0);
      this.camGoalPos.set(0.01, 30, 0.01);
      this.camGoalZoom = isNarrow ? 0.72 : 0.95;
    } else {
      this.focusRoom(preset);
      return;
    }
    this.camTransitionActive = true;
  }

  public focusRoom(roomId: RoomId) {
    this.trackedAgentId = null;
    const room = OFFICE_ROOMS[roomId];
    const [cx, , cz] = room.center;
    const isNarrow = this.container.clientWidth < 768;
    this.camGoalTarget.set(cx, 0.75, cz);
    this.camGoalPos.set(cx + 15, 15, cz + 15);
    this.camGoalZoom = isNarrow ? 1.5 : 2.05;
    this.camTransitionActive = true;
  }

  public focusEmployee(agentId: AgentId) {
    const rig = this.rigs[agentId];
    const profile = AGENT_PROFILES[agentId];
    const tx = rig ? rig.root.position.x : profile.deskPosition[0];
    const tz = rig ? rig.root.position.z : profile.deskPosition[2];
    const isNarrow = this.container.clientWidth < 768;
    this.trackedAgentId = agentId;
    this.camGoalTarget.set(tx, 1.05, tz);
    this.camGoalPos.set(tx + 12, 12, tz + 12);
    this.camGoalZoom = isNarrow ? 2.25 : 3.0;
    this.camTransitionActive = true;
  }

  private updatePointer(clientX: number, clientY: number) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerMove = (e: PointerEvent) => {
    const now = performance.now();
    if (now - this.lastHoverCheck < 45) return;
    this.lastHoverCheck = now;

    this.updatePointer(e.clientX, e.clientY);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.employeeAndBubbleTargets, false);

    if (hits.length > 0) {
      const data = hits[0].object.userData as { kind: string; agentId?: AgentId };
      if (data.agentId) {
        this.renderer.domElement.style.cursor = 'pointer';
        this.callbacks.onHoverAgent(data.agentId, { x: e.clientX, y: e.clientY });
        return;
      }
    }
    this.renderer.domElement.style.cursor = 'grab';
    this.callbacks.onHoverAgent(null, null);
  };

  private pointerDownPos = { x: 0, y: 0 };

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private onClick = (e: MouseEvent) => {
    // Ignore drag-orbit releases (>6px movement)
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return;

    this.updatePointer(e.clientX, e.clientY);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    const hits = this.raycaster.intersectObjects(this.employeeAndBubbleTargets, false);
    if (hits.length > 0) {
      const data = hits[0].object.userData as { kind: string; agentId?: AgentId };
      if (data.kind === 'indicator' && data.agentId) {
        this.callbacks.onClickIndicator(data.agentId);
        return;
      }
      if (data.kind === 'employee' && data.agentId) {
        this.callbacks.onClickEmployee(data.agentId);
        return;
      }
    }

    const roomHits = this.raycaster.intersectObjects(this.roomTargets, false);
    if (roomHits.length > 0) {
      const data = roomHits[0].object.userData as { kind: string; roomId?: RoomId };
      if (data.kind === 'room' && data.roomId) {
        this.callbacks.onClickRoom(data.roomId);
      }
    }
  };

  private onDblClick = (e: MouseEvent) => {
    this.updatePointer(e.clientX, e.clientY);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.employeeAndBubbleTargets, false);
    if (hits.length > 0) {
      const data = hits[0].object.userData as { kind: string; agentId?: AgentId };
      if (data.agentId) {
        this.callbacks.onDoubleClickEmployee(data.agentId);
      }
    }
  };

  private onResize = () => {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    const aspect = width / height;

    this.camera.left = (-this.frustumSize * aspect) / 2;
    this.camera.right = (this.frustumSize * aspect) / 2;
    this.camera.top = this.frustumSize / 2;
    this.camera.bottom = -this.frustumSize / 2;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost(true);
  };

  private onContextRestored = () => {
    this.callbacks.onContextLost(false);
  };

  private resizeObserver: ResizeObserver | null = null;

  private bindEvents() {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('click', this.onClick);
    dom.addEventListener('dblclick', this.onDblClick);
    dom.addEventListener('webglcontextlost', this.onContextLost);
    dom.addEventListener('webglcontextrestored', this.onContextRestored);

    this.resizeObserver = new ResizeObserver(this.onResize);
    this.resizeObserver.observe(this.container);
    window.addEventListener('resize', this.onResize);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const delta = Math.min(this.clock.getDelta(), 0.1);
    const elapsed = this.clock.elapsedTime;

    // Live close-up tracking updates goal every frame to follow walking or social employees
    if (this.trackedAgentId && this.rigs[this.trackedAgentId]) {
      const pos = this.rigs[this.trackedAgentId].root.position;
      this.camGoalTarget.set(pos.x, 1.05, pos.z);
      this.camGoalPos.set(pos.x + 12, 12, pos.z + 12);
      this.camTransitionActive = true;
    }

    // Smoothly damp scripted camera transitions
    if (this.camTransitionActive) {
      const lambda = this.snapshot.reducedMotion ? 30 : 6.5;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.camGoalPos.x, lambda, delta);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.camGoalPos.y, lambda, delta);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.camGoalPos.z, lambda, delta);

      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.camGoalTarget.x, lambda, delta);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.camGoalTarget.y, lambda, delta);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.camGoalTarget.z, lambda, delta);

      this.camera.zoom = THREE.MathUtils.damp(this.camera.zoom, this.camGoalZoom, lambda, delta);
      this.camera.updateProjectionMatrix();

      if (
        !this.trackedAgentId &&
        this.camera.position.distanceTo(this.camGoalPos) < 0.05 &&
        this.controls.target.distanceTo(this.camGoalTarget) < 0.03 &&
        Math.abs(this.camera.zoom - this.camGoalZoom) < 0.01
      ) {
        this.camTransitionActive = false;
      }
    }

    this.controls.update();

    // Update dynamic Day/Night cycle lighting smoothly
    const targetHour =
      this.snapshot.lightingMode === 'MANUAL_TIME'
        ? this.snapshot.manualHour
        : getSystemDecimalHour();
    this.displayedHour = this.snapshot.reducedMotion
      ? targetHour
      : dampCircularHour(this.displayedHour, targetHour, 4.5, delta);
    applyDayNightLighting(this.lightingRig, this.displayedHour);

    animateOfficeFrame({
      elapsed,
      delta,
      displayedHour: this.displayedHour,
      camera: this.camera,
      controlsTarget: this.controls.target,
      rigs: this.rigs,
      workstations: this.workstations,
      indicators: this.indicators,
      texturesByStatus: this.texturesByStatus,
      adaptiveWalls: this.adaptiveWalls,
      ambientProps: this.ambientProps,
      agentStates: this.snapshot.agentStates,
      selectedAgentId: this.snapshot.selectedAgentId,
      hoveredAgentId: this.snapshot.hoveredAgentId,
      reducedMotion: this.snapshot.reducedMotion,
      disableUrgentBlinking: this.snapshot.disableUrgentBlinking,
      showNameplates: this.snapshot.showNameplates,
    });

    this.renderer.render(this.scene, this.camera);

    // FPS tracking
    this.fpsFrames++;
    this.fpsAccum += delta;
    if (this.fpsAccum >= 1.0) {
      const fps = Math.round(this.fpsFrames / this.fpsAccum);
      this.callbacks.onFpsUpdate?.(fps);
      this.fpsFrames = 0;
      this.fpsAccum = 0;
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('click', this.onClick);
    dom.removeEventListener('dblclick', this.onDblClick);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    dom.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.resizeObserver?.disconnect();
    window.removeEventListener('resize', this.onResize);

    this.controls.dispose();

    for (const g of this.disposables.geometries) g.dispose();
    for (const m of this.disposables.materials) m.dispose();
    for (const t of this.disposables.textures) t.dispose();

    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
