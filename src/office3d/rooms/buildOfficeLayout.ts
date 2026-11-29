import * as THREE from 'three';
import { OFFICE_ROOMS, ROOM_ORDER } from '../../data/rooms';
import { RoomId } from '../../types/domain';
import {
  createCorridorFloorTexture,
  createCreativeFloorTexture,
  createFinanceFloorTexture,
  createLobbyCoffeeFloorTexture,
  createMeetingFloorTexture,
  createTechGridFloorTexture,
  createWallSignTexture,
  createWalnutFloorTexture,
} from '../materials/textures';

export interface AdaptiveWallRef {
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  outwardNormal: THREE.Vector2; // (nx, nz) in world XZ plane pointing away from room center
}

export interface OfficeLayoutHandle {
  group: THREE.Group;
  adaptiveWalls: AdaptiveWallRef[];
  roomHitTargets: THREE.Mesh[];
  trimMaterials: THREE.MeshStandardMaterial[];
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[]; textures: THREE.Texture[] };
}

export function buildOfficeLayout(anisotropy: number): OfficeLayoutHandle {
  const group = new THREE.Group();
  group.name = 'OfficeLayout';

  const adaptiveWalls: AdaptiveWallRef[] = [];
  const roomHitTargets: THREE.Mesh[] = [];
  const trimMaterials: THREE.MeshStandardMaterial[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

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

  // Base architectural slab (22.6 x 15.8 world units — compact 3x2 office footprint)
  const baseGeo = trackGeo(new THREE.BoxGeometry(22.6, 0.35, 15.8));
  const baseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#0A0F1A',
      roughness: 0.8,
      metalness: 0.2,
    })
  );
  const baseSlab = new THREE.Mesh(baseGeo, baseMat);
  baseSlab.position.set(0, -0.175, 0);
  baseSlab.receiveShadow = true;
  group.add(baseSlab);

  // Central corridor & full floor plate (22.0 x 15.2)
  const corridorTex = trackTex(createCorridorFloorTexture(anisotropy));
  const corridorGeo = trackGeo(new THREE.BoxGeometry(22.0, 0.04, 15.2));
  const corridorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: corridorTex,
      roughness: 0.72,
      metalness: 0.15,
    })
  );
  const corridorFloor = new THREE.Mesh(corridorGeo, corridorMat);
  corridorFloor.position.set(0, 0.02, 0);
  corridorFloor.receiveShadow = true;
  group.add(corridorFloor);

  // Horizontal corridor glowing guidance trim along z = 0
  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#6366F1',
      emissive: '#6366F1',
      emissiveIntensity: 0.5,
      roughness: 0.3,
      metalness: 0.5,
    })
  );
  trimMaterials.push(trimMat);
  const hStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(21.4, 0.012, 0.07)), trimMat);
  hStrip.position.set(0, 0.046, 0);
  group.add(hStrip);

  // Flush inlaid central floor medallion at (0, 0) so walking agents pass smoothly over it
  const hubDisc = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.68, 0.68, 0.014, 28)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.3, metalness: 0.65 }))
  );
  hubDisc.position.set(0, 0.046, 0);
  group.add(hubDisc);

  const hubRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.7, 0.028, 10, 32)), trimMat);
  hubRing.rotation.x = Math.PI / 2;
  hubRing.position.set(0, 0.052, 0);
  group.add(hubRing);

  // Room floor textures for all 6 rooms
  const roomFloorTexMap: Record<RoomId, THREE.CanvasTexture> = {
    'room-01-executive': trackTex(createWalnutFloorTexture(anisotropy)),
    'room-02-technology': trackTex(createTechGridFloorTexture(anisotropy)),
    'room-03-finance-legal': trackTex(createFinanceFloorTexture(anisotropy)),
    'room-04-creative-qc': trackTex(createCreativeFloorTexture(anisotropy)),
    'room-05-meeting': trackTex(createMeetingFloorTexture(anisotropy)),
    'room-06-lobby-coffee': trackTex(createLobbyCoffeeFloorTexture(anisotropy)),
  };

  const wallHeight = 2.85;
  const wallThickness = 0.16;

  const aluminumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#475569',
      roughness: 0.35,
      metalness: 0.78,
    })
  );

  const createWall = (
    w: number,
    h: number,
    d: number,
    x: number,
    z: number,
    color: string,
    outwardNx: number,
    outwardNz: number,
    isGlass = false
  ) => {
    if (w <= 0.05 || d <= 0.05) return null;
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        color,
        roughness: isGlass ? 0.12 : 0.76,
        metalness: isGlass ? 0.15 : 0.12,
        transparent: true,
        opacity: isGlass ? 0.26 : 1.0,
      })
    );
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, h / 2 + 0.04, z);
    mesh.castShadow = !isGlass;
    mesh.receiveShadow = true;
    mesh.userData.baseOpacity = isGlass ? 0.26 : 1.0;
    mesh.userData.baseHeight = h;
    group.add(mesh);

    adaptiveWalls.push({
      mesh,
      material: mat,
      outwardNormal: new THREE.Vector2(outwardNx, outwardNz),
    });

    // Subtle aluminum base kickplate along glass partitions or dark baseboard along walls
    const baseKick = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 0.01, 0.09, d + 0.015)),
      aluminumMat
    );
    baseKick.position.set(x, 0.085, z);
    group.add(baseKick);

    if (isGlass) {
      // Vertical slim aluminum mullions at endpoints for crisp architectural framing
      const span = Math.max(w, d);
      if (span > 1.2) {
        const alongX = w >= d;
        const postCount = Math.max(2, Math.floor(span / 2.2) + 1);
        for (let i = 0; i < postCount; i++) {
          const t = postCount === 1 ? 0 : i / (postCount - 1) - 0.5;
          const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 1.35, 0.055)), aluminumMat);
          post.position.set(
            alongX ? x + t * (w - 0.12) : x,
            0.72,
            alongX ? z : z + t * (d - 0.12)
          );
          group.add(post);
        }
      }
    }

    return mesh;
  };

  // Helper to build a wall along X with a centered doorway gap and doorway frame
  const createSplitXWall = (
    minX: number,
    maxX: number,
    z: number,
    gapMinX: number,
    gapMaxX: number,
    color: string,
    outwardNz: number,
    isGlass: boolean
  ) => {
    const leftW = gapMinX - minX;
    if (leftW > 0.1) {
      createWall(leftW, wallHeight, wallThickness, minX + leftW / 2, z, color, 0, outwardNz, isGlass);
    }
    const rightW = maxX - gapMaxX;
    if (rightW > 0.1) {
      createWall(rightW, wallHeight, wallThickness, gapMaxX + rightW / 2, z, color, 0, outwardNz, isGlass);
    }
    // Doorway floor threshold trim
    const thresholdMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#334155',
        roughness: 0.4,
        metalness: 0.6,
      })
    );
    const thresh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(gapMaxX - gapMinX, 0.015, 0.18)),
      thresholdMat
    );
    thresh.position.set((gapMinX + gapMaxX) / 2, 0.055, z);
    group.add(thresh);

    // Door jamb pillars (left & right of doorway opening)
    [gapMinX, gapMaxX].forEach((jx) => {
      const jamb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 2.25, 0.19)), aluminumMat);
      jamb.position.set(jx, 1.16, z);
      group.add(jamb);
    });
    const lintel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(gapMaxX - gapMinX + 0.08, 0.08, 0.19)),
      aluminumMat
    );
    lintel.position.set((gapMinX + gapMaxX) / 2, 2.26, z);
    group.add(lintel);
  };

  // Build all 6 compact rooms
  for (const roomId of ROOM_ORDER) {
    const room = OFFICE_ROOMS[roomId];
    const [cx, , cz] = room.center;
    const { minX, maxX, minZ, maxZ } = room.bounds;
    const roomW = maxX - minX;
    const roomD = maxZ - minZ;

    // Room floor
    const floorMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: roomFloorTexMap[roomId],
        roughness: 0.65,
        metalness: 0.12,
      })
    );
    const floorMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(roomW, 0.04, roomD)), floorMat);
    floorMesh.position.set(cx, 0.045, cz);
    floorMesh.receiveShadow = true;
    group.add(floorMesh);

    // Room accent perimeter trim strip
    const roomTrimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: room.accentColor,
        emissive: room.accentColor,
        emissiveIntensity: 0.35,
        roughness: 0.3,
        metalness: 0.5,
      })
    );
    trimMaterials.push(roomTrimMat);
    const trimZ = cz < 0 ? minZ + 0.05 : maxZ - 0.05;
    const borderTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(roomW, 0.018, 0.06)), roomTrimMat);
    borderTrim.position.set(cx, 0.068, trimZ);
    group.add(borderTrim);

    // Invisible room click target on Raycast Layer 1
    const hitGeo = trackGeo(new THREE.BoxGeometry(roomW - 0.3, 0.2, roomD - 0.3));
    const hitMat = trackMat(new THREE.MeshBasicMaterial({ visible: false }));
    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.position.set(cx, 0.12, cz);
    hitMesh.layers.set(1);
    hitMesh.userData = { kind: 'room', roomId };
    group.add(hitMesh);
    roomHitTargets.push(hitMesh);

    const wallColor =
      roomId === 'room-01-executive'
        ? '#1B1F2E'
        : roomId === 'room-02-technology'
          ? '#162032'
          : roomId === 'room-03-finance-legal'
            ? '#1E2924'
            : roomId === 'room-04-creative-qc'
              ? '#1E2028'
              : roomId === 'room-05-meeting'
                ? '#1E293B'
                : '#292524';

    const isMeeting = roomId === 'room-05-meeting';
    const isLobby = roomId === 'room-06-lobby-coffee';

    // Doorway gaps facing central corridor (z = -0.8 for top row, z = +0.8 for bottom row)
    const gapHalf = isLobby ? 1.8 : 0.88;

    // North wall (z = minZ)
    if (cz > 0) {
      // Bottom row room: north wall faces central corridor -> split with doorway
      createSplitXWall(minX, maxX, minZ, cx - gapHalf, cx + gapHalf, wallColor, -1, true);
    } else {
      // Top row room: outer north wall
      createWall(roomW, wallHeight, wallThickness, cx, minZ, wallColor, 0, -1, false);
    }

    // South wall (z = maxZ)
    if (cz < 0) {
      // Top row room: south wall faces central corridor -> split with doorway
      createSplitXWall(minX, maxX, maxZ, cx - gapHalf, cx + gapHalf, wallColor, 1, true);
    } else {
      // Bottom row room: outer south wall (glass entrance on Lobby)
      createWall(roomW, wallHeight, wallThickness, cx, maxZ, wallColor, 0, 1, isLobby);
    }

    // West wall (x = minX)
    createWall(wallThickness, wallHeight, roomD, minX, cz, wallColor, -1, 0, isMeeting || isLobby || minX > -10);
    // East wall (x = maxX)
    createWall(wallThickness, wallHeight, roomD, maxX, cz, wallColor, 1, 0, isMeeting || isLobby || maxX < 10);

    // Compact Room Title Plaque on floor near corridor entrance
    const plaqueTex = trackTex(
      createWallSignTexture(room.code, room.name.toUpperCase(), room.accentColor, anisotropy)
    );
    const plaqueMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.6, 0.03, 0.72)),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: plaqueTex,
          roughness: 0.4,
          metalness: 0.3,
        })
      )
    );
    const signZ = cz < 0 ? maxZ - 0.52 : minZ + 0.52;
    const signX = isLobby ? cx - 1.5 : cx + 1.5;
    plaqueMesh.position.set(Math.abs(cx) < 1 ? cx : signX, 0.072, signZ);
    group.add(plaqueMesh);
  }

  return {
    group,
    adaptiveWalls,
    roomHitTargets,
    trimMaterials,
    disposables: { geometries, materials, textures },
  };
}
