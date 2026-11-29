import { AGENT_PROFILES } from '../../data/employees';
import { AgentId, AIProviderType, ProviderAdapterConfig } from '../../types/domain';

export const PROVIDER_ADAPTERS: ProviderAdapterConfig[] = [
  {
    id: 'demo-simulator',
    name: 'TAB Built-in Demo Simulator',
    description:
      'Engine simulasi deterministik lokal tanpa API key. Menghasilkan respons berbasis persona delapan eksekutif AI dan mengelola state kantor virtual 3D secara lengkap.',
    endpointPlaceholder: 'local://demo-simulator',
    defaultModel: 'tab-sim-v1',
    supportedModels: ['tab-sim-v1', 'tab-sim-orchestrator-v1'],
    configuredServerSide: true,
    statusLabel: 'Active (No API Key Required)',
  },
  {
    id: 'google-gemini',
    name: 'Google Gemini API',
    description:
      'Adapter resmi untuk Gemini via backend proxy (/api/ai/chat) agar GEMINI_API_KEY tetap aman di sisi server.',
    endpointPlaceholder: 'Server-side @google/genai proxy',
    defaultModel: 'gemini-4-hydrogen',
    supportedModels: ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'],
    configuredServerSide: true,
    statusLabel: 'Server-Side Proxy (/api/ai/chat)',
  },
  {
    id: 'openai',
    name: 'OpenAI API',
    description:
      'Adapter provider-agnostic untuk keluarga model GPT melalui endpoint server-side terautentikasi.',
    endpointPlaceholder: 'https://api.openai.com/v1/chat/completions',
    defaultModel: 'gpt-4o',
    supportedModels: ['gpt-4o', 'gpt-4.1', 'o3-mini'],
    configuredServerSide: false,
    statusLabel: 'Requires Server Proxy Configuration',
  },
  {
    id: 'anthropic-claude',
    name: 'Anthropic Claude API',
    description:
      'Adapter untuk keluarga model Claude untuk tugas analisis hukum, penulisan laporan panjang, dan audit dokumen.',
    endpointPlaceholder: 'https://api.anthropic.com/v1/messages',
    defaultModel: 'claude-sonnet-4',
    supportedModels: ['claude-sonnet-4', 'claude-opus-4'],
    configuredServerSide: false,
    statusLabel: 'Requires Server Proxy Configuration',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter Multi-Model Gateway',
    description:
      'Gateway terpadu untuk routing model lintas penyedia sesuai kompleksitas tugas masing-masing AI.',
    endpointPlaceholder: 'https://openrouter.ai/api/v1/chat/completions',
    defaultModel: 'google/gemini-2.5-flash',
    supportedModels: ['google/gemini-2.5-flash', 'anthropic/claude-sonnet-4', 'openai/gpt-4o'],
    configuredServerSide: false,
    statusLabel: 'Requires Server Proxy Configuration',
  },
  {
    id: 'ollama-local',
    name: 'Ollama / Local LLM',
    description:
      'Eksekusi model lokal privat (on-premise) untuk data perusahaan berklasifikasi tinggi tanpa keluar jaringan internal.',
    endpointPlaceholder: 'http://localhost:11434/api/chat',
    defaultModel: 'qwen2.5:14b',
    supportedModels: ['qwen2.5:14b', 'llama3.1:8b', 'deepseek-r1:14b'],
    configuredServerSide: false,
    statusLabel: 'Requires Local Ollama Daemon',
  },
  {
    id: 'custom-api',
    name: 'Custom OpenAI-Compatible API',
    description:
      'Endpoint kustom untuk vLLM, LiteLLM, atau infrastruktur inferensi internal TENANG ADA BAYU.',
    endpointPlaceholder: 'https://internal-llm.tab.local/v1',
    defaultModel: 'custom-enterprise-v1',
    supportedModels: ['custom-enterprise-v1'],
    configuredServerSide: false,
    statusLabel: 'Standby',
  },
];

export function getProviderLabel(provider: AIProviderType): string {
  return PROVIDER_ADAPTERS.find((p) => p.id === provider)?.name ?? provider;
}

export function generateSimulatedAgentReply(
  agentId: AgentId,
  userPrompt: string,
  contextSummary?: string
): string {
  const profile = AGENT_PROFILES[agentId];
  const promptLower = userPrompt.toLowerCase();

  const header = `**[DEMO MODE — SIMULATED RESPONSE | ${profile.name} — ${profile.shortTitle}]**\n\n`;

  if (agentId === 'NADIA') {
    return (
      header +
      `Saya telah menelaah arahan Bapak terkait: *"${userPrompt}"*.\n\n` +
      `Sebagai **COO & Komandan Tunggal**, berikut orkestrasi yang langsung saya jalankan:\n` +
      `1. **Koordinasi Lintas Agen:** Menginstruksikan **ATLAS** (arsitektur), **SAGE** (validasi data), **ORION** (biaya), dan **SENTINEL** (audit) untuk berkoordinasi langsung dan menyusun keluaran terpadu.\n` +
      `2. **Keputusan Non-Krusial (Ditangani Mandiri):** Penyesuaian teknis rutin, pembagian jadwal, dan sinkronisasi internal berisiko **LOW/MEDIUM** saya putuskan sendiri tanpa membebani agenda Bapak.\n` +
      `3. **Laporan Satu Pintu:** Seluruh hasil kerja divisi akan saya konsolidasikan menjadi laporan terpadu; Bapak hanya akan menerima eskalasi persetujuan jika ada keputusan krusial berisiko **HIGH/CRITICAL**.` +
      (contextSummary ? `\n\n*Konteks operasional saat ini:* ${contextSummary}` : '')
    );
  }

  if (agentId === 'ATLAS') {
    return (
      header +
      `Analisis teknis atas permintaan: *"${userPrompt}"* (di bawah komando **COO NADIA**).\n\n` +
      `- **Pendekatan Arsitektur:** Gunakan pemisahan lapisan yang modular (UI ↔ Store ↔ Service/API) dengan validasi skema TypeScript ketat.\n` +
      `- **Koordinasi & Keamanan:** Saya menyinkronkan spesifikasi UI bersama **ARIA** serta audit keamanan bersama **SENTINEL**, lalu menyerahkan laporan hasil ke **NADIA** untuk disampaikan dalam laporan terpadu ke Pak Bayu.\n` +
      `- **Catatan Verifikasi:** Status implementasi belum dapat diklaim selesai sebelum unit test dan integrasi diuji secara langsung.` +
      (promptLower.includes('kode') || promptLower.includes('api')
        ? `\n\n\`\`\`ts\n// Contoh kontrak interface modular\nexport interface CommandDispatch {\n  id: string;\n  commander: 'NADIA';\n  requiresCeoEscalation: boolean;\n}\n\`\`\``
        : '')
    );
  }

  if (agentId === 'ORION') {
    return (
      header +
      `Evaluasi finansial untuk: *"${userPrompt}"* (dikonsolidasikan via **COO NADIA**).\n\n` +
      `| Komponen | Klasifikasi | Estimasi Nilai | Keterangan |\n` +
      `|---|---|---:|---|\n` +
      `| Komputasi & Token AI | Estimasi | $12.50 | Mengacu batas kuota aktif |\n` +
      `| Infrastruktur Pendukung | Asumsi | $48.00/bln | Memerlukan verifikasi penggunaan riil |\n\n` +
      `**Catatan Tata Kelola:** Penyesuaian anggaran operasional non-krusial ditangani langsung bersama **NADIA**, sedangkan laporan resmi dan komitmen pengeluaran krusial (**HIGH/CRITICAL**) diserahkan oleh **NADIA** kepada Bapak.`
    );
  }

  if (agentId === 'LEXA') {
    return (
      header +
      `Tinjauan hukum & kepatuhan atas: *"${userPrompt}"* (melalui komando **COO NADIA**).\n\n` +
      `1. **Kepatuhan Privasi & Data:** Pastikan pemrosesan data pribadi mencantumkan dasar persetujuan eksplisit dan masa retensi terukur.\n` +
      `2. **Alur Eskalasi:** Penyelarasan redaksional minor diselesaikan bersama **NADIA**, sedangkan klausul perjanjian berisiko tinggi (**HIGH/CRITICAL**) dieskalasikan oleh **NADIA** untuk pengesahan akhir Pak Bayu.\n` +
      `3. **Catatan Prinsip:** Saya tidak mencantumkan nomor pasal spesifik tanpa verifikasi naskah regulasi resmi terbaru.`
    );
  }

  if (agentId === 'SAGE') {
    return (
      header +
      `Evaluasi berbasis data terhadap: *"${userPrompt}"* (disalurkan melalui **COO NADIA**).\n\n` +
      `- **Fakta Terobservasi:** Data internal yang tersedia saat ini masih bersifat simulasi operasional.\n` +
      `- **Koordinasi Silang:** Saya berkoordinasi langsung dengan **ATLAS** dan **ARIA** untuk memvalidasi format data sebelum laporan ringkas diserahkan ke **NADIA**.\n` +
      `- **Langkah Metodologis:** Tetapkan metrik pembanding (baseline), bersihkan anomali input, lalu uji hipotesis sebelum keputusan diambil.`
    );
  }

  if (agentId === 'ARIA') {
    return (
      header +
      `Arahan kreatif & UX untuk: *"${userPrompt}"* (koordinasi di bawah **COO NADIA**).\n\n` +
      `- **Arah Visual:** Pertahankan estetika korporat modern yang bersih, kontras tinggi, hierarki tipografi tegas, dan bebas elemen dekoratif yang mengganggu fokus.\n` +
      `- **Koordinasi & Pelaporan:** Penyesuaian desain minor diselesaikan bersama **ATLAS**, **SAGE**, dan **NADIA**; paket laporan hasil desain saya serahkan ke **NADIA** untuk disampaikan ke Pak Bayu.`
    );
  }

  if (agentId === 'NEXUS') {
    return (
      header +
      `Rencana strategi bisnis untuk: *"${userPrompt}"* (melalui koordinasi **COO NADIA**).\n\n` +
      `- **Tujuan:** Memperluas adopsi solusi dengan proposisi nilai efisiensi yang terukur.\n` +
      `- **Target Pasar & KPI:** Segmen institusi/mitra strategis; indikator keberhasilan diukur melalui tingkat aktivasi dan retensi 90 hari.\n` +
      `- **Sinergi Divisi:** Angka komersial disinkronkan langsung dengan **ORION**, lalu laporan akhir disampaikan **NADIA** kepada Bapak.`
    );
  }

  // SENTINEL
  return (
    header +
    `Hasil audit kualitas & risiko terkait: *"${userPrompt}"* (saluran terpadu **COO NADIA**).\n\n` +
    `- **[HIGH/CRITICAL] Kontrol Otorisasi:** Temuan risiko krusial langsung saya kirim ke **NADIA** untuk segera dieskalasikan ke *Human Approval Gate* Bapak.\n` +
    `- **[LOW/MEDIUM] Perbaikan Teknis:** Temuan non-krusial langsung saya koordinasikan dengan divisi terkait dan **NADIA** agar tuntas tanpa mengganggu agenda CEO.\n` +
    `- **Integritas Laporan:** Seluruh laporan final tetap melewati validasi kualitas sebelum disampaikan **NADIA** kepada Bapak.`
  );
}

export interface ServerAiStatus {
  geminiConfigured: boolean;
  defaultModel: string;
  supportedModels: string[];
}

export interface LiveChatRequest {
  agentId: AgentId;
  message: string;
  model?: string;
  history?: Array<{ role: 'user' | 'model'; text: string }>;
  conversationType?: 'DIRECT' | 'GROUP';
  conversationTitle?: string;
  participants?: AgentId[];
  taskContext?: string;
  attachmentName?: string;
}

export interface LiveChatResponse {
  reply: string;
  model: string;
  agentId: AgentId;
  usage: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  };
}

export async function fetchAiStatus(): Promise<ServerAiStatus> {
  const res = await fetch('/api/ai/status');
  if (!res.ok) {
    throw new Error(`Gagal memeriksa status Gemini API (${res.status}).`);
  }
  return (await res.json()) as ServerAiStatus;
}

export async function sendLiveAgentChat(payload: LiveChatRequest): Promise<LiveChatResponse> {
  const res = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await res.json().catch(() => ({}))) as Partial<LiveChatResponse> & {
    error?: string;
    code?: string;
  };

  if (!res.ok || !data.reply) {
    throw new Error(
      data.error || `Gagal menerima respons dari ${payload.agentId} (HTTP ${res.status}).`
    );
  }

  return data as LiveChatResponse;
}

