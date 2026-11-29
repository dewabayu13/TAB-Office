import * as THREE from 'three';

function createCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createWalnutFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#3B281E';
  ctx.fillRect(0, 0, 512, 512);

  const plankW = 64;
  const plankH = 128;
  for (let x = 0; x < 512; x += plankW) {
    for (let y = 0; y < 512; y += plankH) {
      const offset = (x / plankW) % 2 === 0 ? 0 : plankH / 2;
      const tone = ((x * 7 + y * 13) % 18) - 9;
      ctx.fillStyle = `rgb(${64 + tone}, ${44 + Math.floor(tone * 0.6)}, ${33 + Math.floor(tone * 0.4)})`;
      ctx.fillRect(x + 1, (y + offset) % 512, plankW - 2, plankH - 2);
      ctx.strokeStyle = 'rgba(20, 12, 8, 0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 1, (y + offset) % 512, plankW - 2, plankH - 2);
    }
  }
  return finalizeTexture(canvas, anisotropy, 3, 3);
}

export function createTechGridFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#151E2E';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = '#23324A';
  ctx.lineWidth = 2;
  const step = 64;
  for (let i = 0; i <= 512; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  ctx.fillStyle = '#1C283D';
  for (let x = 0; x < 512; x += 128) {
    for (let y = 0; y < 512; y += 128) {
      ctx.fillRect(x + 6, y + 6, 4, 4);
    }
  }
  return finalizeTexture(canvas, anisotropy, 3, 3);
}

export function createFinanceFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#2C302E';
  ctx.fillRect(0, 0, 512, 512);

  const tile = 128;
  for (let x = 0; x < 512; x += tile) {
    for (let y = 0; y < 512; y += tile) {
      const alt = ((x + y) / tile) % 2 === 0;
      ctx.fillStyle = alt ? '#323834' : '#2B312E';
      ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
    }
  }
  return finalizeTexture(canvas, anisotropy, 3, 3);
}

export function createCreativeFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#20242C';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  return finalizeTexture(canvas, anisotropy, 3, 3);
}

export function createCorridorFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#0D131F';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  return finalizeTexture(canvas, anisotropy, 6, 4);
}

export function createMeetingFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#141A2C';
  ctx.fillRect(0, 0, 512, 512);

  const tile = 64;
  for (let x = 0; x < 512; x += tile) {
    for (let y = 0; y < 512; y += tile) {
      const alt = ((x + y) / tile) % 2 === 0;
      ctx.fillStyle = alt ? '#171E33' : '#13192A';
      ctx.fillRect(x + 1, y + 1, tile - 2, tile - 2);
    }
  }
  ctx.strokeStyle = 'rgba(99, 102, 241, 0.16)';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, 464, 464);
  return finalizeTexture(canvas, anisotropy, 2, 2);
}

export function createLobbyCoffeeFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  // Left stone lounge, right warm cafe wood
  ctx.fillStyle = '#242934';
  ctx.fillRect(0, 0, 290, 512);
  const stone = 64;
  for (let x = 0; x < 288; x += stone) {
    for (let y = 0; y < 512; y += stone) {
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 2, y + 2, stone - 4, stone - 4);
    }
  }

  // Warm espresso hardwood zone on east half (coffee bar)
  ctx.fillStyle = '#472F21';
  ctx.fillRect(290, 0, 222, 512);
  for (let y = 0; y < 512; y += 32) {
    ctx.fillStyle = y % 64 === 0 ? '#513626' : '#432C1E';
    ctx.fillRect(292, y + 1, 218, 30);
  }

  // Brass divider inlay
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(288, 0, 4, 512);

  return finalizeTexture(canvas, anisotropy, 1, 1);
}

export function createMissionBoardTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(640, 420);
  ctx.fillStyle = '#0B1220';
  ctx.fillRect(0, 0, 640, 420);

  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 632, 412);

  // Header bar
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(10, 10, 620, 62);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(22, 22, 10, 38);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('MISSION BOARD — TENANG ADA BAYU', 44, 42);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText('VISI: PERUSAHAAN AI TERINTEGRASI, AKUNTABEL & BERKELANJUTAN', 44, 62);

  // Mission sticky cards
  const cards = [
    { label: '01 KOLABORASI', color: '#8B5CF6', text: 'Ekosistem Manusia + AI' },
    { label: '02 BERBASIS DATA', color: '#06B6D4', text: 'Fakta & Validasi Empiris' },
    { label: '03 INOVASI TECH', color: '#3B82F6', text: 'Arsitektur Aman & Andal' },
    { label: '04 KREATIVITAS', color: '#EC4899', text: 'Kualitas Desain Profesional' },
    { label: '05 AKUNTABILITAS', color: '#10B981', text: 'Sistem Terukur & Audit' },
    { label: '06 INTEGRITAS', color: '#EF4444', text: 'Human Approval & Privasi' },
  ];

  cards.forEach((card, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 22 + col * 202;
    const y = 92 + row * 124;
    ctx.fillStyle = '#162033';
    ctx.fillRect(x, y, 188, 108);
    ctx.fillStyle = card.color;
    ctx.fillRect(x, y, 188, 8);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 14px "JetBrains Mono", monospace';
    ctx.fillText(card.label, x + 12, y + 34);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(card.text, x + 12, y + 60);

    ctx.fillStyle = '#334155';
    ctx.fillRect(x + 12, y + 78, 130, 6);
    ctx.fillRect(x + 12, y + 90, 95, 6);
  });

  // Footer Core Values
  ctx.fillStyle = '#111827';
  ctx.fillRect(22, 348, 596, 52);
  ctx.fillStyle = '#F59E0B';
  ctx.font = 'bold 13px "JetBrains Mono", monospace';
  ctx.fillText('CORE VALUES:', 34, 379);
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Intelligence · Integrity · Accuracy · Efficiency · Innovation · Accountability', 142, 379);

  return finalizeTexture(canvas, anisotropy);
}

export function createMeetingScreenTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 256);
  ctx.fillStyle = '#0B1324';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#6366F1';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 248);

  ctx.fillStyle = '#1E293B';
  ctx.fillRect(12, 12, 488, 42);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('EXECUTIVE SYNC · PROJECT SIMDES-TAB', 24, 38);

  const pillars = ['#8B5CF6', '#3B82F6', '#10B981', '#EC4899'];
  pillars.forEach((col, idx) => {
    ctx.fillStyle = '#162033';
    ctx.fillRect(20 + idx * 120, 72, 108, 158);
    ctx.fillStyle = col;
    ctx.fillRect(20 + idx * 120, 72, 108, 10);
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(30 + idx * 120, 98, 80, 10);
    ctx.fillStyle = '#475569';
    ctx.fillRect(30 + idx * 120, 118, 64, 8);
    ctx.fillRect(30 + idx * 120, 134, 86, 8);
    ctx.fillStyle = col;
    ctx.fillRect(30 + idx * 120, 165, 45 + idx * 12, 45);
  });
  return finalizeTexture(canvas, anisotropy);
}

export function createCoffeeMenuTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(384, 192);
  ctx.fillStyle = '#1B1410';
  ctx.fillRect(0, 0, 384, 192);
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 376, 184);

  ctx.fillStyle = '#F59E0B';
  ctx.font = 'bold 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('TAB COFFEE BAR', 24, 42);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '500 16px "JetBrains Mono", monospace';
  ctx.fillText('ESPRESSO       · FREE', 24, 82);
  ctx.fillText('KOPI GULA AREN · FREE', 24, 112);
  ctx.fillText('MATCHA LATTE   · FREE', 24, 142);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Fueling Strategic Thinking & Collaboration', 24, 170);

  return finalizeTexture(canvas, anisotropy);
}

export function createWallSignTexture(
  title: string,
  subtitle: string,
  accentHex: string,
  anisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 160);
  ctx.fillStyle = '#0B1120';
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 152);

  ctx.fillStyle = accentHex;
  ctx.fillRect(20, 26, 8, 108);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(title, 44, 72);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.fillText(subtitle, 44, 114);

  return finalizeTexture(canvas, anisotropy);
}

export function createBoardTexture(
  heading: string,
  accentHex: string,
  kind: 'strategy' | 'analytics' | 'finance' | 'risk' | 'mood',
  anisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 288);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 512, 288);

  ctx.strokeStyle = '#243044';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 508, 284);

  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, 0, 512, 46);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 44, 512, 3);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(heading, 18, 30);

  if (kind === 'strategy') {
    const cols = ['#8B5CF6', '#3B82F6', '#10B981', '#F59E0B'];
    for (let c = 0; c < 4; c++) {
      ctx.fillStyle = '#162032';
      ctx.fillRect(20 + c * 120, 64, 108, 200);
      ctx.fillStyle = cols[c];
      ctx.fillRect(20 + c * 120, 64, 108, 6);
      for (let r = 0; r < 3; r++) {
        ctx.fillStyle = '#243044';
        ctx.fillRect(28 + c * 120, 82 + r * 54, 92, 42);
      }
    }
  } else if (kind === 'analytics') {
    ctx.strokeStyle = '#06B6D4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(28, 220);
    ctx.lineTo(110, 180);
    ctx.lineTo(190, 195);
    ctx.lineTo(280, 120);
    ctx.lineTo(370, 138);
    ctx.lineTo(478, 86);
    ctx.stroke();

    const bars = [90, 140, 110, 175, 155, 195];
    bars.forEach((h, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? '#3B82F6' : '#06B6D4';
      ctx.fillRect(36 + idx * 74, 260 - h * 0.6, 44, h * 0.6);
    });
  } else if (kind === 'finance') {
    const heights = [120, 150, 135, 180, 165];
    heights.forEach((h, i) => {
      ctx.fillStyle = i === 3 ? '#10B981' : '#334155';
      ctx.fillRect(34 + i * 90, 250 - h, 56, h);
    });
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(34, 74, 210, 12);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(34, 96, 160, 8);
  } else if (kind === 'risk') {
    const colors = ['#22C55E', '#22C55E', '#F59E0B', '#EF4444'];
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = '#162032';
      ctx.fillRect(24, 68 + i * 50, 464, 38);
      ctx.fillStyle = colors[i];
      ctx.fillRect(34, 78 + i * 50, 18, 18);
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(68, 82 + i * 50, 260 - i * 30, 10);
    }
  } else {
    // mood board
    const palette = ['#EC4899', '#F472B6', '#6366F1', '#F59E0B', '#14B8A6', '#F8FAFC'];
    palette.forEach((col, i) => {
      const colIdx = i % 3;
      const rowIdx = Math.floor(i / 3);
      ctx.fillStyle = col;
      ctx.fillRect(28 + colIdx * 156, 68 + rowIdx * 102, 140, 86);
    });
  }

  return finalizeTexture(canvas, anisotropy);
}

export function createMonitorScreenTexture(
  accentHex: string,
  mode: 'active' | 'standby' | 'error' | 'off',
  anisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 160);
  if (mode === 'off') {
    ctx.fillStyle = '#05070B';
    ctx.fillRect(0, 0, 256, 160);
    return finalizeTexture(canvas, anisotropy);
  }

  ctx.fillStyle = mode === 'error' ? '#1E0B10' : '#0B1220';
  ctx.fillRect(0, 0, 256, 160);

  if (mode === 'standby') {
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(96, 68, 64, 24);
    ctx.fillStyle = accentHex;
    ctx.fillRect(122, 76, 12, 8);
    return finalizeTexture(canvas, anisotropy);
  }

  if (mode === 'error') {
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, 240, 144);
    ctx.fillStyle = '#EF4444';
    ctx.font = 'bold 26px "JetBrains Mono", monospace';
    ctx.fillText('ERR!', 96, 86);
    return finalizeTexture(canvas, anisotropy);
  }

  // Active workspace lines
  ctx.fillStyle = '#172033';
  ctx.fillRect(0, 0, 256, 22);
  ctx.fillStyle = accentHex;
  ctx.fillRect(10, 6, 48, 10);

  ctx.fillStyle = '#162134';
  ctx.fillRect(10, 32, 64, 116);
  ctx.fillRect(84, 32, 160, 116);

  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 === 0 ? accentHex : '#475569';
    ctx.fillRect(96, 46 + i * 16, 60 + ((i * 37) % 80), 6);
  }

  return finalizeTexture(canvas, anisotropy);
}

export function createNameplateTexture(
  name: string,
  role: string,
  accentHex: string,
  anisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(384, 96);
  ctx.clearRect(0, 0, 384, 96);

  ctx.fillStyle = 'rgba(8, 12, 20, 0.9)';
  ctx.beginPath();
  ctx.roundRect(6, 6, 372, 84, 12);
  ctx.fill();

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(6, 6, 372, 84, 12);
  ctx.stroke();

  ctx.fillStyle = accentHex;
  ctx.fillRect(18, 22, 6, 52);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(name, 36, 44);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText(role, 36, 72);

  return finalizeTexture(canvas, anisotropy);
}

export function createLoungeRugTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 320);
  ctx.fillStyle = '#1E2536';
  ctx.fillRect(0, 0, 512, 320);

  // Subtle woven stripes & warm geometric border
  for (let y = 0; y < 320; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(0, y, 512, 4);
  }
  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, 476, 284);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 32, 448, 256);

  return finalizeTexture(canvas, anisotropy);
}

export function createWallClockTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 256, 256);

  ctx.beginPath();
  ctx.arc(128, 128, 118, 0, Math.PI * 2);
  ctx.fillStyle = '#111827';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#F59E0B';
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const r1 = i % 3 === 0 ? 86 : 94;
    const r2 = 108;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(ang) * r1, 128 + Math.sin(ang) * r1);
    ctx.lineTo(128 + Math.cos(ang) * r2, 128 + Math.sin(ang) * r2);
    ctx.lineWidth = i % 3 === 0 ? 5 : 2.5;
    ctx.strokeStyle = i % 3 === 0 ? '#F8FAFC' : '#64748B';
    ctx.stroke();
  }

  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 14px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('TAB HQ', 128, 174);

  return finalizeTexture(canvas, anisotropy);
}

