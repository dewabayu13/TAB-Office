import { RoomDefinition, RoomId } from '../types/domain';

export const OFFICE_ROOMS: Record<RoomId, RoomDefinition> = {
  'room-01-executive': {
    id: 'room-01-executive',
    code: 'ROOM 01',
    name: 'Executive & Strategy Office',
    theme: 'Compact Executive & Strategy Suite',
    occupants: ['NADIA', 'NEXUS'],
    center: [-7.3, 0, -4.1],
    bounds: { minX: -10.8, maxX: -3.8, minZ: -7.4, maxZ: -0.8 },
    accentColor: '#8B5CF6',
    dominantColors: 'Walnut wood, dark charcoal, royal purple accent',
    description:
      'Ruang kerja ringkas eksekutif untuk COO (NADIA) dan CMBDO (NEXUS), dilengkapi smart planning board dan meja kerja eksekutif.',
  },
  'room-02-technology': {
    id: 'room-02-technology',
    code: 'ROOM 02',
    name: 'Technology & Intelligence Office',
    theme: 'Compact Engineering & Data Lab',
    occupants: ['ATLAS', 'SAGE'],
    center: [7.3, 0, -4.1],
    bounds: { minX: 3.8, maxX: 10.8, minZ: -7.4, maxZ: -0.8 },
    accentColor: '#3B82F6',
    dominantColors: 'Graphite, dark blue, cyan, metallic gray',
    description:
      'Laboratorium teknik ringkas untuk CTO (ATLAS) dan CDIO (SAGE), dilengkapi dual workstation, server rack, dan layar analitik.',
  },
  'room-03-finance-legal': {
    id: 'room-03-finance-legal',
    code: 'ROOM 03',
    name: 'Finance & Legal Office',
    theme: 'Compact Financial & Compliance Office',
    occupants: ['ORION', 'LEXA'],
    center: [-7.3, 0, 4.1],
    bounds: { minX: -10.8, maxX: -3.8, minZ: 0.8, maxZ: 7.4 },
    accentColor: '#10B981',
    dominantColors: 'Emerald green, warm oak wood, neutral slate',
    description:
      'Ruang akuntansi dan kepatuhan hukum ringkas untuk CFO (ORION) dan CLO (LEXA), lengkap dengan lemari arsip, rak buku hukum, dan printer.',
  },
  'room-04-creative-qc': {
    id: 'room-04-creative-qc',
    code: 'ROOM 04',
    name: 'Creative & Quality Control Office',
    theme: 'Compact Creative Studio & Risk Audit Station',
    occupants: ['ARIA', 'SENTINEL'],
    center: [7.3, 0, 4.1],
    bounds: { minX: 3.8, maxX: 10.8, minZ: 0.8, maxZ: 7.4 },
    accentColor: '#EC4899',
    dominantColors: 'Neutral studio gray, charcoal, rose pink & crimson accents',
    description:
      'Studio kreatif ringkas ARIA (ultrawide monitor, drawing tablet, MIDI keyboard) berdampingan dengan stasiun audit risiko independen SENTINEL.',
  },
  'room-05-meeting': {
    id: 'room-05-meeting',
    code: 'RUANG RAPAT',
    name: 'Executive Meeting Room',
    theme: 'Glass-Walled Strategic Conference Room',
    occupants: [],
    center: [0, 0, -4.1],
    bounds: { minX: -3.2, maxX: 3.2, minZ: -7.4, maxZ: -0.8 },
    accentColor: '#6366F1',
    dominantColors: 'Walnut conference table, architectural glass, indigo ambient',
    description:
      'Ruang rapat bersama berpartisi kaca untuk koordinasi lintas divisi, sinkronisasi proyek, dan presentasi eksekutif.',
  },
  'room-06-lobby-coffee': {
    id: 'room-06-lobby-coffee',
    code: 'LOBBY & NGOPI',
    name: 'Lobby, Coffee Bar & Mission Lounge',
    theme: 'Reception Lobby, Coffee Bar & Social Lounge',
    occupants: [],
    center: [0, 0, 4.1],
    bounds: { minX: -3.2, maxX: 3.2, minZ: 0.8, maxZ: 7.4 },
    accentColor: '#F59E0B',
    dominantColors: 'Warm espresso wood, reception stone, amber lounge lighting',
    description:
      'Area sosial terpadu berisi Lobby Resepsionis TENANG ADA BAYU, Sofa Lounge untuk mengobrol santai, Coffee Bar (Tempat Ngopi), dan Company Mission Board.',
  },
};

export const ROOM_ORDER: RoomId[] = [
  'room-01-executive',
  'room-05-meeting',
  'room-02-technology',
  'room-03-finance-legal',
  'room-06-lobby-coffee',
  'room-04-creative-qc',
];
