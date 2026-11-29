import * as THREE from 'three';

export type DayPhaseId = 'NIGHT' | 'DAWN' | 'MORNING' | 'NOON' | 'AFTERNOON' | 'SUNSET';

export interface DayPhaseInfo {
  phaseId: DayPhaseId;
  labelId: string;
  formattedTime: string;
  isNight: boolean;
}

interface LightingKeyframe {
  hour: number;
  skyColor: THREE.Color;
  keyColor: THREE.Color;
  keyIntensity: number;
  hemiSkyColor: THREE.Color;
  hemiGroundColor: THREE.Color;
  hemiIntensity: number;
  rimColor: THREE.Color;
  rimIntensity: number;
  interiorIntensity: number;
  lampEmissive: number;
  trimEmissive: number;
  exposure: number;
}

const KEYFRAMES: LightingKeyframe[] = [
  {
    hour: 0.0,
    skyColor: new THREE.Color('#060A14'),
    keyColor: new THREE.Color('#93C5FD'),
    keyIntensity: 0.45,
    hemiSkyColor: new THREE.Color('#1E293B'),
    hemiGroundColor: new THREE.Color('#090D16'),
    hemiIntensity: 0.44,
    rimColor: new THREE.Color('#6366F1'),
    rimIntensity: 0.58,
    interiorIntensity: 2.35,
    lampEmissive: 1.25,
    trimEmissive: 0.65,
    exposure: 1.04,
  },
  {
    hour: 5.0,
    skyColor: new THREE.Color('#0F172A'),
    keyColor: new THREE.Color('#818CF8'),
    keyIntensity: 0.52,
    hemiSkyColor: new THREE.Color('#312E81'),
    hemiGroundColor: new THREE.Color('#0E1320'),
    hemiIntensity: 0.5,
    rimColor: new THREE.Color('#818CF8'),
    rimIntensity: 0.52,
    interiorIntensity: 1.95,
    lampEmissive: 1.05,
    trimEmissive: 0.58,
    exposure: 1.05,
  },
  {
    hour: 6.5,
    skyColor: new THREE.Color('#3F3552'),
    keyColor: new THREE.Color('#FDBA74'),
    keyIntensity: 1.38,
    hemiSkyColor: new THREE.Color('#FDE68A'),
    hemiGroundColor: new THREE.Color('#1E293B'),
    hemiIntensity: 0.82,
    rimColor: new THREE.Color('#93C5FD'),
    rimIntensity: 0.45,
    interiorIntensity: 0.95,
    lampEmissive: 0.55,
    trimEmissive: 0.42,
    exposure: 1.08,
  },
  {
    hour: 9.0,
    skyColor: new THREE.Color('#2E466B'),
    keyColor: new THREE.Color('#FFF7ED'),
    keyIntensity: 1.92,
    hemiSkyColor: new THREE.Color('#DBEAFE'),
    hemiGroundColor: new THREE.Color('#273449'),
    hemiIntensity: 1.04,
    rimColor: new THREE.Color('#93C5FD'),
    rimIntensity: 0.4,
    interiorIntensity: 0.28,
    lampEmissive: 0.2,
    trimEmissive: 0.28,
    exposure: 1.1,
  },
  {
    hour: 12.5,
    skyColor: new THREE.Color('#3C587E'),
    keyColor: new THREE.Color('#FFFDF7'),
    keyIntensity: 2.2,
    hemiSkyColor: new THREE.Color('#E0F2FE'),
    hemiGroundColor: new THREE.Color('#334155'),
    hemiIntensity: 1.18,
    rimColor: new THREE.Color('#BAE6FD'),
    rimIntensity: 0.36,
    interiorIntensity: 0.14,
    lampEmissive: 0.12,
    trimEmissive: 0.22,
    exposure: 1.12,
  },
  {
    hour: 16.0,
    skyColor: new THREE.Color('#34496A'),
    keyColor: new THREE.Color('#FEF3C7'),
    keyIntensity: 1.82,
    hemiSkyColor: new THREE.Color('#DBEAFE'),
    hemiGroundColor: new THREE.Color('#29364A'),
    hemiIntensity: 0.98,
    rimColor: new THREE.Color('#93C5FD'),
    rimIntensity: 0.42,
    interiorIntensity: 0.45,
    lampEmissive: 0.32,
    trimEmissive: 0.32,
    exposure: 1.1,
  },
  {
    hour: 17.75,
    skyColor: new THREE.Color('#47354D'),
    keyColor: new THREE.Color('#FB923C'),
    keyIntensity: 1.28,
    hemiSkyColor: new THREE.Color('#FDBA74'),
    hemiGroundColor: new THREE.Color('#1E1B4B'),
    hemiIntensity: 0.78,
    rimColor: new THREE.Color('#818CF8'),
    rimIntensity: 0.5,
    interiorIntensity: 1.45,
    lampEmissive: 0.85,
    trimEmissive: 0.5,
    exposure: 1.07,
  },
  {
    hour: 19.25,
    skyColor: new THREE.Color('#141B30'),
    keyColor: new THREE.Color('#93C5FD'),
    keyIntensity: 0.55,
    hemiSkyColor: new THREE.Color('#334155'),
    hemiGroundColor: new THREE.Color('#0C1220'),
    hemiIntensity: 0.5,
    rimColor: new THREE.Color('#6366F1'),
    rimIntensity: 0.56,
    interiorIntensity: 2.15,
    lampEmissive: 1.15,
    trimEmissive: 0.62,
    exposure: 1.05,
  },
  {
    hour: 24.0,
    skyColor: new THREE.Color('#060A14'),
    keyColor: new THREE.Color('#93C5FD'),
    keyIntensity: 0.45,
    hemiSkyColor: new THREE.Color('#1E293B'),
    hemiGroundColor: new THREE.Color('#090D16'),
    hemiIntensity: 0.44,
    rimColor: new THREE.Color('#6366F1'),
    rimIntensity: 0.58,
    interiorIntensity: 2.35,
    lampEmissive: 1.25,
    trimEmissive: 0.65,
    exposure: 1.04,
  },
];

// Pre-allocated scratch colors to ensure zero GC inside the frame loop
const _sky = new THREE.Color();
const _key = new THREE.Color();
const _hemiSky = new THREE.Color();
const _hemiGround = new THREE.Color();
const _rim = new THREE.Color();

export function normalizeHour(hour: number): number {
  const mod = hour % 24;
  return mod < 0 ? mod + 24 : mod;
}

export function getSystemDecimalHour(date: Date = new Date()): number {
  return date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
}

export function formatDecimalHour(hour: number): string {
  const hNorm = normalizeHour(hour);
  const totalMinutes = Math.round(hNorm * 60) % (24 * 60);
  const hh = Math.floor(totalMinutes / 60);
  const mm = totalMinutes % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function getTimeOfDayPhase(hour: number): DayPhaseInfo {
  const h = normalizeHour(hour);
  const formattedTime = formatDecimalHour(h);

  if (h >= 5.0 && h < 7.5) {
    return { phaseId: 'DAWN', labelId: 'Fajar', formattedTime, isNight: false };
  }
  if (h >= 7.5 && h < 11.0) {
    return { phaseId: 'MORNING', labelId: 'Pagi', formattedTime, isNight: false };
  }
  if (h >= 11.0 && h < 15.0) {
    return { phaseId: 'NOON', labelId: 'Siang', formattedTime, isNight: false };
  }
  if (h >= 15.0 && h < 17.25) {
    return { phaseId: 'AFTERNOON', labelId: 'Sore', formattedTime, isNight: false };
  }
  if (h >= 17.25 && h < 19.0) {
    return { phaseId: 'SUNSET', labelId: 'Senja', formattedTime, isNight: false };
  }
  return { phaseId: 'NIGHT', labelId: 'Malam', formattedTime, isNight: true };
}

export function dampCircularHour(current: number, target: number, lambda: number, delta: number): number {
  const c = normalizeHour(current);
  const t = normalizeHour(target);
  let diff = t - c;
  if (diff > 12) diff -= 24;
  if (diff < -12) diff += 24;
  return normalizeHour(c + diff * (1 - Math.exp(-lambda * delta)));
}

export interface OfficeLightingRig {
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  keyLight: THREE.DirectionalLight;
  fillLight: THREE.HemisphereLight;
  rimLight: THREE.DirectionalLight;
  interiorLights: THREE.PointLight[];
  lampMaterials: THREE.MeshStandardMaterial[];
  trimMaterials: THREE.MeshStandardMaterial[];
  exposureOffset?: number;
}

export function applyDayNightLighting(rig: OfficeLightingRig, decimalHour: number): void {
  const h = normalizeHour(decimalHour);

  // Locate surrounding keyframes
  let prev = KEYFRAMES[0];
  let next = KEYFRAMES[KEYFRAMES.length - 1];
  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    if (h >= KEYFRAMES[i].hour && h <= KEYFRAMES[i + 1].hour) {
      prev = KEYFRAMES[i];
      next = KEYFRAMES[i + 1];
      break;
    }
  }

  const span = Math.max(0.0001, next.hour - prev.hour);
  const rawT = THREE.MathUtils.clamp((h - prev.hour) / span, 0, 1);
  // Smoothstep for gentle organic dusk/dawn curves
  const t = rawT * rawT * (3 - 2 * rawT);

  _sky.copy(prev.skyColor).lerp(next.skyColor, t);
  _key.copy(prev.keyColor).lerp(next.keyColor, t);
  _hemiSky.copy(prev.hemiSkyColor).lerp(next.hemiSkyColor, t);
  _hemiGround.copy(prev.hemiGroundColor).lerp(next.hemiGroundColor, t);
  _rim.copy(prev.rimColor).lerp(next.rimColor, t);

  const keyIntensity = THREE.MathUtils.lerp(prev.keyIntensity, next.keyIntensity, t);
  const hemiIntensity = THREE.MathUtils.lerp(prev.hemiIntensity, next.hemiIntensity, t);
  const rimIntensity = THREE.MathUtils.lerp(prev.rimIntensity, next.rimIntensity, t);
  const interiorIntensity = THREE.MathUtils.lerp(prev.interiorIntensity, next.interiorIntensity, t);
  const lampEmissive = THREE.MathUtils.lerp(prev.lampEmissive, next.lampEmissive, t);
  const trimEmissive = THREE.MathUtils.lerp(prev.trimEmissive, next.trimEmissive, t);
  const exposure = THREE.MathUtils.lerp(prev.exposure, next.exposure, t) + (rig.exposureOffset ?? 0);

  // Apply scene background & horizon-matched fog
  if (rig.scene.background instanceof THREE.Color) {
    rig.scene.background.copy(_sky);
  }
  if (rig.scene.fog) {
    rig.scene.fog.color.copy(_sky);
  }

  // Solar / Lunar celestial trajectory for directional keyLight & opposite rimLight
  const isDaySunArc = h >= 5.75 && h <= 18.5;
  let kx: number;
  let ky: number;
  let kz: number;

  if (isDaySunArc) {
    const dayProgress = (h - 5.75) / (18.5 - 5.75); // 0 = sunrise (east), 0.5 = noon, 1 = sunset (west)
    const sunAngle = dayProgress * Math.PI;
    kx = Math.cos(sunAngle) * 24; // +24 east -> -24 west
    ky = 8 + Math.sin(sunAngle) * 22; // 8 at horizon -> 30 at zenith
    kz = 12 + Math.sin(sunAngle) * 4; // southern sky bias for crisp front shadows
  } else {
    // Lunar arc across night hours (18.5 -> 24 -> 5.75)
    const nightHour = h >= 18.5 ? h - 18.5 : h + (24 - 18.5);
    const nightProgress = nightHour / (24 - 18.5 + 5.75);
    const moonAngle = nightProgress * Math.PI;
    kx = Math.cos(moonAngle) * 18;
    ky = 15 + Math.sin(moonAngle) * 9;
    kz = -10 + Math.sin(moonAngle) * 20;
  }

  rig.keyLight.position.set(kx, ky, kz);
  rig.keyLight.color.copy(_key);
  rig.keyLight.intensity = keyIntensity;

  rig.fillLight.color.copy(_hemiSky);
  rig.fillLight.groundColor.copy(_hemiGround);
  rig.fillLight.intensity = hemiIntensity;

  rig.rimLight.position.set(-kx * 0.75, Math.max(10, ky * 0.6), -kz * 0.75);
  rig.rimLight.color.copy(_rim);
  rig.rimLight.intensity = rimIntensity;

  rig.renderer.toneMappingExposure = exposure;

  for (let i = 0; i < rig.interiorLights.length; i++) {
    rig.interiorLights[i].intensity = interiorIntensity;
  }
  for (let i = 0; i < rig.lampMaterials.length; i++) {
    rig.lampMaterials[i].emissiveIntensity = lampEmissive;
  }
  for (let i = 0; i < rig.trimMaterials.length; i++) {
    rig.trimMaterials[i].emissiveIntensity = trimEmissive;
  }
}
