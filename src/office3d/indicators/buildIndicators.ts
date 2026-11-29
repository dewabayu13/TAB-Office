import * as THREE from 'three';
import { AGENT_ORDER } from '../../data/employees';
import { AgentId, AgentStatus } from '../../types/domain';
import { CharacterRig } from '../characters/buildCharacter';

export interface IndicatorHandle {
  agentId: AgentId;
  root: THREE.Group;
  statusOrbMat: THREE.MeshStandardMaterial;
  bubbleSprite: THREE.Sprite;
  bubbleMat: THREE.SpriteMaterial;
  bubbleHitProxy: THREE.Mesh;
  currentTextureKey: string;
}

export interface IndicatorsBuildResult {
  indicators: Record<AgentId, IndicatorHandle>;
  bubbleHitTargets: THREE.Mesh[];
  texturesByStatus: Record<string, THREE.CanvasTexture>;
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  };
}

export const STATUS_COLORS: Record<AgentStatus, string> = {
  IDLE: '#64748B',
  WORKING: '#22C55E',
  THINKING: '#8B5CF6',
  RESEARCHING: '#06B6D4',
  COLLABORATING: '#3B82F6',
  REPORT_READY: '#38BDF8',
  WAITING_APPROVAL: '#F59E0B',
  URGENT: '#EF4444',
  REVIEWING: '#F59E0B',
  COMPLETED: '#22C55E',
  ERROR: '#EF4444',
  OFFLINE: '#334155',
};

function drawBubbleTexture(
  kind: 'REPORT_READY' | 'WAITING_APPROVAL' | 'URGENT' | 'THINKING' | 'RESEARCHING' | 'COLLABORATING' | 'REVIEWING' | 'COMPLETED' | 'ERROR',
  anisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  const bgMap: Record<typeof kind, string> = {
    REPORT_READY: '#0284C7',
    WAITING_APPROVAL: '#D97706',
    URGENT: '#DC2626',
    THINKING: '#7C3AED',
    RESEARCHING: '#0891B2',
    COLLABORATING: '#2563EB',
    REVIEWING: '#D97706',
    COMPLETED: '#16A34A',
    ERROR: '#B91C1C',
  };

  ctx.clearRect(0, 0, 160, 160);

  // Outer badge circle / rounded card
  ctx.fillStyle = '#0B1120';
  ctx.beginPath();
  ctx.arc(80, 74, 54, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineWidth = 6;
  ctx.strokeStyle = bgMap[kind];
  ctx.beginPath();
  ctx.arc(80, 74, 54, 0, Math.PI * 2);
  ctx.stroke();

  // Pointer tail
  ctx.fillStyle = bgMap[kind];
  ctx.beginPath();
  ctx.moveTo(68, 126);
  ctx.lineTo(92, 126);
  ctx.lineTo(80, 146);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (kind === 'REPORT_READY') {
    // Document icon
    ctx.strokeRect(58, 46, 44, 56);
    ctx.beginPath();
    ctx.moveTo(68, 62);
    ctx.lineTo(92, 62);
    ctx.moveTo(68, 76);
    ctx.lineTo(92, 76);
    ctx.moveTo(68, 90);
    ctx.lineTo(84, 90);
    ctx.stroke();
  } else if (kind === 'WAITING_APPROVAL' || kind === 'URGENT') {
    ctx.font = 'bold 64px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = kind === 'WAITING_APPROVAL' ? '#FBBF24' : '#FCA5A5';
    ctx.fillText('!', 80, 76);
  } else if (kind === 'THINKING') {
    [-20, 0, 20].forEach((dx) => {
      ctx.beginPath();
      ctx.arc(80 + dx, 74, 6, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (kind === 'RESEARCHING') {
    ctx.beginPath();
    ctx.arc(74, 68, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(87, 81);
    ctx.lineTo(102, 96);
    ctx.stroke();
  } else if (kind === 'COLLABORATING') {
    ctx.beginPath();
    ctx.arc(66, 72, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(94, 72, 14, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'REVIEWING') {
    ctx.beginPath();
    ctx.moveTo(58, 60);
    ctx.lineTo(66, 68);
    ctx.lineTo(76, 54);
    ctx.moveTo(82, 62);
    ctx.lineTo(102, 62);
    ctx.moveTo(58, 86);
    ctx.lineTo(102, 86);
    ctx.stroke();
  } else if (kind === 'COMPLETED') {
    ctx.beginPath();
    ctx.moveTo(56, 76);
    ctx.lineTo(72, 92);
    ctx.lineTo(104, 56);
    ctx.stroke();
  } else if (kind === 'ERROR') {
    ctx.beginPath();
    ctx.moveTo(80, 48);
    ctx.lineTo(106, 96);
    ctx.lineTo(54, 96);
    ctx.closePath();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function buildAllIndicators(
  rigs: Record<AgentId, CharacterRig>,
  anisotropy: number
): IndicatorsBuildResult {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const bubbleHitTargets: THREE.Mesh[] = [];

  const bubbleKinds = [
    'REPORT_READY',
    'WAITING_APPROVAL',
    'URGENT',
    'THINKING',
    'RESEARCHING',
    'COLLABORATING',
    'REVIEWING',
    'COMPLETED',
    'ERROR',
  ] as const;

  const texturesByStatus: Record<string, THREE.CanvasTexture> = {};
  for (const kind of bubbleKinds) {
    const tex = drawBubbleTexture(kind, anisotropy);
    textures.push(tex);
    texturesByStatus[kind] = tex;
  }

  const orbGeo = new THREE.SphereGeometry(0.075, 14, 14);
  const hitGeo = new THREE.BoxGeometry(0.65, 0.65, 0.65);
  geometries.push(orbGeo, hitGeo);

  const indicators = {} as Record<AgentId, IndicatorHandle>;

  for (const agentId of AGENT_ORDER) {
    const rig = rigs[agentId];
    const root = new THREE.Group();
    root.position.set(0, 1.38, 0);
    rig.pelvisGroup.add(root);

    const statusOrbMat = new THREE.MeshStandardMaterial({
      color: STATUS_COLORS.IDLE,
      emissive: STATUS_COLORS.IDLE,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    });
    materials.push(statusOrbMat);

    const orb = new THREE.Mesh(orbGeo, statusOrbMat);
    orb.position.set(-0.55, -0.32, 0);
    root.add(orb);

    const bubbleMat = new THREE.SpriteMaterial({
      map: texturesByStatus.THINKING,
      transparent: true,
      depthTest: false,
    });
    materials.push(bubbleMat);

    const bubbleSprite = new THREE.Sprite(bubbleMat);
    bubbleSprite.position.set(0, 0.22, 0);
    bubbleSprite.scale.set(0.62, 0.62, 1);
    bubbleSprite.renderOrder = 25;
    bubbleSprite.visible = false;
    root.add(bubbleSprite);

    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    materials.push(hitMat);
    const bubbleHitProxy = new THREE.Mesh(hitGeo, hitMat);
    bubbleHitProxy.position.set(0, 0.22, 0);
    bubbleHitProxy.layers.set(1);
    bubbleHitProxy.userData = { kind: 'indicator', agentId };
    root.add(bubbleHitProxy);
    bubbleHitTargets.push(bubbleHitProxy);

    indicators[agentId] = {
      agentId,
      root,
      statusOrbMat,
      bubbleSprite,
      bubbleMat,
      bubbleHitProxy,
      currentTextureKey: 'THINKING',
    };
  }

  return {
    indicators,
    bubbleHitTargets,
    texturesByStatus,
    disposables: { geometries, materials, textures },
  };
}
