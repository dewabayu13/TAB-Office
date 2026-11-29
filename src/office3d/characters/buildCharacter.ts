import * as THREE from 'three';
import { AGENT_ORDER, AGENT_PROFILES } from '../../data/employees';
import { AgentId, CharacterAppearance, GlassesStyle, HairStyle } from '../../types/domain';
import { createNameplateTexture } from '../materials/textures';

const ALL_HAIR_STYLES: HairStyle[] = [
  'long-sleek',
  'short-tech',
  'formal-side',
  'bob-elegant',
  'intellectual-glasses',
  'modern-creative',
  'executive-sweep',
  'dark-crop',
  'high-bun',
  'wavy-part',
];

export interface CharacterRig {
  agentId: AgentId;
  root: THREE.Group;
  pelvisGroup: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftShoulder: THREE.Group;
  rightShoulder: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftHip: THREE.Group;
  rightHip: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  coffeeCupMesh: THREE.Group;
  selectionRingMat: THREE.MeshStandardMaterial;
  nameplateSprite: THREE.Sprite;
  hitProxy: THREE.Mesh;
  deskSeatPos: THREE.Vector3;
  deskFacingY: number;
  materials: {
    skin: THREE.MeshStandardMaterial;
    hair: THREE.MeshStandardMaterial;
    outfitPrimary: THREE.MeshStandardMaterial;
    outfitSecondary: THREE.MeshStandardMaterial;
    pants: THREE.MeshStandardMaterial;
  };
  hairGroups: Record<HairStyle, THREE.Group>;
  accessories: {
    classicGlasses: THREE.Group;
    visorGlasses: THREE.Group;
    headset: THREE.Group;
  };
  appliedSignature: string;
}

export interface CharactersBuildResult {
  group: THREE.Group;
  rigs: Record<AgentId, CharacterRig>;
  hitTargets: THREE.Mesh[];
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  };
}

export function applyCharacterCustomization(rig: CharacterRig, appearance: CharacterAppearance): void {
  const sig = `${appearance.skinTone}|${appearance.hairColor}|${appearance.hairStyle}|${appearance.outfitPrimary}|${appearance.outfitSecondary}|${appearance.pantsColor}|${appearance.glassesStyle}|${appearance.hasHeadset}`;
  if (rig.appliedSignature === sig) return;
  rig.appliedSignature = sig;

  rig.materials.skin.color.set(appearance.skinTone);
  rig.materials.hair.color.set(appearance.hairColor);
  rig.materials.outfitPrimary.color.set(appearance.outfitPrimary);
  rig.materials.outfitSecondary.color.set(appearance.outfitSecondary);
  rig.materials.outfitSecondary.emissive.set(appearance.outfitSecondary);
  rig.materials.pants.color.set(appearance.pantsColor);

  for (const style of ALL_HAIR_STYLES) {
    rig.hairGroups[style].visible = style === appearance.hairStyle;
  }

  const effGlasses: GlassesStyle =
    appearance.glassesStyle === 'none' && appearance.hairStyle === 'intellectual-glasses'
      ? 'classic'
      : appearance.glassesStyle;

  rig.accessories.classicGlasses.visible = effGlasses === 'classic';
  rig.accessories.visorGlasses.visible = effGlasses === 'visor';
  rig.accessories.headset.visible = appearance.hasHeadset;
}

export function buildAllCharacters(anisotropy: number): CharactersBuildResult {
  const group = new THREE.Group();
  group.name = 'AICharacters';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const hitTargets: THREE.Mesh[] = [];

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

  const rigs = {} as Record<AgentId, CharacterRig>;

  // Smooth sculpted shared geometries
  const pelvisGeo = trackGeo(new THREE.CapsuleGeometry(0.1, 0.14, 6, 12));
  pelvisGeo.rotateZ(Math.PI / 2);

  const thighGeo = trackGeo(new THREE.CapsuleGeometry(0.062, 0.24, 6, 12));
  const shinGeo = trackGeo(new THREE.CapsuleGeometry(0.053, 0.25, 6, 12));
  const shoeHeelGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.065, 0.15));
  const shoeToeGeo = trackGeo(new THREE.SphereGeometry(0.058, 10, 8));

  const torsoCoreGeo = trackGeo(new THREE.CapsuleGeometry(0.142, 0.23, 8, 16));
  const shirtCollarGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.098, 0.085, 14));
  const tieBandGeo = trackGeo(new THREE.BoxGeometry(0.042, 0.2, 0.02));
  const badgeCardGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.075, 0.012));

  const neckGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.064, 0.1, 14));
  const headGeo = trackGeo(new THREE.SphereGeometry(0.132, 24, 18));
  const earGeo = trackGeo(new THREE.SphereGeometry(0.024, 10, 8));
  const noseGeo = trackGeo(new THREE.CapsuleGeometry(0.012, 0.022, 4, 8));
  const scleraGeo = trackGeo(new THREE.SphereGeometry(0.02, 10, 8));
  const irisGeo = trackGeo(new THREE.SphereGeometry(0.013, 10, 8));
  const browGeo = trackGeo(new THREE.CapsuleGeometry(0.007, 0.026, 4, 6));
  browGeo.rotateZ(Math.PI / 2);

  const shoulderCapGeo = trackGeo(new THREE.SphereGeometry(0.052, 10, 8));
  const upperArmGeo = trackGeo(new THREE.CapsuleGeometry(0.044, 0.15, 6, 12));
  const forearmGeo = trackGeo(new THREE.CapsuleGeometry(0.038, 0.145, 6, 12));
  const cuffGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.024, 12));
  const handGeo = trackGeo(new THREE.SphereGeometry(0.04, 10, 8));

  const cupBodyGeo = trackGeo(new THREE.CylinderGeometry(0.046, 0.036, 0.095, 12));
  const cupLiquidGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.01, 12));

  // Shared hair & accessory sub-geometries
  const hairCrownGeo = trackGeo(new THREE.SphereGeometry(0.138, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62));
  const hairBackShortGeo = trackGeo(new THREE.CapsuleGeometry(0.11, 0.06, 6, 12));
  const hairLongBackGeo = trackGeo(new THREE.CapsuleGeometry(0.115, 0.22, 8, 14));
  const hairSideBobGeo = trackGeo(new THREE.CapsuleGeometry(0.038, 0.12, 6, 10));
  const hairQuiffGeo = trackGeo(new THREE.CapsuleGeometry(0.055, 0.09, 6, 10));
  hairQuiffGeo.rotateZ(Math.PI / 2);
  const hairBunGeo = trackGeo(new THREE.SphereGeometry(0.062, 14, 10));
  const hairBandGeo = trackGeo(new THREE.TorusGeometry(0.058, 0.012, 8, 16));
  const glassesRimGeo = trackGeo(new THREE.TorusGeometry(0.032, 0.0055, 8, 18));
  const glassesBridgeGeo = trackGeo(new THREE.BoxGeometry(0.028, 0.007, 0.007));
  const glassesTempleGeo = trackGeo(new THREE.BoxGeometry(0.006, 0.007, 0.12));
  const visorShieldGeo = trackGeo(new THREE.CylinderGeometry(0.136, 0.136, 0.052, 20, 1, true, -0.68, 1.36));
  const headsetBandGeo = trackGeo(new THREE.TorusGeometry(0.142, 0.01, 8, 22, Math.PI));
  const headsetCupGeo = trackGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.022, 12));
  headsetCupGeo.rotateZ(Math.PI / 2);
  const micBoomGeo = trackGeo(new THREE.CylinderGeometry(0.005, 0.004, 0.11, 6));

  // Neutral shared non-customizable materials
  const scleraMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.3 }));
  const irisMat = trackMat(new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.25 }));
  const shirtWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.65 }));
  const shoeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.42, metalness: 0.25 }));
  const mugMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.3, metalness: 0.05 }));
  const coffeeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#3E2212', roughness: 0.2 }));
  const glassesFrameMat = trackMat(new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.85, roughness: 0.2 }));
  const visorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#38BDF8',
      emissive: '#0284C7',
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.68,
      roughness: 0.1,
      metalness: 0.5,
      side: THREE.DoubleSide,
    })
  );
  const headsetMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.6, roughness: 0.35 }));

  for (const agentId of AGENT_ORDER) {
    const profile = AGENT_PROFILES[agentId];
    const { appearance, accentColor, deskPosition, deskRotationY } = profile;

    const root = new THREE.Group();
    root.name = `Character-${agentId}`;

    const seatOffset = new THREE.Vector3(0, 0, -0.54).applyAxisAngle(new THREE.Vector3(0, 1, 0), deskRotationY);
    const deskSeatPos = new THREE.Vector3(deskPosition[0] + seatOffset.x, 0.065, deskPosition[2] + seatOffset.z);
    root.position.copy(deskSeatPos);
    root.rotation.y = deskRotationY;

    const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: appearance.skinTone, roughness: 0.68, metalness: 0.02 }));
    const hairMat = trackMat(new THREE.MeshStandardMaterial({ color: appearance.hairColor, roughness: 0.58, metalness: 0.05 }));
    const outfitPrimaryMat = trackMat(new THREE.MeshStandardMaterial({ color: appearance.outfitPrimary, roughness: 0.68, metalness: 0.06 }));
    const outfitSecondaryMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: appearance.outfitSecondary,
        emissive: appearance.outfitSecondary,
        emissiveIntensity: 0.16,
        roughness: 0.4,
        metalness: 0.18,
      })
    );
    const pantsMat = trackMat(new THREE.MeshStandardMaterial({ color: appearance.pantsColor, roughness: 0.78, metalness: 0.04 }));

    // Selection ring on floor under character
    const selectionRingMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: accentColor,
        emissive: accentColor,
        emissiveIntensity: 0.8,
        transparent: true,
        opacity: 0.0,
        roughness: 0.3,
      })
    );
    const selRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.42, 0.52, 28)), selectionRingMat);
    selRing.rotation.x = -Math.PI / 2;
    selRing.position.y = 0.015;
    root.add(selRing);

    // Pelvis root moves vertically between seated (0.47) and standing (0.78)
    const pelvisGroup = new THREE.Group();
    pelvisGroup.position.set(0, 0.47, 0);
    root.add(pelvisGroup);

    const pelvis = new THREE.Mesh(pelvisGeo, pantsMat);
    pelvis.scale.set(1, 0.9, 0.82);
    pelvis.castShadow = true;
    pelvisGroup.add(pelvis);

    const buildLeg = (side: -1 | 1) => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.095, -0.02, 0);
      pelvisGroup.add(hip);

      const thigh = new THREE.Mesh(thighGeo, pantsMat);
      thigh.position.set(0, -0.18, 0);
      thigh.castShadow = true;
      hip.add(thigh);

      const knee = new THREE.Group();
      knee.position.set(0, -0.36, 0);
      hip.add(knee);

      const shin = new THREE.Mesh(shinGeo, pantsMat);
      shin.position.set(0, -0.18, 0);
      shin.castShadow = true;
      knee.add(shin);

      const shoeGroup = new THREE.Group();
      shoeGroup.position.set(0, -0.37, 0.02);
      const heel = new THREE.Mesh(shoeHeelGeo, shoeMat);
      heel.castShadow = true;
      shoeGroup.add(heel);
      const toe = new THREE.Mesh(shoeToeGeo, shoeMat);
      toe.scale.set(0.95, 0.58, 1.15);
      toe.position.set(0, -0.005, 0.075);
      toe.castShadow = true;
      shoeGroup.add(toe);
      knee.add(shoeGroup);

      // Default seated posture
      hip.rotation.x = -Math.PI / 2;
      knee.rotation.x = Math.PI / 2;

      return { hip, knee };
    };

    const leftLeg = buildLeg(-1);
    const rightLeg = buildLeg(1);

    // Articulated Torso Group attached to pelvisGroup
    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.06, 0);
    pelvisGroup.add(torsoGroup);

    const torso = new THREE.Mesh(torsoCoreGeo, outfitPrimaryMat);
    torso.scale.set(1.18, 1.0, 0.72);
    torso.position.set(0, 0.23, 0);
    torso.castShadow = true;
    torsoGroup.add(torso);

    // Crisp inner shirt collar + tie/accent lapel + corporate badge
    const collar = new THREE.Mesh(shirtCollarGeo, shirtWhiteMat);
    collar.position.set(0, 0.42, 0.005);
    torsoGroup.add(collar);

    const tie = new THREE.Mesh(tieBandGeo, outfitSecondaryMat);
    tie.position.set(0, 0.3, 0.105);
    torsoGroup.add(tie);

    const badge = new THREE.Mesh(badgeCardGeo, shirtWhiteMat);
    badge.position.set(0.088, 0.31, 0.105);
    torsoGroup.add(badge);
    const badgeAccent = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.055, 0.02, 0.015)),
      outfitSecondaryMat
    );
    badgeAccent.position.set(0.088, 0.34, 0.107);
    torsoGroup.add(badgeAccent);

    const neck = new THREE.Mesh(neckGeo, skinMat);
    neck.position.set(0, 0.49, 0);
    torsoGroup.add(neck);

    // Head Group
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.55, 0);
    torsoGroup.add(headGroup);

    const head = new THREE.Mesh(headGeo, skinMat);
    head.scale.set(0.94, 1.06, 0.96);
    head.position.set(0, 0.135, 0);
    head.castShadow = true;
    headGroup.add(head);

    // Ears
    [-0.122, 0.122].forEach((ex) => {
      const ear = new THREE.Mesh(earGeo, skinMat);
      ear.scale.set(0.65, 1.15, 0.8);
      ear.position.set(ex, 0.13, -0.005);
      headGroup.add(ear);
    });

    // Subtle nose
    const nose = new THREE.Mesh(noseGeo, skinMat);
    nose.position.set(0, 0.122, 0.125);
    nose.rotation.x = -0.18;
    headGroup.add(nose);

    // Expressive eyes + eyebrows
    [-0.048, 0.048].forEach((ex) => {
      const sclera = new THREE.Mesh(scleraGeo, scleraMat);
      sclera.scale.set(1.0, 0.82, 0.55);
      sclera.position.set(ex, 0.145, 0.114);
      headGroup.add(sclera);

      const iris = new THREE.Mesh(irisGeo, irisMat);
      iris.scale.set(0.95, 0.95, 0.65);
      iris.position.set(ex, 0.145, 0.122);
      headGroup.add(iris);

      const brow = new THREE.Mesh(browGeo, hairMat);
      brow.position.set(ex, 0.175, 0.118);
      brow.rotation.z = ex < 0 ? 0.06 : -0.06;
      headGroup.add(brow);
    });

    // Build all 10 toggleable Hair Styles cleanly so customization switches instantly
    const hairGroups = {} as Record<HairStyle, THREE.Group>;
    for (const style of ALL_HAIR_STYLES) {
      const hg = new THREE.Group();
      hg.visible = false;

      const crown = new THREE.Mesh(hairCrownGeo, hairMat);
      crown.scale.set(0.96, 1.04, 1.0);
      crown.position.set(0, 0.155, -0.008);
      crown.castShadow = true;
      hg.add(crown);

      if (style === 'long-sleek') {
        const back = new THREE.Mesh(hairLongBackGeo, hairMat);
        back.scale.set(1.08, 1.0, 0.65);
        back.position.set(0, 0.04, -0.088);
        back.castShadow = true;
        hg.add(back);
        [-0.105, 0.105].forEach((sx) => {
          const strand = new THREE.Mesh(hairSideBobGeo, hairMat);
          strand.position.set(sx, 0.09, -0.015);
          hg.add(strand);
        });
      } else if (style === 'short-tech' || style === 'executive-sweep') {
        const quiff = new THREE.Mesh(hairQuiffGeo, hairMat);
        quiff.position.set(0.01, 0.258, 0.055);
        quiff.rotation.y = style === 'executive-sweep' ? 0.22 : -0.15;
        quiff.castShadow = true;
        hg.add(quiff);
        const back = new THREE.Mesh(hairBackShortGeo, hairMat);
        back.scale.set(1.0, 1.0, 0.58);
        back.position.set(0, 0.145, -0.072);
        hg.add(back);
      } else if (style === 'formal-side' || style === 'intellectual-glasses') {
        const sideWave = new THREE.Mesh(hairQuiffGeo, hairMat);
        sideWave.scale.set(0.85, 0.78, 0.85);
        sideWave.position.set(-0.02, 0.25, 0.045);
        hg.add(sideWave);
        const back = new THREE.Mesh(hairBackShortGeo, hairMat);
        back.scale.set(0.98, 0.9, 0.55);
        back.position.set(0, 0.14, -0.07);
        hg.add(back);
      } else if (style === 'bob-elegant' || style === 'modern-creative') {
        [-0.108, 0.108].forEach((sx) => {
          const side = new THREE.Mesh(hairSideBobGeo, hairMat);
          side.position.set(sx, 0.11, -0.02);
          side.castShadow = true;
          hg.add(side);
        });
        const back = new THREE.Mesh(hairBackShortGeo, hairMat);
        back.scale.set(1.06, 1.15, 0.65);
        back.position.set(0, 0.11, -0.08);
        hg.add(back);
        if (style === 'modern-creative') {
          const streak = new THREE.Mesh(hairSideBobGeo, outfitSecondaryMat);
          streak.scale.set(0.7, 0.85, 0.7);
          streak.position.set(0.112, 0.135, 0.025);
          hg.add(streak);
        }
      } else if (style === 'high-bun') {
        const bun = new THREE.Mesh(hairBunGeo, hairMat);
        bun.position.set(0, 0.305, -0.045);
        bun.castShadow = true;
        hg.add(bun);
        const band = new THREE.Mesh(hairBandGeo, outfitSecondaryMat);
        band.rotation.x = Math.PI / 2;
        band.position.set(0, 0.275, -0.042);
        hg.add(band);
      } else if (style === 'wavy-part') {
        [-0.105, 0.105].forEach((sx) => {
          const wave = new THREE.Mesh(hairLongBackGeo, hairMat);
          wave.scale.set(0.38, 0.72, 0.42);
          wave.position.set(sx, 0.075, -0.015);
          hg.add(wave);
        });
        const back = new THREE.Mesh(hairLongBackGeo, hairMat);
        back.scale.set(1.04, 0.85, 0.62);
        back.position.set(0, 0.06, -0.085);
        hg.add(back);
      } else {
        // dark-crop
        const back = new THREE.Mesh(hairBackShortGeo, hairMat);
        back.scale.set(0.95, 0.78, 0.52);
        back.position.set(0, 0.145, -0.068);
        hg.add(back);
      }

      headGroup.add(hg);
      hairGroups[style] = hg;
    }

    // Customizable Accessories (Classic Glasses, Tech Visor, Headset)
    const classicGlasses = new THREE.Group();
    [-0.048, 0.048].forEach((gx) => {
      const rim = new THREE.Mesh(glassesRimGeo, glassesFrameMat);
      rim.position.set(gx, 0.145, 0.128);
      classicGlasses.add(rim);
      const temple = new THREE.Mesh(glassesTempleGeo, glassesFrameMat);
      temple.position.set(gx < 0 ? -0.115 : 0.115, 0.148, 0.065);
      classicGlasses.add(temple);
    });
    const bridge = new THREE.Mesh(glassesBridgeGeo, glassesFrameMat);
    bridge.position.set(0, 0.15, 0.13);
    classicGlasses.add(bridge);
    classicGlasses.visible = false;
    headGroup.add(classicGlasses);

    const visorGlasses = new THREE.Group();
    const visorMesh = new THREE.Mesh(visorShieldGeo, visorMat);
    visorMesh.position.set(0, 0.148, 0.004);
    visorGlasses.add(visorMesh);
    [-0.122, 0.122].forEach((vx) => {
      const temple = new THREE.Mesh(glassesTempleGeo, glassesFrameMat);
      temple.position.set(vx, 0.148, 0.04);
      visorGlasses.add(temple);
    });
    visorGlasses.visible = false;
    headGroup.add(visorGlasses);

    const headset = new THREE.Group();
    const hBand = new THREE.Mesh(headsetBandGeo, headsetMat);
    hBand.position.set(0, 0.15, -0.005);
    headset.add(hBand);
    [-0.138, 0.138].forEach((hx) => {
      const cup = new THREE.Mesh(headsetCupGeo, headsetMat);
      cup.position.set(hx, 0.135, -0.005);
      headset.add(cup);
    });
    const boom = new THREE.Mesh(micBoomGeo, glassesFrameMat);
    boom.position.set(0.115, 0.095, 0.05);
    boom.rotation.set(1.15, 0, 0.45);
    headset.add(boom);
    headset.visible = false;
    headGroup.add(headset);

    const buildArm = (side: -1 | 1) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.215, 0.415, 0.015);
      torsoGroup.add(shoulder);

      const cap = new THREE.Mesh(shoulderCapGeo, outfitPrimaryMat);
      cap.castShadow = true;
      shoulder.add(cap);

      const upper = new THREE.Mesh(upperArmGeo, outfitPrimaryMat);
      upper.position.set(0, -0.105, 0);
      upper.castShadow = true;
      shoulder.add(upper);

      const forearmGroup = new THREE.Group();
      forearmGroup.position.set(0, -0.21, 0);
      shoulder.add(forearmGroup);

      const forearm = new THREE.Mesh(forearmGeo, outfitPrimaryMat);
      forearm.position.set(0, -0.095, 0);
      forearm.castShadow = true;
      forearmGroup.add(forearm);

      const cuff = new THREE.Mesh(cuffGeo, shirtWhiteMat);
      cuff.position.set(0, -0.175, 0);
      forearmGroup.add(cuff);

      const hand = new THREE.Mesh(handGeo, skinMat);
      hand.scale.set(0.95, 1.0, 1.15);
      hand.position.set(0, -0.21, 0.015);
      forearmGroup.add(hand);

      shoulder.rotation.x = -0.52;
      forearmGroup.rotation.x = -0.92;

      return { shoulder, forearm: forearmGroup };
    };

    const leftArm = buildArm(-1);
    const rightArm = buildArm(1);

    // Coffee Mug prop held in right hand (shown when drinking coffee)
    const coffeeCupMesh = new THREE.Group();
    coffeeCupMesh.position.set(0, -0.22, 0.085);
    coffeeCupMesh.rotation.x = Math.PI / 2;
    const mugBody = new THREE.Mesh(cupBodyGeo, mugMat);
    mugBody.castShadow = true;
    coffeeCupMesh.add(mugBody);
    const mugCoffee = new THREE.Mesh(cupLiquidGeo, coffeeMat);
    mugCoffee.position.y = 0.044;
    coffeeCupMesh.add(mugCoffee);
    coffeeCupMesh.visible = false;
    rightArm.forearm.add(coffeeCupMesh);

    // Floating Nameplate Sprite
    const npTex = trackTex(createNameplateTexture(profile.name, profile.shortTitle, accentColor, anisotropy));
    const npMat = trackMat(new THREE.SpriteMaterial({ map: npTex, transparent: true, depthTest: false }));
    const nameplateSprite = new THREE.Sprite(npMat);
    nameplateSprite.position.set(0, 1.08, 0);
    nameplateSprite.scale.set(1.28, 0.32, 1);
    nameplateSprite.renderOrder = 20;
    pelvisGroup.add(nameplateSprite);

    // Raycast Proxy Hitbox on Layer 1 attached to pelvisGroup so it tracks standing/sitting & walking
    const hitProxy = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.85, 1.55, 0.85)),
      trackMat(new THREE.MeshBasicMaterial({ visible: false }))
    );
    hitProxy.position.set(0, 0.38, 0.05);
    hitProxy.layers.set(1);
    hitProxy.userData = { kind: 'employee', agentId };
    pelvisGroup.add(hitProxy);
    hitTargets.push(hitProxy);

    group.add(root);
    const rig: CharacterRig = {
      agentId,
      root,
      pelvisGroup,
      torsoGroup,
      headGroup,
      leftShoulder: leftArm.shoulder,
      rightShoulder: rightArm.shoulder,
      leftForearm: leftArm.forearm,
      rightForearm: rightArm.forearm,
      leftHip: leftLeg.hip,
      rightHip: rightLeg.hip,
      leftKnee: leftLeg.knee,
      rightKnee: rightLeg.knee,
      coffeeCupMesh,
      selectionRingMat,
      nameplateSprite,
      hitProxy,
      deskSeatPos,
      deskFacingY: deskRotationY,
      materials: {
        skin: skinMat,
        hair: hairMat,
        outfitPrimary: outfitPrimaryMat,
        outfitSecondary: outfitSecondaryMat,
        pants: pantsMat,
      },
      hairGroups,
      accessories: {
        classicGlasses,
        visorGlasses,
        headset,
      },
      appliedSignature: '',
    };

    applyCharacterCustomization(rig, appearance);
    rigs[agentId] = rig;
  }

  return {
    group,
    rigs,
    hitTargets,
    disposables: { geometries, materials, textures },
  };
}
