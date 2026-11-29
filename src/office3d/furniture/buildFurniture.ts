import * as THREE from 'three';
import { AGENT_ORDER, AGENT_PROFILES } from '../../data/employees';
import { AgentId } from '../../types/domain';
import {
  createBoardTexture,
  createCoffeeMenuTexture,
  createLoungeRugTexture,
  createMeetingScreenTexture,
  createMissionBoardTexture,
  createMonitorScreenTexture,
  createWallClockTexture,
  createWallSignTexture,
} from '../materials/textures';

export interface WorkstationHandle {
  agentId: AgentId;
  group: THREE.Group;
  edgeStripMat: THREE.MeshStandardMaterial;
  screenMats: THREE.MeshStandardMaterial[];
  screenTextures: {
    active: THREE.CanvasTexture;
    standby: THREE.CanvasTexture;
    error: THREE.CanvasTexture;
    off: THREE.CanvasTexture;
  };
}

export interface AmbientPropRefs {
  steamPuffs: THREE.Mesh[];
  clockHourHand: THREE.Group;
  clockMinuteHand: THREE.Group;
  serverLedMat: THREE.MeshStandardMaterial;
  sentinelAlertLedMat: THREE.MeshStandardMaterial;
  printerLedMat: THREE.MeshStandardMaterial;
}

export interface OfficeFurnitureHandle {
  group: THREE.Group;
  workstations: Record<AgentId, WorkstationHandle>;
  lampMaterials: THREE.MeshStandardMaterial[];
  ambientProps: AmbientPropRefs;
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  };
}

export function buildOfficeFurniture(anisotropy: number): OfficeFurnitureHandle {
  const group = new THREE.Group();
  group.name = 'OfficeFurniture';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const lampMaterials: THREE.MeshStandardMaterial[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // Shared PBR materials
  const walnutMat = trackMat(new THREE.MeshStandardMaterial({ color: '#4F3424', roughness: 0.55, metalness: 0.08 }));
  const oakMat = trackMat(new THREE.MeshStandardMaterial({ color: '#7A5A3E', roughness: 0.58, metalness: 0.05 }));
  const espressoMat = trackMat(new THREE.MeshStandardMaterial({ color: '#332118', roughness: 0.5, metalness: 0.1 }));
  const darkMetalMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.35, metalness: 0.78 }));
  const brushedSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.25, metalness: 0.88 }));
  const graphiteMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1F2937', roughness: 0.5, metalness: 0.35 }));
  const fabricDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: '#27303F', roughness: 0.85, metalness: 0.02 }));
  const fabricSofaMat = trackMat(new THREE.MeshStandardMaterial({ color: '#3B4659', roughness: 0.88, metalness: 0.02 }));
  const cushionMat = trackMat(new THREE.MeshStandardMaterial({ color: '#D97706', roughness: 0.82, metalness: 0.02 }));
  const potMat = trackMat(new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.7, metalness: 0.05 }));
  const soilMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2C221A', roughness: 0.95, metalness: 0 }));
  const leafMat = trackMat(new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.65, metalness: 0.05 }));
  const paperMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.85, metalness: 0 }));
  const ceramicMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.35, metalness: 0.05 }));
  const coffeeLiquidMat = trackMat(new THREE.MeshStandardMaterial({ color: '#3E2212', roughness: 0.2, metalness: 0.05 }));

  const createPlant = (x: number, z: number, scale = 0.9) => {
    const p = new THREE.Group();
    p.position.set(x, 0.065, z);
    p.scale.setScalar(scale);

    const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.16, 0.4, 12)), potMat);
    pot.position.y = 0.2;
    pot.castShadow = true;
    pot.receiveShadow = true;
    p.add(pot);

    const soil = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 12)), soilMat);
    soil.position.y = 0.39;
    p.add(soil);

    for (let i = 0; i < 6; i++) {
      const leaf = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.1, 0.42, 6)), leafMat);
      const angle = (i / 6) * Math.PI * 2;
      leaf.position.set(Math.cos(angle) * 0.11, 0.58 + (i % 2) * 0.09, Math.sin(angle) * 0.11);
      leaf.rotation.z = -Math.cos(angle) * 0.38;
      leaf.rotation.x = Math.sin(angle) * 0.38;
      leaf.castShadow = true;
      p.add(leaf);
    }
    group.add(p);
  };

  const createErgoChair = (parent: THREE.Group, x: number, z: number, rotY: number, accentHex: string) => {
    const chair = new THREE.Group();
    chair.position.set(x, 0.065, z);
    chair.rotation.y = rotY;

    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.038, 0.048, 0.36, 8)), brushedSteelMat);
    stem.position.y = 0.2;
    chair.add(stem);

    for (let i = 0; i < 5; i++) {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.032, 0.27)), darkMetalMat);
      const a = (i / 5) * Math.PI * 2;
      leg.position.set(Math.sin(a) * 0.13, 0.038, Math.cos(a) * 0.13);
      leg.rotation.y = a;
      chair.add(leg);
    }

    const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.075, 0.46)), fabricDarkMat);
    seat.position.y = 0.42;
    seat.castShadow = true;
    chair.add(seat);

    const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.52, 0.065)), fabricDarkMat);
    back.position.set(0, 0.7, -0.2);
    back.rotation.x = -0.08;
    back.castShadow = true;
    chair.add(back);

    const accentBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.38, 0.035, 0.02)),
      trackMat(new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 0.25 }))
    );
    accentBar.position.set(0, 0.9, -0.23);
    chair.add(accentBar);

    [-0.25, 0.25].forEach((ax) => {
      const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.035, 0.3)), darkMetalMat);
      arm.position.set(ax, 0.59, -0.02);
      chair.add(arm);
    });

    parent.add(chair);
  };

  // 1. Build 8 compact specialized workstations
  const workstations = {} as Record<AgentId, WorkstationHandle>;

  for (const agentId of AGENT_ORDER) {
    const profile = AGENT_PROFILES[agentId];
    const ws = new THREE.Group();
    ws.name = `Workstation-${agentId}`;
    ws.position.set(profile.deskPosition[0], 0, profile.deskPosition[2]);
    ws.rotation.y = profile.deskRotationY;

    const topMat =
      profile.roomId === 'room-01-executive'
        ? walnutMat
        : profile.roomId === 'room-03-finance-legal'
          ? oakMat
          : graphiteMat;

    const deskW = agentId === 'ARIA' || agentId === 'ATLAS' ? 1.72 : 1.56;
    const deskD = 0.84;
    const deskTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(deskW, 0.065, deskD)), topMat);
    deskTop.position.set(0, 0.78, 0);
    deskTop.castShadow = true;
    deskTop.receiveShadow = true;
    ws.add(deskTop);

    [
      [-deskW / 2 + 0.08, -deskD / 2 + 0.08],
      [deskW / 2 - 0.08, -deskD / 2 + 0.08],
      [-deskW / 2 + 0.08, deskD / 2 - 0.08],
      [deskW / 2 - 0.08, deskD / 2 - 0.08],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.72, 0.06)), darkMetalMat);
      leg.position.set(lx, 0.4, lz);
      leg.castShadow = true;
      ws.add(leg);
    });

    const modesty = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(deskW - 0.22, 0.34, 0.03)), darkMetalMat);
    modesty.position.set(0, 0.56, deskD / 2 - 0.1);
    ws.add(modesty);

    const edgeStripMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: profile.accentColor,
        emissive: profile.accentColor,
        emissiveIntensity: 0.2,
        roughness: 0.25,
        metalness: 0.6,
      })
    );
    const edgeStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(deskW + 0.02, 0.022, deskD + 0.02)), edgeStripMat);
    edgeStrip.position.set(0, 0.74, 0);
    ws.add(edgeStrip);

    const screenTextures = {
      active: trackTex(createMonitorScreenTexture(profile.accentColor, 'active', anisotropy)),
      standby: trackTex(createMonitorScreenTexture(profile.accentColor, 'standby', anisotropy)),
      error: trackTex(createMonitorScreenTexture(profile.accentColor, 'error', anisotropy)),
      off: trackTex(createMonitorScreenTexture(profile.accentColor, 'off', anisotropy)),
    };

    const screenMats: THREE.MeshStandardMaterial[] = [];
    const addMonitor = (mx: number, mz: number, mw: number, mh: number, rotY = 0) => {
      const monGroup = new THREE.Group();
      monGroup.position.set(mx, 0.815, mz);
      monGroup.rotation.y = rotY;

      const standBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.02, 0.14)), brushedSteelMat);
      standBase.position.y = 0.01;
      monGroup.add(standBase);

      const standNeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.2, 0.035)), brushedSteelMat);
      standNeck.position.set(0, 0.11, -0.04);
      monGroup.add(standNeck);

      const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(mw, mh, 0.03)), darkMetalMat);
      frame.position.set(0, 0.22 + mh / 2, 0);
      frame.castShadow = true;
      monGroup.add(frame);

      const sMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: screenTextures.active,
          emissiveMap: screenTextures.active,
          emissive: '#FFFFFF',
          emissiveIntensity: 0.65,
          roughness: 0.2,
          metalness: 0.1,
        })
      );
      screenMats.push(sMat);

      const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(mw - 0.04, mh - 0.04)), sMat);
      screen.position.set(0, 0.22 + mh / 2, -0.017);
      screen.rotation.y = Math.PI;
      monGroup.add(screen);

      ws.add(monGroup);
    };

    if (agentId === 'ATLAS' || agentId === 'SENTINEL') {
      addMonitor(-0.32, 0.2, 0.56, 0.34, -0.16);
      addMonitor(0.32, 0.2, 0.56, 0.34, 0.16);
    } else if (agentId === 'ARIA') {
      addMonitor(0, 0.21, 0.92, 0.36, 0);
      const tablet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.015, 0.22)), darkMetalMat);
      tablet.position.set(-0.46, 0.822, -0.12);
      ws.add(tablet);
      [-0.66, 0.66].forEach((sx) => {
        const spk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.15, 0.24, 0.16)), graphiteMat);
        spk.position.set(sx, 0.94, 0.2);
        spk.castShadow = true;
        ws.add(spk);
      });
    } else {
      addMonitor(0, 0.21, 0.68, 0.38, 0);
    }

    const kb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.02, 0.13)), darkMetalMat);
    kb.position.set(0, 0.822, -0.14);
    ws.add(kb);

    const mouse = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.02, 0.09)), brushedSteelMat);
    mouse.position.set(0.28, 0.822, -0.14);
    ws.add(mouse);

    if (agentId === 'ORION' || agentId === 'LEXA') {
      const stack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.07, 0.26)), paperMat);
      stack.position.set(-0.5, 0.85, 0.04);
      ws.add(stack);
    }
    if (agentId === 'NADIA' || agentId === 'NEXUS') {
      const lampBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.08, 0.025, 12)), brushedSteelMat);
      lampBase.position.set(0.56, 0.825, 0.18);
      ws.add(lampBase);
      const lampArm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.3, 8)), brushedSteelMat);
      lampArm.position.set(0.56, 0.97, 0.18);
      ws.add(lampArm);
      const shadeMat = trackMat(
        new THREE.MeshStandardMaterial({ color: '#FDE68A', emissive: '#F59E0B', emissiveIntensity: 0.4 })
      );
      lampMaterials.push(shadeMat);
      const lampShade = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.095, 0.11, 12)),
        shadeMat
      );
      lampShade.position.set(0.5, 1.11, 0.14);
      lampShade.rotation.z = 0.4;
      ws.add(lampShade);
    }

    createErgoChair(ws, 0, -0.58, 0, profile.accentColor);

    group.add(ws);
    workstations[agentId] = {
      agentId,
      group: ws,
      edgeStripMat,
      screenMats,
      screenTextures,
    };
  }

  const brassMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.25, metalness: 0.85 }));
  const glassDomeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#E2E8F0',
      roughness: 0.1,
      metalness: 0.1,
      transparent: true,
      opacity: 0.35,
    })
  );
  const pastryMat = trackMat(new THREE.MeshStandardMaterial({ color: '#D97706', roughness: 0.72, metalness: 0.02 }));

  // ROOM 01 COMPACT PROPS: Executive & Strategy Office (x: -10.8..-3.8, z: -7.4..-0.8)
  {
    const r1 = new THREE.Group();
    const credenza = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 0.72, 0.44)), walnutMat);
    credenza.position.set(-7.3, 0.42, -6.95);
    credenza.castShadow = true;
    r1.add(credenza);

    // Executive Award Trophy on credenza
    const trophyBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.08, 0.16)), darkMetalMat);
    trophyBase.position.set(-6.55, 0.82, -6.92);
    r1.add(trophyBase);
    const trophyPillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.06, 0.26, 12)), brassMat);
    trophyPillar.position.set(-6.55, 0.99, -6.92);
    r1.add(trophyPillar);
    const trophyGlobe = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.08, 0)), glassDomeMat);
    trophyGlobe.position.set(-6.55, 1.18, -6.92);
    r1.add(trophyGlobe);

    // Executive guest armchair near Strategy Board
    const guestChair = new THREE.Group();
    guestChair.position.set(-9.65, 0.065, -2.5);
    guestChair.rotation.y = Math.PI * 0.28;
    const gcSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.34, 0.52)), fabricDarkMat);
    gcSeat.position.y = 0.2;
    gcSeat.castShadow = true;
    guestChair.add(gcSeat);
    const gcBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.42, 0.12)), fabricDarkMat);
    gcBack.position.set(0, 0.48, -0.2);
    guestChair.add(gcBack);
    r1.add(guestChair);

    const logoTex = trackTex(createWallSignTexture('TENANG ADA BAYU', 'EXECUTIVE SUITE', '#8B5CF6', anisotropy));
    const logoPanel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.8, 0.88, 0.07)),
      trackMat(new THREE.MeshStandardMaterial({ map: logoTex, roughness: 0.35, metalness: 0.2 }))
    );
    logoPanel.position.set(-7.3, 1.85, -7.25);
    r1.add(logoPanel);

    const planTex = trackTex(createBoardTexture('SMART PLANNING BOARD', '#8B5CF6', 'strategy', anisotropy));
    const planBoard = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.07, 1.2, 2.2)),
      trackMat(new THREE.MeshStandardMaterial({ map: planTex, roughness: 0.3, emissive: '#1E1B4B', emissiveIntensity: 0.2 }))
    );
    planBoard.position.set(-10.64, 1.75, -2.8);
    r1.add(planBoard);

    group.add(r1);
    createPlant(-4.45, -6.8, 0.85);
  }

  // ROOM 02 COMPACT PROPS: Technology & Intelligence Office (x: +3.8..+10.8, z: -7.4..-0.8)
  let serverLedMat!: THREE.MeshStandardMaterial;
  {
    const r2 = new THREE.Group();
    [9.1, 10.0].forEach((sx) => {
      const rack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 2.05, 0.72)), darkMetalMat);
      rack.position.set(sx, 1.09, -6.82);
      rack.castShadow = true;
      r2.add(rack);
      // Perforated grille front inset
      const grille = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.6, 1.85, 0.03)), graphiteMat);
      grille.position.set(sx, 1.09, -6.45);
      r2.add(grille);
    });

    // Overhead cable bridge between server racks
    const conduit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.65, 0.06, 0.28)), brushedSteelMat);
    conduit.position.set(9.55, 2.15, -6.82);
    r2.add(conduit);

    const ledGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.025, 0.025));
    serverLedMat = trackMat(new THREE.MeshStandardMaterial({ color: '#06B6D4', emissive: '#06B6D4', emissiveIntensity: 1.4 }));
    const ledInstanced = new THREE.InstancedMesh(ledGeo, serverLedMat, 32);
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let r = 0; r < 2; r++) {
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 2; col++) {
          dummy.position.set(8.92 + r * 0.9 + col * 0.22, 0.48 + row * 0.2, -6.425);
          dummy.updateMatrix();
          ledInstanced.setMatrixAt(idx++, dummy.matrix);
        }
      }
    }
    ledInstanced.computeBoundingSphere();
    r2.add(ledInstanced);

    const analyticsTex = trackTex(createBoardTexture('TELEMETRY & DATA INTELLIGENCE', '#06B6D4', 'analytics', anisotropy));
    const analyticsWall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.5, 1.25, 0.07)),
      trackMat(new THREE.MeshStandardMaterial({ map: analyticsTex, emissive: '#083344', emissiveIntensity: 0.25 }))
    );
    analyticsWall.position.set(5.8, 1.8, -7.25);
    r2.add(analyticsWall);

    const techWb = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.07, 1.15, 2.1)),
      trackMat(new THREE.MeshStandardMaterial({ map: analyticsTex, roughness: 0.25 }))
    );
    techWb.position.set(10.64, 1.75, -2.5);
    r2.add(techWb);

    group.add(r2);
  }

  // ROOM 03 COMPACT PROPS: Finance & Legal Office (x: -10.8..-3.8, z: +0.8..+7.4)
  let printerLedMat!: THREE.MeshStandardMaterial;
  {
    const r3 = new THREE.Group();
    const bookcase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 1.95, 0.44)), walnutMat);
    bookcase.position.set(-9.3, 1.04, 7.04);
    bookcase.castShadow = true;
    r3.add(bookcase);

    const bookColors = ['#10B981', '#F59E0B', '#334155', '#78350F', '#1E3A8A', '#7C2D12'];
    for (let s = 0; s < 3; s++) {
      for (let b = 0; b < 7; b++) {
        const bh = 0.25 + ((s + b) % 3) * 0.04;
        const bk = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.11, bh, 0.26)),
          trackMat(new THREE.MeshStandardMaterial({ color: bookColors[(s + b) % bookColors.length], roughness: 0.7 }))
        );
        bk.position.set(-10.0 + b * 0.22, 0.58 + bh / 2 + s * 0.5, 6.95);
        r3.add(bk);
      }
    }

    [-5.25, -4.5].forEach((fx) => {
      const cab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 1.25, 0.5)), brushedSteelMat);
      cab.position.set(fx, 0.69, 7.0);
      cab.castShadow = true;
      r3.add(cab);
    });

    // Brass Scales of Justice sculpture on top of legal filing cabinet
    const scaleBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 0.04, 14)), brassMat);
    scaleBase.position.set(-4.5, 1.335, 7.0);
    r3.add(scaleBase);
    const scaleStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.02, 0.32, 8)), brassMat);
    scaleStem.position.set(-4.5, 1.5, 7.0);
    r3.add(scaleStem);
    const scaleBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.018, 0.018)), brassMat);
    scaleBeam.position.set(-4.5, 1.65, 7.0);
    r3.add(scaleBeam);
    [-0.14, 0.14].forEach((px) => {
      const pan = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.035, 0.025, 12)), brassMat);
      pan.position.set(-4.5 + px, 1.52, 7.0);
      r3.add(pan);
    });

    const printerBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.62, 0.52)), graphiteMat);
    printerBase.position.set(-7.15, 0.37, 7.0);
    printerBase.castShadow = true;
    r3.add(printerBase);
    const printerTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.24, 0.44)), paperMat);
    printerTop.position.set(-7.15, 0.8, 7.0);
    r3.add(printerTop);
    printerLedMat = trackMat(new THREE.MeshStandardMaterial({ color: '#22C55E', emissive: '#22C55E', emissiveIntensity: 1.1 }));
    const printerLed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.025, 0.02)), printerLedMat);
    printerLed.position.set(-6.96, 0.72, 6.77);
    r3.add(printerLed);

    const finTex = trackTex(createBoardTexture('LEDGER & COMPLIANCE', '#10B981', 'finance', anisotropy));
    const finWall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.07, 1.2, 2.2)),
      trackMat(new THREE.MeshStandardMaterial({ map: finTex, emissive: '#064E3B', emissiveIntensity: 0.2 }))
    );
    finWall.position.set(-10.64, 1.75, 2.4);
    r3.add(finWall);

    group.add(r3);
    createPlant(-4.45, 1.45, 0.85);
  }

  // ROOM 04 COMPACT PROPS: Creative & Quality Control Office (x: +3.8..+10.8, z: +0.8..+7.4)
  let sentinelAlertLedMat!: THREE.MeshStandardMaterial;
  {
    const r4 = new THREE.Group();
    const midiStand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 0.7, 0.38)), darkMetalMat);
    midiStand.position.set(5.6, 0.41, 6.95);
    midiStand.castShadow = true;
    r4.add(midiStand);
    const midiBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.98, 0.065, 0.3)), graphiteMat);
    midiBody.position.set(5.6, 0.8, 6.95);
    r4.add(midiBody);
    // Individual white & black MIDI keyboard keys
    for (let k = 0; k < 12; k++) {
      const wKey = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.068, 0.025, 0.16)), paperMat);
      wKey.position.set(5.18 + k * 0.075, 0.84, 6.89);
      r4.add(wKey);
      if (k % 7 !== 2 && k % 7 !== 6 && k < 11) {
        const bKey = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.032, 0.1)), darkMetalMat);
        bKey.position.set(5.22 + k * 0.075, 0.855, 6.94);
        r4.add(bKey);
      }
    }

    // Acoustic foam diamond panels on creative wall
    for (let ax = 0; ax < 4; ax++) {
      const panel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.32, 0.04)), fabricDarkMat);
      panel.position.set(4.6 + ax * 0.42, 1.35 + (ax % 2) * 0.34, 7.27);
      panel.rotation.z = Math.PI / 4;
      r4.add(panel);
    }

    const moodTex = trackTex(createBoardTexture('CREATIVE MOODBOARD', '#EC4899', 'mood', anisotropy));
    const moodWall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.3, 1.25, 0.07)),
      trackMat(new THREE.MeshStandardMaterial({ map: moodTex, emissive: '#500724', emissiveIntensity: 0.18 }))
    );
    moodWall.position.set(6.4, 1.85, 7.25);
    r4.add(moodWall);

    const riskTex = trackTex(createBoardTexture('INDEPENDENT RISK AUDIT', '#EF4444', 'risk', anisotropy));
    const riskWall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.07, 1.25, 2.2)),
      trackMat(new THREE.MeshStandardMaterial({ map: riskTex, emissive: '#450A0A', emissiveIntensity: 0.22 }))
    );
    riskWall.position.set(10.64, 1.75, 2.5);
    r4.add(riskWall);

    // SENTINEL Security Safe + Telemetry LED strip
    const secCabinet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 1.75, 0.5)), darkMetalMat);
    secCabinet.position.set(10.05, 0.94, 6.95);
    secCabinet.castShadow = true;
    r4.add(secCabinet);
    sentinelAlertLedMat = trackMat(new THREE.MeshStandardMaterial({ color: '#EF4444', emissive: '#EF4444', emissiveIntensity: 1.0 }));
    const secLed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.035, 0.03)), sentinelAlertLedMat);
    secLed.position.set(10.05, 1.65, 6.69);
    r4.add(secLed);

    // Studio Camera + Ring Light on Tripod
    const camHead = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.15, 0.24)), graphiteMat);
    camHead.position.set(4.5, 1.25, 6.65);
    r4.add(camHead);
    const camLens = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.065, 0.15, 12)), brushedSteelMat);
    camLens.rotation.x = Math.PI / 2;
    camLens.position.set(4.5, 1.25, 6.5);
    r4.add(camLens);
    const tripodPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.036, 1.15, 8)), brushedSteelMat);
    tripodPole.position.set(4.5, 0.64, 6.65);
    r4.add(tripodPole);

    const ringPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.03, 1.45, 8)), brushedSteelMat);
    ringPole.position.set(7.9, 0.78, 6.65);
    r4.add(ringPole);
    const ringGlowMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FDF2F8', emissive: '#F472B6', emissiveIntensity: 0.75 }));
    lampMaterials.push(ringGlowMat);
    const ringLight = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.2, 0.024, 10, 24)), ringGlowMat);
    ringLight.position.set(7.9, 1.62, 6.65);
    ringLight.rotation.y = -0.35;
    r4.add(ringLight);

    group.add(r4);
  }

  // ROOM 05: RUANG RAPAT / EXECUTIVE MEETING ROOM (x: -3.2..+3.2, z: -7.4..-0.8)
  {
    const r5 = new THREE.Group();
    const confTableTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.85, 0.07, 1.32)), walnutMat);
    confTableTop.position.set(0, 0.78, -4.3);
    confTableTop.castShadow = true;
    confTableTop.receiveShadow = true;
    r5.add(confTableTop);

    [-0.95, 0.95].forEach((px) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.16, 0.72, 12)), darkMetalMat);
      leg.position.set(px, 0.4, -4.3);
      leg.castShadow = true;
      r5.add(leg);
    });

    // Conference speakerphone puck + document pad
    const puck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.18, 0.04, 16)), darkMetalMat);
    puck.position.set(0, 0.835, -4.3);
    r5.add(puck);
    const puckRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.11, 0.012, 8, 16)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#6366F1', emissive: '#6366F1', emissiveIntensity: 1.0 }))
    );
    puckRing.rotation.x = Math.PI / 2;
    puckRing.position.set(0, 0.858, -4.3);
    r5.add(puckRing);

    // Conference folders & water glasses at meeting seats
    [
      [-0.85, -3.86],
      [0.85, -3.86],
      [-0.85, -4.74],
      [0.85, -4.74],
    ].forEach(([fx, fz]) => {
      const folder = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.015, 0.3)), paperMat);
      folder.position.set(fx, 0.825, fz);
      r5.add(folder);
      const glass = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.026, 0.085, 10)), glassDomeMat);
      glass.position.set(fx + 0.18, 0.86, fz);
      r5.add(glass);
    });

    // Sleek Linear Overhead Pendant Light Bar (unobtrusive above table)
    const pendantBarMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FEF3C7', emissive: '#FDE68A', emissiveIntensity: 0.6 }));
    lampMaterials.push(pendantBarMat);
    const pendantHousing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.05, 0.14)), darkMetalMat);
    pendantHousing.position.set(0, 2.48, -4.3);
    r5.add(pendantHousing);
    const pendantGlow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.98, 0.02, 0.1)), pendantBarMat);
    pendantGlow.position.set(0, 2.45, -4.3);
    r5.add(pendantGlow);

    // 6 Conference Chairs positioned cleanly around table
    createErgoChair(r5, -0.85, -3.28, Math.PI, '#6366F1');
    createErgoChair(r5, 0.85, -3.28, Math.PI, '#6366F1');
    createErgoChair(r5, -0.85, -5.32, 0, '#6366F1');
    createErgoChair(r5, 0.85, -5.32, 0, '#6366F1');
    createErgoChair(r5, -1.85, -4.3, Math.PI / 2, '#6366F1');
    createErgoChair(r5, 1.85, -4.3, -Math.PI / 2, '#6366F1');

    // Large Presentation Screen on north wall
    const meetTex = trackTex(createMeetingScreenTexture(anisotropy));
    const meetScreen = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.4, 1.45, 0.08)),
      trackMat(new THREE.MeshStandardMaterial({ map: meetTex, emissive: '#1E1B4B', emissiveIntensity: 0.28 }))
    );
    meetScreen.position.set(0, 1.82, -7.24);
    r5.add(meetScreen);

    group.add(r5);
    createPlant(-2.6, -6.75, 0.85);
  }

  // ROOM 06: LOBBY, TEMPAT NGOPI & MISSION LOUNGE (x: -3.2..+3.2, z: +0.8..+7.4)
  const steamPuffs: THREE.Mesh[] = [];
  let clockHourHand!: THREE.Group;
  let clockMinuteHand!: THREE.Group;
  {
    const r6 = new THREE.Group();

    // A. Company Mission Board (Freestanding board near west lounge, facing +X)
    const missionTex = trackTex(createMissionBoardTexture(anisotropy));
    const missionFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 1.48, 2.25)), darkMetalMat);
    missionFrame.position.set(-2.45, 1.5, 2.35);
    missionFrame.castShadow = true;
    r6.add(missionFrame);

    const missionFace = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(2.12, 1.36)),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: missionTex,
          emissiveMap: missionTex,
          emissive: '#FFFFFF',
          emissiveIntensity: 0.25,
          roughness: 0.3,
        })
      )
    );
    missionFace.rotation.y = Math.PI / 2;
    missionFace.position.set(-2.395, 1.5, 2.35);
    r6.add(missionFace);

    [1.45, 3.25].forEach((pz) => {
      const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.05, 1.65, 8)), brushedSteelMat);
      post.position.set(-2.45, 0.86, pz);
      r6.add(post);
    });

    // B. Tempat Ngopi (Espresso Bar Counter, Coffee Machine, Steam Puffs, Pastry Dome, Bistro Table)
    const barCounter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.92, 2.25)), espressoMat);
    barCounter.position.set(2.58, 0.52, 2.75);
    barCounter.castShadow = true;
    barCounter.receiveShadow = true;
    r6.add(barCounter);

    const barTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.06, 2.32)), oakMat);
    barTop.position.set(2.56, 1.0, 2.75);
    barTop.castShadow = true;
    r6.add(barTop);

    // Espresso Coffee Machine on bar counter
    const machBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.42, 0.48)), brushedSteelMat);
    machBody.position.set(2.6, 1.24, 2.25);
    machBody.castShadow = true;
    r6.add(machBody);

    const machTray = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.04, 0.42)), darkMetalMat);
    machTray.position.set(2.38, 1.06, 2.25);
    r6.add(machTray);

    const brewGlow = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.04, 0.06, 0.28)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#F59E0B', emissive: '#F59E0B', emissiveIntensity: 1.2 }))
    );
    brewGlow.position.set(2.39, 1.32, 2.25);
    r6.add(brewGlow);

    // Animated Steam Puffs rising gently above Espresso Machine
    const steamMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#F8FAFC',
        transparent: true,
        opacity: 0.45,
        roughness: 0.9,
      })
    );
    const puffGeo = trackGeo(new THREE.SphereGeometry(0.036, 8, 8));
    for (let s = 0; s < 4; s++) {
      const puff = new THREE.Mesh(puffGeo, steamMat);
      puff.position.set(2.42 + (s % 2) * 0.04, 1.48 + s * 0.14, 2.22 + ((s + 1) % 2) * 0.05);
      puff.userData.baseX = puff.position.x;
      puff.userData.baseZ = puff.position.z;
      puff.userData.phaseOffset = s * 1.55;
      r6.add(puff);
      steamPuffs.push(puff);
    }

    // Glass Pastry Dome & Croissants on Coffee Bar
    const domePlate = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 16)), ceramicMat);
    domePlate.position.set(2.52, 1.04, 3.55);
    r6.add(domePlate);
    const domeGlass = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.16, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
      glassDomeMat
    );
    domeGlass.position.set(2.52, 1.05, 3.55);
    r6.add(domeGlass);
    [
      [-0.05, 0.03],
      [0.05, -0.02],
      [0.0, 0.05],
    ].forEach(([ox, oz]) => {
      const croissant = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.025, 0.04, 4, 8)), pastryMat);
      croissant.rotation.set(Math.PI / 2, 0.4, 0.2);
      croissant.position.set(2.52 + ox, 1.075, 3.55 + oz);
      r6.add(croissant);
    });

    // Cup stack & coffee mugs on bar
    [2.95, 3.15].forEach((cz, idx) => {
      const cup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.042, 0.1, 12)), ceramicMat);
      cup.position.set(2.44, 1.08 + (idx === 0 ? 0.08 : 0), cz);
      cup.castShadow = true;
      r6.add(cup);
    });

    // Coffee Menu Sign on East Wall
    const menuTex = trackTex(createCoffeeMenuTexture(anisotropy));
    const menuSign = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.07, 1.0, 1.9)),
      trackMat(new THREE.MeshStandardMaterial({ map: menuTex, emissive: '#451A03', emissiveIntensity: 0.22 }))
    );
    menuSign.position.set(3.05, 1.88, 2.75);
    r6.add(menuSign);

    // Functional Analog Wall Clock on East Wall beside Coffee Bar
    const clockGroup = new THREE.Group();
    clockGroup.position.set(3.05, 2.02, 4.45);
    clockGroup.rotation.y = -Math.PI / 2;
    const clockTex = trackTex(createWallClockTexture(anisotropy));
    const clockRim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 24)), brassMat);
    clockRim.rotation.x = Math.PI / 2;
    clockGroup.add(clockRim);
    const clockFace = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(0.25, 24)),
      trackMat(new THREE.MeshStandardMaterial({ map: clockTex, emissiveMap: clockTex, emissive: '#FFFFFF', emissiveIntensity: 0.2 }))
    );
    clockFace.position.z = 0.024;
    clockGroup.add(clockFace);

    clockHourHand = new THREE.Group();
    clockHourHand.position.z = 0.032;
    const hHandMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.018, 0.12, 0.008)), paperMat);
    hHandMesh.position.y = 0.05;
    clockHourHand.add(hHandMesh);
    clockGroup.add(clockHourHand);

    clockMinuteHand = new THREE.Group();
    clockMinuteHand.position.z = 0.036;
    const mHandMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.012, 0.175, 0.008)), brassMat);
    mHandMesh.position.y = 0.075;
    clockMinuteHand.add(mHandMesh);
    clockGroup.add(clockMinuteHand);
    r6.add(clockGroup);

    // Bistro Table + 2 Coffee Cups for standing coffee social
    const bistroTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 20)), oakMat);
    bistroTop.position.set(1.18, 0.96, 2.6);
    bistroTop.castShadow = true;
    r6.add(bistroTop);

    const bistroPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.05, 0.9, 10)), darkMetalMat);
    bistroPole.position.set(1.18, 0.5, 2.6);
    r6.add(bistroPole);

    const bistroBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.26, 0.04, 16)), darkMetalMat);
    bistroBase.position.set(1.18, 0.08, 2.6);
    r6.add(bistroBase);

    [
      [1.06, 2.48],
      [1.3, 2.72],
    ].forEach(([cx, cz]) => {
      const mug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.038, 0.09, 10)), ceramicMat);
      mug.position.set(cx, 1.03, cz);
      r6.add(mug);
      const liq = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.01, 10)), coffeeLiquidMat);
      liq.position.set(cx, 1.072, cz);
      r6.add(liq);
    });

    // Woven Area Rug beneath Sofa Lounge (safely offset above 0.065 floor to avoid Z-fighting)
    const rugTex = trackTex(createLoungeRugTexture(anisotropy));
    const loungeRug = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.8, 0.012, 2.2)),
      trackMat(new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.92, metalness: 0.0 }))
    );
    loungeRug.position.set(-1.35, 0.072, 5.45);
    loungeRug.receiveShadow = true;
    r6.add(loungeRug);

    // C. Lobby Sofa Lounge (for Ngobrol di Sofa)
    const sofaSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.95, 0.38, 0.82)), fabricSofaMat);
    sofaSeat.position.set(-1.55, 0.25, 5.95);
    sofaSeat.castShadow = true;
    sofaSeat.receiveShadow = true;
    r6.add(sofaSeat);

    const sofaBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.95, 0.52, 0.18)), fabricSofaMat);
    sofaBack.position.set(-1.55, 0.62, 6.27);
    sofaBack.castShadow = true;
    r6.add(sofaBack);

    [-2.46, -0.64].forEach((ax) => {
      const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.5, 0.82)), fabricSofaMat);
      arm.position.set(ax, 0.42, 5.95);
      r6.add(arm);
    });

    [-2.05, -1.05].forEach((cx) => {
      const cushion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.24, 0.12)), cushionMat);
      cushion.position.set(cx, 0.56, 6.08);
      cushion.rotation.x = 0.2;
      r6.add(cushion);
    });

    // Low Coffee Table in front of sofa
    const loungeTable = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 0.34, 0.52)), walnutMat);
    loungeTable.position.set(-1.55, 0.23, 4.78);
    loungeTable.castShadow = true;
    r6.add(loungeTable);

    // Magazine & ceramic mug on low lounge table
    const mag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.015, 0.18)), paperMat);
    mag.position.set(-1.75, 0.41, 4.78);
    mag.rotation.y = 0.22;
    r6.add(mag);

    // Lounge Armchair facing sofa
    const armChairGroup = new THREE.Group();
    armChairGroup.position.set(0.05, 0.065, 5.15);
    armChairGroup.rotation.y = -Math.PI * 0.62;
    const acSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.36, 0.66)), fabricSofaMat);
    acSeat.position.y = 0.2;
    acSeat.castShadow = true;
    armChairGroup.add(acSeat);
    const acBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.46, 0.14)), fabricSofaMat);
    acBack.position.set(0, 0.52, -0.26);
    armChairGroup.add(acBack);
    r6.add(armChairGroup);

    // D. Lobby Reception Desk + Visitor Kiosk Tablet (East South Corner)
    const recDesk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 0.92, 0.62)), darkMetalMat);
    recDesk.position.set(1.9, 0.52, 6.05);
    recDesk.castShadow = true;
    r6.add(recDesk);
    const recCounterTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.68, 0.06, 0.7)), oakMat);
    recCounterTop.position.set(1.9, 1.0, 6.05);
    r6.add(recCounterTop);
    const recStrip = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.5, 0.04, 0.04)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#F59E0B', emissive: '#F59E0B', emissiveIntensity: 0.75 }))
    );
    recStrip.position.set(1.9, 0.82, 5.73);
    r6.add(recStrip);

    // Self check-in kiosk tablet on reception desk
    const kioskStand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.12, 0.12)), brushedSteelMat);
    kioskStand.position.set(1.55, 1.09, 5.95);
    r6.add(kioskStand);
    const kioskScreen = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.28, 0.2, 0.02)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#0EA5E9', emissive: '#0284C7', emissiveIntensity: 0.65 }))
    );
    kioskScreen.position.set(1.55, 1.19, 5.95);
    kioskScreen.rotation.x = -0.45;
    r6.add(kioskScreen);

    // Warm Lounge Standing Lamp beside Lobby Sofa
    const floorLampBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.18, 0.04, 14)), darkMetalMat);
    floorLampBase.position.set(-2.72, 0.085, 5.45);
    r6.add(floorLampBase);
    const floorLampPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.028, 1.55, 10)), brushedSteelMat);
    floorLampPole.position.set(-2.72, 0.86, 5.45);
    floorLampPole.castShadow = true;
    r6.add(floorLampPole);
    const floorShadeMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#FEF3C7', emissive: '#F59E0B', emissiveIntensity: 0.45, roughness: 0.4 })
    );
    lampMaterials.push(floorShadeMat);
    const floorLampShade = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.22, 0.28, 16)), floorShadeMat);
    floorLampShade.position.set(-2.72, 1.66, 5.45);
    r6.add(floorLampShade);

    // Warm under-bar LED strip at Coffee Bar
    const barGlowMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#FDE68A', emissive: '#F59E0B', emissiveIntensity: 0.55 })
    );
    lampMaterials.push(barGlowMat);
    const barGlowStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.035, 2.1)), barGlowMat);
    barGlowStrip.position.set(2.14, 0.94, 2.75);
    r6.add(barGlowStrip);

    // Reception Brand Plaque on South Wall
    const lobbySignTex = trackTex(createWallSignTexture('TENANG ADA BAYU', 'WELCOME · AI COMMAND HUB', '#F59E0B', anisotropy));
    const lobbySign = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.6, 0.8, 0.07)),
      trackMat(new THREE.MeshStandardMaterial({ map: lobbySignTex, roughness: 0.3 }))
    );
    lobbySign.position.set(0, 1.85, 7.22);
    r6.add(lobbySign);

    group.add(r6);
    createPlant(-2.75, 6.75, 0.85);
    createPlant(2.75, 6.75, 0.85);
  }

  return {
    group,
    workstations,
    lampMaterials,
    ambientProps: {
      steamPuffs,
      clockHourHand,
      clockMinuteHand,
      serverLedMat,
      sentinelAlertLedMat,
      printerLedMat,
    },
    disposables: { geometries, materials, textures },
  };
}
