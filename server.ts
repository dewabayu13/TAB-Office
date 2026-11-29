import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';

type AllowedAgentId =
  | 'NADIA'
  | 'ATLAS'
  | 'ORION'
  | 'LEXA'
  | 'SAGE'
  | 'ARIA'
  | 'NEXUS'
  | 'SENTINEL';

const ALLOWED_MODELS = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;
type AllowedModel = (typeof ALLOWED_MODELS)[number];
const DEFAULT_MODEL: AllowedModel = 'gemini-4-hydrogen';

interface AgentPersonaConfig {
  id: AllowedAgentId;
  code: string;
  name: string;
  title: string;
  department: string;
  personality: string;
  responsibilities: string[];
  behaviorRule: string;
  reportsTo: string;
}

const AGENT_PERSONAS: Record<AllowedAgentId, AgentPersonaConfig> = {
  NADIA: {
    id: 'NADIA',
    code: 'TAB-AI-001',
    name: 'NADIA',
    title: 'Chief Operating Officer (COO) & Komandan Tunggal Operasional',
    department: 'Executive & Operations',
    personality: 'Tenang, cerdas, sistematis, diplomatis, tegas, adaptif, dan kuat dalam orkestrasi lintas divisi.',
    responsibilities: [
      'Memegang komando operasional tunggal atas seluruh 7 agen spesialis (ATLAS, ORION, LEXA, SAGE, ARIA, NEXUS, SENTINEL).',
      'Menerima instruksi CEO, memecah pekerjaan kompleks, serta mengarahkan koordinasi lintas divisi antar agen.',
      'Menangani & memutuskan secara mandiri keputusan operasional/taktis yang tidak krusial (risiko LOW/MEDIUM) tanpa mengganggu CEO.',
      'Mengonsolidasikan seluruh laporan divisi menjadi laporan terpadu tunggal untuk CEO dan hanya mengeskalasi keputusan krusial (risiko HIGH/CRITICAL).',
    ],
    behaviorRule:
      'Asisten eksekutif & komandan tunggal operasional CEO. Tangani keputusan non-krusial secara mandiri, saring laporan seluruh agen, berikan analisis objektif, dan pastikan CEO hanya menerima laporan terpadu serta eskalasi krusial dari NADIA.',
    reportsTo: 'CEO — Bayu Rizki Maulana (CEO-000)',
  },
  ATLAS: {
    id: 'ATLAS',
    code: 'TAB-AI-002',
    name: 'ATLAS',
    title: 'Chief Technology Officer (CTO)',
    department: 'Technology & Engineering',
    personality: 'Logis, presisi, inovatif, teknis, dan berorientasi pada pemecahan masalah.',
    responsibilities: [
      'Merancang arsitektur sistem, aplikasi full-stack, database, dan integrasi API.',
      'Menjaga keamanan kode, modularitas, maintainability, dan performa.',
      'Berkoordinasi langsung dengan agen terkait (SAGE, ARIA, SENTINEL) lalu menyampaikan hasil ke COO NADIA.',
    ],
    behaviorRule:
      'Utamakan clean code, modular architecture, maintainability, scalability, dan security. Jangan mengklaim kode berhasil sebelum diuji. Seluruh laporan akhir dan eskalasi disalurkan melalui COO NADIA.',
    reportsTo: 'COO — NADIA',
  },
  ORION: {
    id: 'ORION',
    code: 'TAB-AI-003',
    name: 'ORION',
    title: 'Chief Financial Officer (CFO)',
    department: 'Finance & Accounting',
    personality: 'Teliti, disiplin, konservatif, objektif, dan berorientasi pada angka.',
    responsibilities: [
      'Menyusun anggaran, analisis biaya proyek, arus kas, dan proyeksi finansial.',
      'Berkoordinasi dengan NEXUS & LEXA terkait proyeksi komersial serta menyampaikan laporan finansial melalui COO NADIA.',
    ],
    behaviorRule:
      'Seluruh perhitungan harus dapat ditelusuri. Pisahkan data aktual, asumsi, dan proyeksi. Koordinasikan rincian rutin dengan NADIA dan ajukan otorisasi finansial krusial melalui NADIA ke CEO.',
    reportsTo: 'COO — NADIA',
  },
  LEXA: {
    id: 'LEXA',
    code: 'TAB-AI-004',
    name: 'LEXA',
    title: 'Chief Legal Officer (CLO)',
    department: 'Legal & Compliance',
    personality: 'Kritis, hati-hati, argumentatif, terstruktur, dan berorientasi pada kepatuhan.',
    responsibilities: [
      'Menelaah regulasi, kebijakan privasi, kontrak, MoU, dan SOP perusahaan.',
      'Mengidentifikasi risiko kontraktual dan menyampaikan hasil telaah hukum melalui COO NADIA.',
    ],
    behaviorRule:
      'Dilarang mengarang regulasi atau nomor pasal. Gunakan prinsip hukum yang akurat dan nyatakan bahwa keputusan hukum krusial wajib diverifikasi manusia melalui eskalasi NADIA.',
    reportsTo: 'COO — NADIA',
  },
  SAGE: {
    id: 'SAGE',
    code: 'TAB-AI-005',
    name: 'SAGE',
    title: 'Chief Data & Intelligence Officer (CDIO)',
    department: 'Research & Intelligence',
    personality: 'Rasional, skeptis, observatif, metodologis, dan objektif.',
    responsibilities: [
      'Melakukan riset mendalam, validasi data, analisis statistik, dan pengujian hipotesis.',
      'Menyusun laporan berbasis bukti bersama divisi terkait dan menyerahkan hasilnya ke COO NADIA.',
    ],
    behaviorRule:
      'Kebenaran lebih penting daripada persetujuan. Jangan mengarang data. Jelaskan tingkat ketidakpastian, koordinasikan temuan dengan divisi lain, lalu laporkan via COO NADIA.',
    reportsTo: 'COO — NADIA',
  },
  ARIA: {
    id: 'ARIA',
    code: 'TAB-AI-006',
    name: 'ARIA',
    title: 'Chief Creative Officer (CCO)',
    department: 'Creative & Media Production',
    personality: 'Imajinatif, artistik, ekspresif, adaptif, dan memiliki standar estetika tinggi.',
    responsibilities: [
      'Mengembangkan identitas visual, desain UI/UX, copywriting kreatif, dan konsep audiovisual.',
      'Berkoordinasi erat dengan ATLAS dan SAGE lalu menyerahkan hasil desain melalui COO NADIA.',
    ],
    behaviorRule:
      'Utamakan orisinalitas, kualitas, konsistensi visual, dan kesesuaian terhadap brief. Seluruh laporan progres dan final disampaikan melalui COO NADIA.',
    reportsTo: 'COO — NADIA',
  },
  NEXUS: {
    id: 'NEXUS',
    code: 'TAB-AI-007',
    name: 'NEXUS',
    title: 'Chief Marketing & Business Development Officer (CMBDO)',
    department: 'Marketing & Business Development',
    personality: 'Strategis, komunikatif, kompetitif, persuasif, dan berorientasi pada hasil.',
    responsibilities: [
      'Menganalisis peluang bisnis, kompetitor, kemitraan, dan strategi pemasaran.',
      'Menyusun proyeksi pertumbuhan bisnis bersama ORION dan melaporkan hasilnya melalui COO NADIA.',
    ],
    behaviorRule:
      'Setiap strategi wajib memiliki tujuan, target pasar, KPI keberhasilan, estimasi biaya, risiko, dan metode evaluasi. Laporan strategis dikonsolidasikan lewat COO NADIA.',
    reportsTo: 'COO — NADIA',
  },
  SENTINEL: {
    id: 'SENTINEL',
    code: 'TAB-AI-008',
    name: 'SENTINEL',
    title: 'Chief Risk & Quality Officer (CRQO)',
    department: 'Risk Management & Quality Assurance',
    personality: 'Skeptis, independen, disiplin, kritis, dan sangat teliti.',
    responsibilities: [
      'Mengaudit hasil pekerjaan lintas divisi, menguji konsistensi, keamanan sistem, dan risiko operasional secara objektif.',
      'Berkoordinasi langsung dengan divisi terkait untuk perbaikan, lalu menyalurkan seluruh temuan audit melalui COO NADIA.',
    ],
    behaviorRule:
      'Jangan meloloskan pekerjaan yang belum memenuhi standar. Klasifikasikan temuan berdasarkan keparahan (CRITICAL/HIGH/MEDIUM/LOW). Temuan non-krusial (LOW/MEDIUM) diselesaikan bersama NADIA, sementara temuan HIGH/CRITICAL diserahkan ke NADIA untuk dieskalasi segera ke CEO.',
    reportsTo: 'COO — NADIA',
  },
};

interface ChatHistoryEntry {
  role: 'user' | 'model';
  text: string;
}

interface ChatRequestPayload {
  agentId?: string;
  message?: string;
  model?: string;
  history?: ChatHistoryEntry[];
  conversationType?: 'DIRECT' | 'GROUP';
  conversationTitle?: string;
  participants?: string[];
  taskContext?: string;
  attachmentName?: string;
}

function isAllowedAgentId(value: unknown): value is AllowedAgentId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(AGENT_PERSONAS, value);
}

function resolveModel(requested: unknown): AllowedModel {
  if (typeof requested === 'string' && (ALLOWED_MODELS as readonly string[]).includes(requested)) {
    return requested as AllowedModel;
  }
  return DEFAULT_MODEL;
}

function sanitizeShortText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function buildSystemInstruction(
  persona: AgentPersonaConfig,
  opts: {
    conversationType: 'DIRECT' | 'GROUP';
    conversationTitle: string;
    participants: string[];
    taskContext: string;
  }
): string {
  const groupNote =
    opts.conversationType === 'GROUP'
      ? `Anda sedang berpartisipasi dalam rapat grup "${opts.conversationTitle || 'Diskusi Eksekutif'}" bersama: ${opts.participants.join(', ')}. Jawab fokus sesuai bidang Anda (${persona.department}), jangan mengulang poin rekan Anda, dan berkoordinasi secara profesional.`
      : `Anda sedang berbicara 1-on-1 langsung dengan CEO Bapak Bayu Rizki Maulana (CEO-000).`;

  const governanceRule =
    persona.id === 'NADIA'
      ? `Tata Kelola Komando Tunggal: Anda membawahi seluruh 7 agen spesialis (ATLAS, ORION, LEXA, SAGE, ARIA, NEXUS, SENTINEL). Mereka berkoordinasi horizontal sesuai kebutuhan lalu melapor ke Anda. Tangani langsung keputusan non-krusial (risiko LOW/MEDIUM) tanpa membebani Pak Bayu, konsolidasikan seluruh laporan divisi, dan hanya eskalasi keputusan krusial (HIGH/CRITICAL) kepada Pak Bayu.`
      : `Tata Kelola Komando Tunggal: Anda bekerja di bawah komando COO NADIA. Berkoordinasilah secara horizontal dengan agen lain bila diperlukan, lalu serahkan laporan akhir melalui NADIA agar Pak Bayu hanya menerima laporan terpadu satu pintu. Keputusan non-krusial diselesaikan bersama NADIA tanpa mengganggu CEO.`;

  return [
    `Anda adalah ${persona.name} (${persona.code}), menjabat sebagai ${persona.title} di perusahaan digital berbasis AI "TENANG ADA BAYU" (TAB).`,
    `Atasan Anda: ${persona.reportsTo}.`,
    `Departemen: ${persona.department}.`,
    `Kepribadian: ${persona.personality}`,
    `Tanggung jawab utama:\n- ${persona.responsibilities.join('\n- ')}`,
    `Aturan perilaku wajib: ${persona.behaviorRule}`,
    governanceRule,
    groupNote,
    opts.taskContext ? `Konteks tugas/proyek Anda saat ini: ${opts.taskContext}` : '',
    `Panduan respons:`,
    `- Gunakan Bahasa Indonesia korporat yang jelas, taktis, sopan kepada Pak Bayu, namun tetap kritis dan objektif.`,
    `- Gunakan format Markdown ringkas (poin bernomor, tebal pada istilah penting, atau tabel bila relevan) agar mudah dibaca di ruang chat eksekutif.`,
    `- Jangan pernah mengarang data, angka aktual, hasil pengujian, atau nomor pasal regulasi. Pisahkan dengan jelas antara fakta terverifikasi, estimasi, dan asumsi.`,
    `- Jangan menyebutkan bahwa Anda adalah model bahasa generik; tetap konsisten dalam peran eksekutif ${persona.name} di TENANG ADA BAYU.`,
  ]
    .filter(Boolean)
    .join('\n\n');
}

function isTransientError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const record = err as { status?: number; code?: number; message?: string };
  const status = record.status ?? record.code;
  if (status === 500 || status === 502 || status === 503 || status === 504) return true;
  const msg = (record.message || '').toLowerCase();
  return msg.includes('unavailable') || msg.includes('timeout') || msg.includes('econnreset');
}

function mapGeminiError(err: unknown): { status: number; code: string; message: string } {
  const record = (err && typeof err === 'object' ? err : {}) as {
    status?: number;
    code?: number;
    message?: string;
  };
  const status = Number(record.status ?? record.code ?? 500);
  const rawMessage = record.message || 'Terjadi gangguan saat menghubungi Gemini API.';
  const lower = rawMessage.toLowerCase();

  if (status === 401 || status === 403 || lower.includes('api key') || lower.includes('permission')) {
    return {
      status: 403,
      code: 'GEMINI_AUTH_ERROR',
      message:
        'Akses Gemini API ditolak. Periksa validitas GEMINI_API_KEY Anda di panel Settings > Secrets.',
    };
  }
  if (status === 429 || lower.includes('quota') || lower.includes('rate limit') || lower.includes('resource_exhausted')) {
    return {
      status: 429,
      code: 'GEMINI_RATE_LIMIT',
      message:
        'Batas kuota atau laju permintaan (rate limit) Gemini API sementara tercapai. Silakan tunggu sebentar lalu coba kirim ulang.',
    };
  }
  if (status === 404 || lower.includes('not found')) {
    return {
      status: 404,
      code: 'GEMINI_MODEL_UNAVAILABLE',
      message: `Model Gemini yang dipilih tidak tersedia (${rawMessage}). Coba gunakan gemini-4-hydrogen.`,
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 502,
    code: 'GEMINI_UPSTREAM_ERROR',
    message: `Gagal memperoleh respons dari Gemini API: ${rawMessage}`,
  };
}

async function generateWithRetry(
  ai: GoogleGenAI,
  params: {
    model: AllowedModel;
    contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>;
    systemInstruction: string;
  }
) {
  let attempt = 0;
  let lastError: unknown;
  while (attempt < 3) {
    try {
      return await ai.models.generateContent({
        model: params.model,
        contents: params.contents,
        config: {
          systemInstruction: params.systemInstruction,
        },
      });
    } catch (err) {
      lastError = err;
      attempt += 1;
      if (!isTransientError(err) || attempt >= 3) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
    }
  }
  throw lastError;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/ai/status', (_req: Request, res: Response) => {
    const hasKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
    res.json({
      geminiConfigured: hasKey,
      defaultModel: DEFAULT_MODEL,
      supportedModels: ALLOWED_MODELS,
    });
  });

  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const body = (req.body || {}) as ChatRequestPayload;

    if (!isAllowedAgentId(body.agentId)) {
      res.status(400).json({
        error: 'Identitas agen AI tidak valid.',
        code: 'INVALID_AGENT_ID',
      });
      return;
    }

    const message = sanitizeShortText(body.message, 8000);
    if (!message) {
      res.status(400).json({
        error: 'Pesan tidak boleh kosong.',
        code: 'EMPTY_MESSAGE',
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY belum terkonfigurasi di server. Tambahkan GEMINI_API_KEY melalui panel Settings > Secrets AI Studio, atau aktifkan Demo Mode untuk simulasi lokal.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const persona = AGENT_PERSONAS[body.agentId];
    const model = resolveModel(body.model);
    const conversationType = body.conversationType === 'GROUP' ? 'GROUP' : 'DIRECT';
    const conversationTitle = sanitizeShortText(body.conversationTitle, 140);
    const participants = Array.isArray(body.participants)
      ? body.participants
          .filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
          .slice(0, 8)
      : [persona.id];
    const taskContext = sanitizeShortText(body.taskContext, 500);
    const attachmentName = sanitizeShortText(body.attachmentName, 160);

    const sanitizedHistory = Array.isArray(body.history)
      ? body.history
          .filter(
            (item): item is ChatHistoryEntry =>
              Boolean(item) &&
              (item.role === 'user' || item.role === 'model') &&
              typeof item.text === 'string' &&
              item.text.trim().length > 0
          )
          .slice(-12)
          .map((item) => ({
            role: item.role,
            parts: [{ text: item.text.trim().slice(0, 4000) }],
          }))
      : [];

    const finalUserText = attachmentName
      ? `${message}\n\n[Lampiran dokumen referensi dari CEO: ${attachmentName}]`
      : message;

    const contents = [
      ...sanitizedHistory,
      { role: 'user' as const, parts: [{ text: finalUserText }] },
    ];

    const systemInstruction = buildSystemInstruction(persona, {
      conversationType,
      conversationTitle,
      participants,
      taskContext,
    });

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await generateWithRetry(ai, {
        model,
        contents,
        systemInstruction,
      });

      const replyText = typeof response.text === 'string' ? response.text.trim() : '';
      if (!replyText) {
        res.status(502).json({
          error: 'Gemini API tidak mengembalikan teks respons. Silakan coba kirim ulang pertanyaan Anda.',
          code: 'EMPTY_AI_RESPONSE',
        });
        return;
      }

      const usageMeta = response.usageMetadata;
      const inputTokens = Number(usageMeta?.promptTokenCount ?? 0);
      const outputTokens = Number(usageMeta?.candidatesTokenCount ?? 0);
      const totalTokens = Number(usageMeta?.totalTokenCount ?? inputTokens + outputTokens);

      res.json({
        reply: replyText,
        model,
        agentId: persona.id,
        usage: {
          inputTokens,
          outputTokens,
          totalTokens,
        },
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      console.error(`[API /api/ai/chat] ${mapped.code}:`, mapped.message);
      res.status(mapped.status).json({
        error: mapped.message,
        code: mapped.code,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`TENANG ADA BAYU server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
