import * as THREE from 'three';
import { AGENT_ORDER, AGENT_PROFILES } from '../../data/employees';
import { OFFICE_ROOMS } from '../../data/rooms';
import { AgentId, AgentRuntimeState, AgentStatus, RoomId, SocialActivityType } from '../../types/domain';
import { CharacterRig } from '../characters/buildCharacter';
import { AmbientPropRefs, WorkstationHandle } from '../furniture/buildFurniture';
import { IndicatorHandle, STATUS_COLORS } from '../indicators/buildIndicators';
import { AdaptiveWallRef } from '../rooms/buildOfficeLayout';

// Pre-allocated scratch math objects (zero GC in render loop)
const _camDir = new THREE.Vector2();
const _targetColor = new THREE.Color();
const _urgentColor = new THREE.Color('#EF4444');

interface ActivitySpot {
  x: number;
  z: number;
  rotY: number;
  doorX: number;
  doorZ: number;
  seated: boolean;
  midX?: number;
  midZ?: number;
}

const SOCIAL_SPOTS: Record<Exclude<SocialActivityType, 'DESK'>, ActivitySpot[]> = {
  COFFEE: [
    { x: 1.82, z: 2.2, rotY: Math.PI / 2, doorX: 0, doorZ: 0.8, seated: false, midX: 0.75, midZ: 1.65 },
    { x: 1.82, z: 3.15, rotY: Math.PI / 2, doorX: 0, doorZ: 0.8, seated: false, midX: 0.75, midZ: 1.8 },
    { x: 0.62, z: 2.6, rotY: Math.PI / 2, doorX: 0, doorZ: 0.8, seated: false, midX: 0.3, midZ: 1.7 },
  ],
  MISSION_BOARD: [
    { x: -1.5, z: 2.05, rotY: -Math.PI / 2, doorX: 0, doorZ: 0.8, seated: false },
    { x: -1.5, z: 2.78, rotY: -Math.PI * 0.58, doorX: 0, doorZ: 0.8, seated: false },
  ],
  SOFA_CHAT: [
    { x: -2.0, z: 5.88, rotY: Math.PI - 0.14, doorX: 0, doorZ: 0.8, seated: true, midX: -0.35, midZ: 3.9 },
    { x: -1.1, z: 5.88, rotY: Math.PI + 0.14, doorX: 0, doorZ: 0.8, seated: true, midX: -0.35, midZ: 3.9 },
    { x: 0.05, z: 5.15, rotY: -Math.PI * 0.62, doorX: 0, doorZ: 0.8, seated: true, midX: 0.05, midZ: 3.9 },
  ],
  MEETING: [
    { x: -0.85, z: -3.34, rotY: Math.PI, doorX: 0, doorZ: -0.8, seated: true },
    { x: 0.85, z: -3.34, rotY: Math.PI, doorX: 0, doorZ: -0.8, seated: true },
    { x: -0.85, z: -5.26, rotY: 0, doorX: 0, doorZ: -0.8, seated: true, midX: 0, midZ: -2.4 },
    { x: 0.85, z: -5.26, rotY: 0, doorX: 0, doorZ: -0.8, seated: true, midX: 0, midZ: -2.4 },
    { x: -1.79, z: -4.3, rotY: Math.PI / 2, doorX: 0, doorZ: -0.8, seated: true, midX: -2.45, midZ: -2.5 },
    { x: 1.79, z: -4.3, rotY: -Math.PI / 2, doorX: 0, doorZ: -0.8, seated: true, midX: 2.45, midZ: -2.5 },
  ],
  CORRIDOR_CHAT: [
    { x: -2.4, z: -0.15, rotY: Math.PI / 2, doorX: -2.4, doorZ: 0, seated: false },
    { x: -1.3, z: 0.15, rotY: -Math.PI / 2, doorX: -1.3, doorZ: 0, seated: false },
    { x: 2.35, z: 0.0, rotY: -Math.PI / 2, doorX: 2.35, doorZ: 0, seated: false },
  ],
};

interface Waypoint {
  x: number;
  z: number;
}

interface AgentLocomotionState {
  rigUuid: string;
  lastKey: string;
  waypoints: Waypoint[];
  targetRotY: number;
  targetSeated: boolean;
  seatedBlend: number;
  isWalking: boolean;
}

const locomotionMap = new Map<AgentId, AgentLocomotionState>();

function getZoneDoor(x: number, z: number): { zone: string; doorX: number; doorZ: number } {
  if (z < -0.75) {
    if (x < -3.4) return { zone: 'room-01', doorX: -7.3, doorZ: -0.8 };
    if (x > 3.4) return { zone: 'room-02', doorX: 7.3, doorZ: -0.8 };
    return { zone: 'room-05', doorX: 0, doorZ: -0.8 };
  }
  if (z > 0.75) {
    if (x < -3.4) return { zone: 'room-03', doorX: -7.3, doorZ: 0.8 };
    if (x > 3.4) return { zone: 'room-04', doorX: 7.3, doorZ: 0.8 };
    return { zone: 'room-06', doorX: 0, doorZ: 0.8 };
  }
  return { zone: 'corridor', doorX: x, doorZ: 0 };
}

function getHomeZone(roomId: RoomId): { zone: string; doorX: number; doorZ: number } {
  const cx = OFFICE_ROOMS[roomId].center[0];
  const cz = OFFICE_ROOMS[roomId].center[2];
  const doorZ = cz < 0 ? -0.8 : 0.8;
  const zone =
    roomId === 'room-01-executive'
      ? 'room-01'
      : roomId === 'room-02-technology'
        ? 'room-02'
        : roomId === 'room-03-finance-legal'
          ? 'room-03'
          : 'room-04';
  return { zone, doorX: cx, doorZ };
}

function dampAngle(current: number, target: number, lambda: number, delta: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * delta));
}

function buildWaypoints(
  curX: number,
  curZ: number,
  destX: number,
  destZ: number,
  destDoorX: number,
  destDoorZ: number,
  midX?: number,
  midZ?: number
): Waypoint[] {
  const pts: Waypoint[] = [];
  const startZone = getZoneDoor(curX, curZ);
  const endZone = getZoneDoor(destX, destZ);

  if (startZone.zone === endZone.zone) {
    if (startZone.zone !== 'corridor' && Math.abs(curX - destX) > 1.2) {
      // Navigate via central clear aisle so we never cut across a desk
      pts.push({ x: startZone.doorX, z: curZ });
      pts.push({ x: startZone.doorX, z: destZ });
    }
    if (midX !== undefined && midZ !== undefined) {
      pts.push({ x: midX, z: midZ });
    }
    pts.push({ x: destX, z: destZ });
    return pts;
  }

  // Exit current room into corridor z = 0
  if (startZone.zone !== 'corridor') {
    pts.push({ x: startZone.doorX, z: curZ });
    pts.push({ x: startZone.doorX, z: startZone.doorZ });
    pts.push({ x: startZone.doorX, z: 0 });
  } else {
    pts.push({ x: curX, z: 0 });
  }

  // Corridor traversal to target doorway
  if (endZone.zone !== 'corridor') {
    pts.push({ x: destDoorX, z: 0 });
    pts.push({ x: destDoorX, z: destDoorZ });
    if (midX !== undefined && midZ !== undefined) {
      pts.push({ x: midX, z: midZ });
    } else if (endZone.zone !== 'room-05' && endZone.zone !== 'room-06') {
      // Enter down clear center aisle of division office before sliding into desk seat
      pts.push({ x: destDoorX, z: destZ });
    }
  }

  pts.push({ x: destX, z: destZ });
  return pts;
}

export function resolveEffectiveVisualStatus(state: AgentRuntimeState): AgentStatus {
  if (!state.isAvailable || state.isPaused || state.status === 'OFFLINE') {
    return 'OFFLINE';
  }
  return state.status;
}

export function resolveEffectiveSocialActivity(
  state: AgentRuntimeState,
  effStatus: AgentStatus
): SocialActivityType {
  if (effStatus === 'OFFLINE' || effStatus === 'URGENT' || effStatus === 'ERROR' || effStatus === 'WORKING' || effStatus === 'RESEARCHING') {
    return 'DESK';
  }
  return state.socialActivity ?? 'DESK';
}

export function animateOfficeFrame(params: {
  elapsed: number;
  delta: number;
  displayedHour: number;
  camera: THREE.OrthographicCamera;
  controlsTarget: THREE.Vector3;
  rigs: Record<AgentId, CharacterRig>;
  workstations: Record<AgentId, WorkstationHandle>;
  indicators: Record<AgentId, IndicatorHandle>;
  texturesByStatus: Record<string, THREE.CanvasTexture>;
  adaptiveWalls: AdaptiveWallRef[];
  ambientProps?: AmbientPropRefs;
  agentStates: Record<AgentId, AgentRuntimeState>;
  selectedAgentId: AgentId | null;
  hoveredAgentId: AgentId | null;
  reducedMotion: boolean;
  disableUrgentBlinking: boolean;
  showNameplates: boolean;
}) {
  const {
    elapsed,
    delta,
    displayedHour,
    camera,
    controlsTarget,
    rigs,
    workstations,
    indicators,
    texturesByStatus,
    adaptiveWalls,
    ambientProps,
    agentStates,
    selectedAgentId,
    hoveredAgentId,
    reducedMotion,
    disableUrgentBlinking,
    showNameplates,
  } = params;

  // 0. Lifelike Ambient Props (Espresso Steam, Wall Clock, Server/Printer/Security LEDs)
  if (ambientProps) {
    // Sync analog clock hands in Lobby to current/simulated hour
    const hours12 = ((displayedHour % 12) + 12) % 12;
    const minutes = (displayedHour - Math.floor(displayedHour)) * 60;
    ambientProps.clockHourHand.rotation.z = -(hours12 / 12) * Math.PI * 2;
    ambientProps.clockMinuteHand.rotation.z = -(minutes / 60) * Math.PI * 2;

    if (!reducedMotion) {
      for (let p = 0; p < ambientProps.steamPuffs.length; p++) {
        const puff = ambientProps.steamPuffs[p];
        const baseX = (puff.userData.baseX as number) ?? 2.42;
        const baseZ = (puff.userData.baseZ as number) ?? 2.22;
        const off = (puff.userData.phaseOffset as number) ?? 0;
        const cycle = ((elapsed * 0.55 + off) % 1);
        puff.position.y = 1.46 + cycle * 0.58;
        puff.position.x = baseX + Math.sin(elapsed * 2.2 + off) * 0.035;
        puff.position.z = baseZ + Math.cos(elapsed * 1.8 + off) * 0.03;
        const s = 0.65 + Math.sin(cycle * Math.PI) * 0.85;
        puff.scale.setScalar(s);
      }

      ambientProps.serverLedMat.emissiveIntensity = 0.9 + ((Math.sin(elapsed * 4.2) + 1) * 0.5) * 0.9;
      ambientProps.printerLedMat.emissiveIntensity = 0.7 + ((Math.sin(elapsed * 2.6) + 1) * 0.5) * 0.7;
      ambientProps.sentinelAlertLedMat.emissiveIntensity = disableUrgentBlinking
        ? 0.9
        : 0.55 + ((Math.sin(elapsed * 3.1) + 1) * 0.5) * 0.85;
    }
  }

  // 1. Adaptive Cutaway Walls based on camera azimuth vector
  _camDir.set(camera.position.x - controlsTarget.x, camera.position.z - controlsTarget.z).normalize();
  for (let i = 0; i < adaptiveWalls.length; i++) {
    const w = adaptiveWalls[i];
    const dot = w.outwardNormal.dot(_camDir);
    const baseOp = (w.mesh.userData.baseOpacity as number) ?? 1.0;
    const baseH = (w.mesh.userData.baseHeight as number) ?? 2.85;

    const targetScaleY = dot > 0.25 ? 0.16 : 1.0;
    const targetOpacity = dot > 0.25 ? Math.min(baseOp, 0.32) : baseOp;

    w.mesh.scale.y = THREE.MathUtils.damp(w.mesh.scale.y, targetScaleY, 10, delta);
    w.mesh.position.y = (baseH * w.mesh.scale.y) / 2 + 0.04;
    w.material.opacity = THREE.MathUtils.damp(w.material.opacity, targetOpacity, 10, delta);
  }

  // Assign deterministic non-overlapping slot index per social activity
  const activityCounters: Record<string, number> = {};

  // 2. Per-Agent Locomotion, Social Interaction, & Workstation Feedback
  for (let i = 0; i < AGENT_ORDER.length; i++) {
    const agentId = AGENT_ORDER[i];
    const rig = rigs[agentId];
    const ws = workstations[agentId];
    const ind = indicators[agentId];
    const runtime = agentStates[agentId];
    const profile = AGENT_PROFILES[agentId];
    const effStatus = resolveEffectiveVisualStatus(runtime);
    const effSocial = resolveEffectiveSocialActivity(runtime, effStatus);
    const phase = elapsed + i * 1.15;

    // Resolve destination coordinates for current social activity
    let destX = rig.deskSeatPos.x;
    let destZ = rig.deskSeatPos.z;
    let destRotY = rig.deskFacingY;
    let destSeated = true;
    let destDoor = getHomeZone(profile.roomId);
    let midX: number | undefined;
    let midZ: number | undefined;
    let slotIdx = 0;

    if (effSocial !== 'DESK') {
      const pool = SOCIAL_SPOTS[effSocial];
      const used = activityCounters[effSocial] ?? 0;
      slotIdx = used % pool.length;
      activityCounters[effSocial] = used + 1;
      const spot = pool[slotIdx];
      destX = spot.x;
      destZ = spot.z;
      destRotY = spot.rotY;
      // Natural face-to-face turn when standing at Bistro Coffee Bar
      if (effSocial === 'COFFEE' && slotIdx === 2) {
        destRotY = Math.PI * 0.42;
      } else if (effSocial === 'COFFEE' && slotIdx === 1) {
        destRotY = -Math.PI * 0.72;
      }
      destSeated = spot.seated;
      destDoor = { zone: effSocial, doorX: spot.doorX, doorZ: spot.doorZ };
      midX = spot.midX;
      midZ = spot.midZ;
    }

    // Track locomotion state
    let loco = locomotionMap.get(agentId);
    const goalKey = `${effSocial}:${slotIdx}`;

    if (!loco || loco.rigUuid !== rig.root.uuid) {
      loco = {
        rigUuid: rig.root.uuid,
        lastKey: goalKey,
        waypoints: [],
        targetRotY: destRotY,
        targetSeated: destSeated,
        seatedBlend: destSeated ? 1 : 0,
        isWalking: false,
      };
      // Place directly at initial activity on first frame so the scene opens alive!
      rig.root.position.set(destX, 0.065, destZ);
      rig.root.rotation.y = destRotY;
      locomotionMap.set(agentId, loco);
    } else if (loco.lastKey !== goalKey) {
      loco.lastKey = goalKey;
      loco.targetRotY = destRotY;
      loco.targetSeated = destSeated;
      loco.waypoints = buildWaypoints(
        rig.root.position.x,
        rig.root.position.z,
        destX,
        destZ,
        destDoor.doorX,
        destDoor.doorZ,
        midX,
        midZ
      );
      loco.isWalking = loco.waypoints.length > 0;
    }

    // Walk along waypoints if active
    if (loco.waypoints.length > 0 && !reducedMotion) {
      loco.isWalking = true;
      // Stand up smoothly before/during walk
      loco.seatedBlend = THREE.MathUtils.damp(loco.seatedBlend, 0, 10, delta);

      const wp = loco.waypoints[0];
      const dx = wp.x - rig.root.position.x;
      const dz = wp.z - rig.root.position.z;
      const dist = Math.hypot(dx, dz);
      const speed = 2.65;

      if (dist < 0.08) {
        rig.root.position.x = wp.x;
        rig.root.position.z = wp.z;
        loco.waypoints.shift();
        if (loco.waypoints.length === 0) {
          loco.isWalking = false;
        }
      } else {
        const moveStep = Math.min(dist, speed * delta);
        rig.root.position.x += (dx / dist) * moveStep;
        rig.root.position.z += (dz / dist) * moveStep;
        const walkYaw = Math.atan2(dx, dz);
        rig.root.rotation.y = dampAngle(rig.root.rotation.y, walkYaw, 10, delta);
      }
    } else {
      if (reducedMotion && loco.waypoints.length > 0) {
        rig.root.position.set(destX, 0.065, destZ);
        loco.waypoints = [];
      }
      loco.isWalking = false;
      rig.root.rotation.y = dampAngle(rig.root.rotation.y, loco.targetRotY, 8, delta);
      loco.seatedBlend = THREE.MathUtils.damp(loco.seatedBlend, loco.targetSeated ? 1 : 0, 8, delta);
    }

    // Selection & Hover Ring Highlight
    const isSelected = selectedAgentId === agentId;
    const isHovered = hoveredAgentId === agentId;
    const targetRingOp = isSelected ? 0.92 : isHovered ? 0.55 : 0.0;
    rig.selectionRingMat.opacity = THREE.MathUtils.damp(rig.selectionRingMat.opacity, targetRingOp, 12, delta);
    rig.nameplateSprite.visible = showNameplates;

    // Status Orb Color
    _targetColor.set(STATUS_COLORS[effStatus]);
    ind.statusOrbMat.color.lerp(_targetColor, 0.2);
    ind.statusOrbMat.emissive.lerp(_targetColor, 0.2);
    ind.statusOrbMat.emissiveIntensity = effStatus === 'OFFLINE' ? 0.1 : 0.95;

    // Overhead Notification Bubble
    const hasBubble = effStatus !== 'IDLE' && effStatus !== 'WORKING' && effStatus !== 'OFFLINE';
    ind.bubbleSprite.visible = hasBubble;
    ind.bubbleHitProxy.visible = hasBubble;

    if (hasBubble && texturesByStatus[effStatus]) {
      if (ind.currentTextureKey !== effStatus) {
        ind.bubbleMat.map = texturesByStatus[effStatus];
        ind.bubbleMat.needsUpdate = true;
        ind.currentTextureKey = effStatus;
      }
      const bob = reducedMotion ? 0 : Math.sin(elapsed * 2.6 + i) * 0.055;
      ind.bubbleSprite.position.y = 0.24 + bob;
      const pulse =
        !reducedMotion && (effStatus === 'WAITING_APPROVAL' || effStatus === 'URGENT')
          ? 0.62 + Math.sin(elapsed * 3.5) * 0.05
          : 0.6;
      ind.bubbleSprite.scale.set(pulse, pulse, 1);
    }

    // Monitor Screen Texture
    const targetScreenTex =
      effStatus === 'OFFLINE'
        ? ws.screenTextures.off
        : effStatus === 'ERROR'
          ? ws.screenTextures.error
          : effStatus === 'IDLE' || effSocial !== 'DESK'
            ? ws.screenTextures.standby
            : ws.screenTextures.active;

    for (let m = 0; m < ws.screenMats.length; m++) {
      if (ws.screenMats[m].map !== targetScreenTex) {
        ws.screenMats[m].map = targetScreenTex;
        ws.screenMats[m].emissiveMap = targetScreenTex;
        ws.screenMats[m].emissiveIntensity =
          effStatus === 'OFFLINE' ? 0 : effStatus === 'IDLE' || effSocial !== 'DESK' ? 0.3 : 0.7;
        ws.screenMats[m].needsUpdate = true;
      }
    }

    // Desk Edge Strip (URGENT slow non-strobing red pulse or identity trim)
    if (effStatus === 'URGENT') {
      ws.edgeStripMat.color.copy(_urgentColor);
      ws.edgeStripMat.emissive.copy(_urgentColor);
      if (reducedMotion || disableUrgentBlinking) {
        ws.edgeStripMat.emissiveIntensity = 0.85;
      } else {
        ws.edgeStripMat.emissiveIntensity = 0.35 + ((Math.sin(elapsed * 2.8) + 1) * 0.5) * 0.95;
      }
    } else {
      _targetColor.set(profile.accentColor);
      ws.edgeStripMat.color.lerp(_targetColor, 0.15);
      ws.edgeStripMat.emissive.lerp(_targetColor, 0.15);
      ws.edgeStripMat.emissiveIntensity = effStatus === 'OFFLINE' ? 0.04 : 0.22;
    }

    // Coffee Cup prop visibility
    rig.coffeeCupMesh.visible = !loco.isWalking && effSocial === 'COFFEE' && effStatus !== 'OFFLINE';

    // Pelvis height & leg articulation (Seated <-> Standing/Walking)
    const sb = loco.seatedBlend;
    rig.pelvisGroup.position.y = THREE.MathUtils.lerp(0.78, 0.47, sb);

    if (loco.isWalking) {
      // Natural bipedal walk cycle
      const stride = elapsed * 8.5 + i;
      const swing = Math.sin(stride) * 0.48;
      rig.pelvisGroup.position.y = 0.78 + Math.abs(Math.sin(stride)) * 0.035;
      rig.leftHip.rotation.x = swing;
      rig.rightHip.rotation.x = -swing;
      rig.leftKnee.rotation.x = Math.max(0, -swing * 0.75);
      rig.rightKnee.rotation.x = Math.max(0, swing * 0.75);

      rig.torsoGroup.rotation.x = 0.06;
      rig.torsoGroup.rotation.y = Math.sin(stride) * 0.06;
      rig.headGroup.rotation.set(0.03, 0, 0);

      rig.leftShoulder.rotation.set(-swing * 0.55, 0, 0);
      rig.rightShoulder.rotation.set(swing * 0.55, 0, 0);
      rig.leftForearm.rotation.x = -0.35;
      rig.rightForearm.rotation.x = -0.35;
      continue;
    }

    // Apply seated/standing leg angles
    rig.leftHip.rotation.x = THREE.MathUtils.lerp(0, -Math.PI / 2, sb);
    rig.rightHip.rotation.x = THREE.MathUtils.lerp(0, -Math.PI / 2, sb);
    rig.leftKnee.rotation.x = THREE.MathUtils.lerp(0, Math.PI / 2, sb);
    rig.rightKnee.rotation.x = THREE.MathUtils.lerp(0, Math.PI / 2, sb);
    rig.torsoGroup.rotation.y = 0;

    if (reducedMotion || effStatus === 'OFFLINE') {
      rig.torsoGroup.rotation.x = effStatus === 'OFFLINE' ? 0.06 : 0;
      rig.headGroup.rotation.set(effStatus === 'OFFLINE' ? 0.18 : 0, 0, 0);
      rig.leftShoulder.rotation.set(-0.35 * sb, 0, 0);
      rig.rightShoulder.rotation.set(-0.35 * sb, 0, 0);
      rig.leftForearm.rotation.x = -0.7 * sb - 0.2;
      rig.rightForearm.rotation.x = -0.7 * sb - 0.2;
      continue;
    }

    const breath = Math.sin(phase * 1.8) * 0.01;
    rig.torsoGroup.position.y = 0.06 + breath;

    // Social Lounge / Meeting / Coffee / Mission Board Animations
    if (effSocial === 'COFFEE') {
      // Holding coffee cup in right hand, sipping periodically
      const sipWave = Math.max(0, Math.sin(elapsed * 1.35 + i * 1.7));
      const isSipping = sipWave > 0.55;
      rig.torsoGroup.rotation.x = -0.02;
      rig.headGroup.rotation.y = Math.sin(phase * 0.65) * 0.24;
      rig.headGroup.rotation.x = isSipping ? -0.08 : 0.03;
      rig.headGroup.rotation.z = Math.sin(phase * 0.5) * 0.04;

      rig.leftShoulder.rotation.set(-0.12, 0, 0.05);
      rig.leftForearm.rotation.x = -0.35;

      const targetRightSh = isSipping ? -0.95 : -0.45;
      const targetRightFa = isSipping ? -1.35 : -0.82;
      rig.rightShoulder.rotation.x = THREE.MathUtils.damp(rig.rightShoulder.rotation.x, targetRightSh, 7, delta);
      rig.rightForearm.rotation.x = THREE.MathUtils.damp(rig.rightForearm.rotation.x, targetRightFa, 7, delta);
    } else if (effSocial === 'MISSION_BOARD') {
      // Standing facing Mission Board, scanning & nodding thoughtfully
      rig.torsoGroup.rotation.x = -0.02;
      rig.headGroup.rotation.y = Math.sin(phase * 0.85) * 0.28;
      rig.headGroup.rotation.x = -0.08 + Math.sin(phase * 1.4) * 0.06;
      rig.headGroup.rotation.z = Math.sin(phase * 0.5) * 0.04;
      rig.leftShoulder.rotation.set(-0.22, 0, 0);
      rig.leftForearm.rotation.x = -0.65;
      // Right hand occasional pointing/chin gesture
      rig.rightShoulder.rotation.set(-0.55 + Math.sin(phase * 1.1) * 0.14, 0, 0);
      rig.rightForearm.rotation.x = -1.05 + Math.cos(phase * 1.1) * 0.18;
    } else if (effSocial === 'SOFA_CHAT') {
      // Seated relaxed on lobby sofa, animated chat gestures toward peer
      rig.torsoGroup.rotation.x = -0.08;
      rig.torsoGroup.rotation.y = Math.sin(phase * 0.7) * 0.12;
      rig.headGroup.rotation.y = Math.sin(phase * 1.2) * 0.34;
      rig.headGroup.rotation.x = Math.sin(phase * 2.1) * 0.05;
      rig.leftShoulder.rotation.set(-0.45 + Math.sin(elapsed * 2.4 + i) * 0.12, 0, 0);
      rig.rightShoulder.rotation.set(-0.52 + Math.cos(elapsed * 2.1 + i) * 0.15, 0, 0);
      rig.leftForearm.rotation.x = -0.82 + Math.sin(elapsed * 3.1 + i) * 0.2;
      rig.rightForearm.rotation.x = -0.88 + Math.cos(elapsed * 2.7 + i) * 0.22;
    } else if (effSocial === 'MEETING') {
      // Seated around meeting room conference table, presenting/discussing
      rig.torsoGroup.rotation.x = 0.04;
      rig.torsoGroup.rotation.y = Math.sin(phase * 0.8) * 0.1;
      rig.headGroup.rotation.y = Math.sin(phase * 1.1) * 0.32;
      rig.headGroup.rotation.x = Math.sin(phase * 1.9) * 0.06;
      rig.leftShoulder.rotation.set(-0.52, 0, 0);
      rig.rightShoulder.rotation.set(-0.58 + Math.sin(elapsed * 2.5 + i) * 0.12, 0, 0);
      rig.leftForearm.rotation.x = -0.85 + Math.sin(elapsed * 2.8 + i) * 0.15;
      rig.rightForearm.rotation.x = -0.9 + Math.cos(elapsed * 3.0 + i) * 0.18;
    } else if (effSocial === 'CORRIDOR_CHAT') {
      // Standing in corridor chatting casually
      rig.torsoGroup.rotation.x = 0.02;
      rig.torsoGroup.rotation.y = Math.sin(phase * 0.9) * 0.1;
      rig.headGroup.rotation.y = Math.sin(phase * 1.3) * 0.28;
      rig.headGroup.rotation.x = Math.sin(phase * 2.2) * 0.05;
      rig.leftShoulder.rotation.set(-0.28, 0, 0);
      rig.rightShoulder.rotation.set(-0.4 + Math.sin(elapsed * 2.6 + i) * 0.14, 0, 0);
      rig.leftForearm.rotation.x = -0.65;
      rig.rightForearm.rotation.x = -0.88 + Math.cos(elapsed * 2.8 + i) * 0.22;
    } else {
      // DESK: 12-state desk behaviors
      if (effStatus === 'WORKING') {
        rig.torsoGroup.rotation.x = 0.08;
        rig.headGroup.rotation.x = 0.06 + Math.sin(phase * 1.2) * 0.03;
        rig.headGroup.rotation.y = Math.sin(phase * 0.7) * 0.08;
        rig.leftShoulder.rotation.set(-0.58, 0, 0);
        rig.rightShoulder.rotation.set(-0.58, 0, 0);
        rig.leftForearm.rotation.x = -0.92 + Math.sin(elapsed * 9.5 + i) * 0.14;
        rig.rightForearm.rotation.x = -0.92 + Math.cos(elapsed * 9.5 + i) * 0.14;
      } else if (effStatus === 'RESEARCHING') {
        rig.torsoGroup.rotation.x = 0.06;
        rig.headGroup.rotation.y = Math.sin(phase * 1.1) * 0.24;
        rig.headGroup.rotation.x = 0.04;
        const burst = Math.sin(elapsed * 1.4) > 0 ? 1 : 0.15;
        rig.leftShoulder.rotation.set(-0.56, 0, 0);
        rig.rightShoulder.rotation.set(-0.56, 0, 0);
        rig.leftForearm.rotation.x = -0.92 + Math.sin(elapsed * 8.0) * 0.12 * burst;
        rig.rightForearm.rotation.x = -0.92 + Math.cos(elapsed * 8.0) * 0.12 * burst;
      } else if (effStatus === 'THINKING') {
        rig.torsoGroup.rotation.x = -0.04;
        rig.headGroup.rotation.x = 0.14;
        rig.headGroup.rotation.z = Math.sin(phase * 0.8) * 0.06;
        rig.headGroup.rotation.y = Math.sin(phase * 0.5) * 0.1;
        rig.leftShoulder.rotation.set(-0.48, 0, 0);
        rig.rightShoulder.rotation.set(-0.48, 0, 0);
        rig.leftForearm.rotation.x = -0.65;
        rig.rightForearm.rotation.x = -0.65;
      } else if (effStatus === 'COLLABORATING') {
        rig.torsoGroup.rotation.x = 0.02;
        rig.headGroup.rotation.y = Math.sin(phase * 1.4) * 0.35;
        rig.headGroup.rotation.x = -0.02;
        rig.leftShoulder.rotation.set(-0.5, 0, 0);
        rig.rightShoulder.rotation.set(-0.5, 0, 0);
        rig.leftForearm.rotation.x = -0.7 + Math.sin(elapsed * 3.2) * 0.18;
        rig.rightForearm.rotation.x = -0.75 + Math.cos(elapsed * 2.8) * 0.15;
      } else if (effStatus === 'WAITING_APPROVAL' || effStatus === 'REPORT_READY') {
        rig.torsoGroup.rotation.x = -0.05;
        rig.headGroup.rotation.x = -0.04;
        rig.headGroup.rotation.y = Math.sin(phase * 0.9) * 0.16;
        rig.leftShoulder.rotation.set(-0.44, 0, 0);
        rig.rightShoulder.rotation.set(-0.44, 0, 0);
        rig.leftForearm.rotation.x = -0.55;
        rig.rightForearm.rotation.x = -0.55;
      } else if (effStatus === 'REVIEWING') {
        rig.torsoGroup.rotation.x = 0.07;
        rig.headGroup.rotation.x = 0.1;
        rig.headGroup.rotation.y = Math.sin(phase * 1.5) * 0.18;
        rig.leftShoulder.rotation.set(-0.54, 0, 0);
        rig.rightShoulder.rotation.set(-0.54, 0, 0);
        rig.leftForearm.rotation.x = -0.82;
        rig.rightForearm.rotation.x = -0.85 + Math.sin(elapsed * 2.2) * 0.06;
      } else if (effStatus === 'URGENT' || effStatus === 'ERROR') {
        rig.torsoGroup.rotation.x = 0.1;
        rig.headGroup.rotation.y = Math.sin(phase * 2.2) * 0.22;
        rig.leftShoulder.rotation.set(-0.58, 0, 0);
        rig.rightShoulder.rotation.set(-0.58, 0, 0);
        rig.leftForearm.rotation.x = -0.88;
        rig.rightForearm.rotation.x = -0.88;
      } else if (effStatus === 'COMPLETED') {
        rig.torsoGroup.rotation.x = -0.06;
        rig.headGroup.rotation.x = Math.sin(elapsed * 3.0) * 0.06;
        rig.leftShoulder.rotation.set(-0.46, 0, 0);
        rig.rightShoulder.rotation.set(-0.46, 0, 0);
        rig.leftForearm.rotation.x = -0.6;
        rig.rightForearm.rotation.x = -0.6;
      } else {
        rig.torsoGroup.rotation.x = -0.04;
        rig.headGroup.rotation.x = 0.02;
        rig.headGroup.rotation.y = Math.sin(phase * 0.45) * 0.18;
        rig.headGroup.rotation.z = 0;
        rig.leftShoulder.rotation.set(-0.45, 0, 0);
        rig.rightShoulder.rotation.set(-0.45, 0, 0);
        rig.leftForearm.rotation.x = -0.58;
        rig.rightForearm.rotation.x = -0.58;
      }
    }
  }
}
