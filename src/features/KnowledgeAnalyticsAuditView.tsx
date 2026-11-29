import React, { useState } from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import { AGENT_ORDER, AGENT_PROFILES } from '../data/employees';
import { PROVIDER_ADAPTERS } from '../services/ai/adapters';
import { formatDecimalHour, getTimeOfDayPhase } from '../office3d/lighting/dayNightCycle';
import { useCommandStore } from '../stores/useCommandStore';
import { AIProviderType, GraphicsQuality, KnowledgeEntry, LightingMode } from '../types/domain';

export const KnowledgeBaseView: React.FC = () => {
  const knowledgeBase = useCommandStore((s) => s.knowledgeBase);
  const addKnowledgeEntry = useCommandStore((s) => s.addKnowledgeEntry);
  const deleteKnowledgeEntry = useCommandStore((s) => s.deleteKnowledgeEntry);

  const [tierFilter, setTierFilter] = useState<'ALL' | KnowledgeEntry['tier']>('ALL');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tier, setTier] = useState<KnowledgeEntry['tier']>('COMPANY_KB');
  const [isFactVerified, setIsFactVerified] = useState(true);

  const items = knowledgeBase.filter((k) => tierFilter === 'ALL' || k.tier === tierFilter);

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-6 max-w-6xl mx-auto">
      <div className="border-b border-[#243044] pb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs font-mono text-[#94A3B8]">TIERED MEMORY ARCHITECTURE</div>
          <h1 className="text-2xl font-bold text-white mt-1">Company Knowledge Base & Memory</h1>
        </div>
        <select
          value={tierFilter}
          onChange={(e) => setTierFilter(e.target.value as 'ALL' | KnowledgeEntry['tier'])}
          className="rounded-lg border border-[#243044] bg-[#111827] px-3 py-1.5 text-xs text-white"
        >
          <option value="ALL">Semua Layer Memori</option>
          <option value="COMPANY_KB">Company Knowledge Base</option>
          <option value="PROJECT_MEMORY">Project Memory</option>
          <option value="AGENT_MEMORY">Agent Memory</option>
          <option value="EXECUTIVE_PREFERENCES">Executive Preferences</option>
        </select>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim() || !content.trim()) return;
          addKnowledgeEntry({
            tier,
            category: 'Executive Entry',
            title: title.trim(),
            content: content.trim(),
            isFactVerified,
            source: 'Input Langsung CEO-000',
            ownerAgent: 'CEO-000',
          });
          setTitle('');
          setContent('');
        }}
        className="rounded-xl border border-[#243044] bg-[#0F172A] p-4 space-y-3 text-xs"
      >
        <div className="font-semibold text-white">Tambah Entri Memori / Pengetahuan</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul SOP, kebijakan, atau preferensi..."
            className="sm:col-span-2 rounded-lg border border-[#243044] bg-[#080C14] px-3 py-2 text-white"
          />
          <select
            value={tier}
            onChange={(e) => setTier(e.target.value as KnowledgeEntry['tier'])}
            className="rounded-lg border border-[#243044] bg-[#080C14] px-3 py-2 text-white"
          >
            <option value="COMPANY_KB">Company Knowledge Base</option>
            <option value="PROJECT_MEMORY">Project Memory</option>
            <option value="AGENT_MEMORY">Agent Memory</option>
            <option value="EXECUTIVE_PREFERENCES">Executive Preferences</option>
          </select>
        </div>
        <textarea
          rows={2}
          required
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Isi pengetahuan (pisahkan fakta terverifikasi dari asumsi)..."
          className="w-full rounded-lg border border-[#243044] bg-[#080C14] px-3 py-2 text-white"
        />
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-[#CBD5E1]">
            <input
              type="checkbox"
              checked={isFactVerified}
              onChange={(e) => setIsFactVerified(e.target.checked)}
            />
            <span>Tandai sebagai Fakta Terverifikasi</span>
          </label>
          <button type="submit" className="rounded-lg bg-[#6366F1] px-4 py-1.5 font-medium text-white flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" />
            <span>Simpan Entri</span>
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {items.map((k) => (
          <div key={k.id} className="rounded-xl border border-[#243044] bg-[#0F172A] p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="font-mono text-[11px] text-[#94A3B8]">
                {k.id} · {k.tier} · {k.isFactVerified ? 'Fakta Terverifikasi' : 'Asumsi / Observasi Awal'}
              </div>
              <button
                onClick={() => deleteKnowledgeEntry(k.id)}
                className="text-[#94A3B8] hover:text-[#EF4444]"
                title="Hapus entri"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <h3 className="text-sm font-semibold text-white">{k.title}</h3>
            <p className="text-[#CBD5E1] leading-relaxed">{k.content}</p>
            <div className="text-[11px] text-[#64748B]">
              Sumber: {k.source} · Pemilik: {k.ownerAgent} · Diperbarui: {new Date(k.updatedAt).toLocaleDateString('id-ID')}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AnalyticsView: React.FC = () => {
  const agentStates = useCommandStore((s) => s.agentStates);
  const totalTokens = Object.values(agentStates).reduce((a, s) => a + s.metrics.tokensUsed, 0);
  const totalCost = Object.values(agentStates).reduce((a, s) => a + s.metrics.estimatedCostUsd, 0);
  const totalCompleted = Object.values(agentStates).reduce((a, s) => a + s.metrics.tasksCompleted, 0);

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-6 max-w-6xl mx-auto">
      <div className="border-b border-[#243044] pb-4">
        <div className="text-xs font-mono text-[#94A3B8]">USAGE & PERFORMANCE TELEMETRY</div>
        <h1 className="text-2xl font-bold text-white mt-1">Analytics & AI Usage Cost</h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-[#243044] bg-[#0F172A] p-4">
          <div className="text-xs text-[#94A3B8]">Total Tugas Diselesaikan</div>
          <div className="text-2xl font-mono font-bold text-white tabular-nums mt-1">{totalCompleted}</div>
        </div>
        <div className="rounded-xl border border-[#243044] bg-[#0F172A] p-4">
          <div className="text-xs text-[#94A3B8]">Total Token (Simulasi/Aktual)</div>
          <div className="text-2xl font-mono font-bold text-[#06B6D4] tabular-nums mt-1">{totalTokens.toLocaleString('id-ID')}</div>
        </div>
        <div className="rounded-xl border border-[#243044] bg-[#0F172A] p-4">
          <div className="text-xs text-[#94A3B8]">Estimasi Biaya Akumulatif</div>
          <div className="text-2xl font-mono font-bold text-[#10B981] tabular-nums mt-1">${totalCost.toFixed(2)}</div>
        </div>
      </div>

      <div className="rounded-xl border border-[#243044] bg-[#0F172A] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#243044] text-[11px] text-[#94A3B8] uppercase">
            <tr>
              <th className="py-3 px-4">AI Employee</th>
              <th className="py-3 px-4">Departemen</th>
              <th className="py-3 px-4 text-right">Tugas Selesai</th>
              <th className="py-3 px-4 text-right">Kualitas</th>
              <th className="py-3 px-4 text-right">Token</th>
              <th className="py-3 px-4 text-right">Estimasi Biaya</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#243044]/60 tabular-nums">
            {AGENT_ORDER.map((id) => {
              const p = AGENT_PROFILES[id];
              const m = agentStates[id].metrics;
              return (
                <tr key={id} className="hover:bg-[#111827]">
                  <td className="py-2.5 px-4 font-semibold" style={{ color: p.accentColor }}>
                    {p.name} ({p.shortTitle})
                  </td>
                  <td className="py-2.5 px-4 text-[#CBD5E1]">{p.department}</td>
                  <td className="py-2.5 px-4 text-right font-mono">{m.tasksCompleted}</td>
                  <td className="py-2.5 px-4 text-right font-mono text-[#22C55E]">{m.avgQualityScore}%</td>
                  <td className="py-2.5 px-4 text-right font-mono">{m.tokensUsed.toLocaleString('id-ID')}</td>
                  <td className="py-2.5 px-4 text-right font-mono">${m.estimatedCostUsd.toFixed(2)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AuditRiskView: React.FC = () => {
  const auditLogs = useCommandStore((s) => s.auditLogs);
  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-6 max-w-6xl mx-auto">
      <div className="border-b border-[#243044] pb-4">
        <div className="text-xs font-mono text-[#EF4444]">RISK &amp; QUALITY AUDIT · SENTINEL → COO NADIA</div>
        <h1 className="text-2xl font-bold text-white mt-1">Audit Trail &amp; Manajemen Risiko</h1>
        <p className="text-xs text-[#94A3B8] mt-1">
          Pengawasan kualitas &amp; risiko objektif oleh SENTINEL; temuan non-krusial diselesaikan bersama NADIA, sementara temuan krusial dieskalasikan NADIA ke CEO.
        </p>
      </div>

      <div className="rounded-xl border border-[#243044] bg-[#0F172A] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#243044] text-[11px] text-[#94A3B8] uppercase">
            <tr>
              <th className="py-3 px-4">Waktu</th>
              <th className="py-3 px-4">Aktor</th>
              <th className="py-3 px-4">Aksi</th>
              <th className="py-3 px-4">Target</th>
              <th className="py-3 px-4">Keparahan</th>
              <th className="py-3 px-4">Detail</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#243044]/60">
            {auditLogs.map((log) => (
              <tr key={log.id} className="hover:bg-[#111827]">
                <td className="py-2.5 px-4 font-mono text-[11px] text-[#94A3B8] whitespace-nowrap tabular-nums">
                  {new Date(log.timestamp).toLocaleString('id-ID')}
                </td>
                <td className="py-2.5 px-4 text-white whitespace-nowrap">{log.actor}</td>
                <td className="py-2.5 px-4 font-mono text-[#CBD5E1]">{log.action}</td>
                <td className="py-2.5 px-4 font-mono text-[#94A3B8]">{log.target}</td>
                <td className="py-2.5 px-4 font-mono">
                  <span
                    className={
                      log.severity === 'CRITICAL'
                        ? 'text-[#EF4444]'
                        : log.severity === 'HIGH'
                          ? 'text-[#F59E0B]'
                          : 'text-[#22C55E]'
                    }
                  >
                    {log.severity}
                  </span>
                </td>
                <td className="py-2.5 px-4 text-[#CBD5E1]">{log.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const IntegrationsView: React.FC = () => {
  const agentStates = useCommandStore((s) => s.agentStates);
  const geminiConfigured = useCommandStore((s) => s.geminiConfigured);
  const settings = useCommandStore((s) => s.settings);
  const updateAgentProvider = useCommandStore((s) => s.updateAgentProvider);
  const updateSettings = useCommandStore((s) => s.updateSettings);

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-6 max-w-6xl mx-auto">
      <div className="border-b border-[#243044] pb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs font-mono text-[#6366F1]">PROVIDER-AGNOSTIC ARCHITECTURE</div>
          <h1 className="text-2xl font-bold text-white mt-1">AI Provider Adapters & Integrations</h1>
          <p className="text-xs text-[#94A3B8] mt-1">
            API key disimpan aman di sisi server melalui <strong>Settings &gt; Secrets</strong>. Proxy{' '}
            <code className="text-[#CBD5E1]">/api/ai/chat</code> aktif untuk Google Gemini API ({geminiConfigured ? 'GEMINI_API_KEY terdeteksi' : 'Menunggu GEMINI_API_KEY'}).
          </p>
        </div>
        <div className="inline-flex rounded-lg border border-[#243044] bg-[#111827] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => updateSettings({ mode: 'LIVE' })}
            className={`px-3 py-1.5 rounded-md font-medium ${settings.mode === 'LIVE' ? 'bg-[#6366F1] text-white' : 'text-[#94A3B8] hover:text-white'}`}
          >
            Live Gemini AI
          </button>
          <button
            type="button"
            onClick={() => updateSettings({ mode: 'DEMO' })}
            className={`px-3 py-1.5 rounded-md font-medium ${settings.mode === 'DEMO' ? 'bg-[#243044] text-white' : 'text-[#94A3B8] hover:text-white'}`}
          >
            Demo Simulator
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {PROVIDER_ADAPTERS.map((p) => (
          <div key={p.id} className="rounded-xl border border-[#243044] bg-[#0F172A] p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-white">{p.name}</h3>
              <span className={`font-mono text-[10px] ${p.configuredServerSide ? 'text-[#22C55E]' : 'text-[#94A3B8]'}`}>
                {p.configuredServerSide ? 'READY' : 'STANDBY'}
              </span>
            </div>
            <p className="text-[#94A3B8] leading-relaxed">{p.description}</p>
            <div className="pt-2 border-t border-[#243044] text-[11px] font-mono text-[#CBD5E1]">
              Model Default: {p.defaultModel}
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-[#243044] bg-[#0F172A] p-4 space-y-3">
        <h2 className="text-sm font-semibold text-white">Mapping Provider Per Karyawan AI</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {AGENT_ORDER.map((id) => {
            const st = agentStates[id];
            const adapter = PROVIDER_ADAPTERS.find((a) => a.id === st.provider) || PROVIDER_ADAPTERS[0];
            return (
              <div key={id} className="rounded-lg border border-[#243044] bg-[#111827] p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-white">{id}</div>
                  <div className="text-[11px] text-[#94A3B8]">{AGENT_PROFILES[id].shortTitle}</div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={st.provider}
                    onChange={(e) => {
                      const nextProv = e.target.value as AIProviderType;
                      const nextAd = PROVIDER_ADAPTERS.find((x) => x.id === nextProv);
                      updateAgentProvider(id, nextProv, nextAd?.defaultModel || 'default');
                    }}
                    className="rounded border border-[#243044] bg-[#080C14] px-2 py-1 text-[11px] text-white"
                  >
                    {PROVIDER_ADAPTERS.map((ad) => (
                      <option key={ad.id} value={ad.id}>
                        {ad.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={st.model}
                    onChange={(e) => updateAgentProvider(id, st.provider, e.target.value)}
                    className="rounded border border-[#243044] bg-[#080C14] px-2 py-1 text-[11px] font-mono text-[#CBD5E1]"
                  >
                    {adapter.supportedModels.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const SettingsView: React.FC = () => {
  const settings = useCommandStore((s) => s.settings);
  const updateSettings = useCommandStore((s) => s.updateSettings);
  const resetSimulation = useCommandStore((s) => s.resetSimulation);
  const [resetMsg, setResetMsg] = useState('');

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-6 max-w-4xl mx-auto">
      <div className="border-b border-[#243044] pb-4">
        <div className="text-xs font-mono text-[#94A3B8]">SYSTEM PREFERENCES</div>
        <h1 className="text-2xl font-bold text-white mt-1">Pengaturan Aplikasi & Performa 3D</h1>
      </div>

      <div className="rounded-xl border border-[#243044] bg-[#0F172A] divide-y divide-[#243044] text-xs">
        <div className="p-4 flex items-center justify-between gap-4">
          <div>
            <div className="font-semibold text-white">Kualitas Grafis Kantor 3D</div>
            <div className="text-[#94A3B8] mt-0.5">
              LOW menonaktifkan bayangan untuk perangkat ringan; HIGH/ULTRA mengaktifkan PCFSoftShadowMap.
            </div>
          </div>
          <select
            value={settings.graphicsQuality}
            onChange={(e) => updateSettings({ graphicsQuality: e.target.value as GraphicsQuality })}
            className="rounded-lg border border-[#243044] bg-[#111827] px-3 py-1.5 text-white font-mono"
          >
            <option value="LOW">LOW</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="HIGH">HIGH</option>
            <option value="ULTRA">ULTRA</option>
          </select>
        </div>

        <div className="p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="font-semibold text-white">Siklus Pencahayaan 3D (Siang / Malam)</div>
              <div className="text-[#94A3B8] mt-0.5">
                Menyesuaikan arah matahari/bulan, warna langit, dan lampu ruangan otomatis mengikuti jam sistem atau waktu pratinjau manual.
              </div>
            </div>
            <select
              value={settings.lightingMode ?? 'AUTO_SYSTEM_TIME'}
              onChange={(e) => updateSettings({ lightingMode: e.target.value as LightingMode })}
              className="rounded-lg border border-[#243044] bg-[#111827] px-3 py-1.5 text-white font-mono"
            >
              <option value="AUTO_SYSTEM_TIME">Auto (Jam Sistem)</option>
              <option value="MANUAL_TIME">Manual (Simulasi Jam)</option>
            </select>
          </div>
          {(settings.lightingMode ?? 'AUTO_SYSTEM_TIME') === 'MANUAL_TIME' && (
            <div className="flex items-center gap-3 pt-1">
              <span className="font-mono text-[#CBD5E1] w-24 tabular-nums">
                {formatDecimalHour(settings.manualHour ?? 12)} ({getTimeOfDayPhase(settings.manualHour ?? 12).labelId})
              </span>
              <input
                type="range"
                min={0}
                max={23.75}
                step={0.25}
                value={settings.manualHour ?? 12}
                onChange={(e) => updateSettings({ manualHour: Number(e.target.value) })}
                className="flex-1 accent-[#6366F1]"
              />
            </div>
          )}
        </div>

        <label className="p-4 flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <div className="font-semibold text-white">Reduced Motion (Aksesibilitas)</div>
            <div className="text-[#94A3B8] mt-0.5">Mengurangi animasi karakter dan mempercepat transisi kamera.</div>
          </div>
          <input
            type="checkbox"
            checked={settings.reducedMotion}
            onChange={(e) => updateSettings({ reducedMotion: e.target.checked })}
          />
        </label>

        <label className="p-4 flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <div className="font-semibold text-white">Nonaktifkan Efek Kedipan Meja (Urgent)</div>
            <div className="text-[#94A3B8] mt-0.5">Menampilkan indikator merah statis tanpa animasi denyut pada meja URGENT.</div>
          </div>
          <input
            type="checkbox"
            checked={settings.disableUrgentBlinking}
            onChange={(e) => updateSettings({ disableUrgentBlinking: e.target.checked })}
          />
        </label>

        <label className="p-4 flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <div className="font-semibold text-white">Tampilkan Nameplate 3D di Atas Karakter</div>
            <div className="text-[#94A3B8] mt-0.5">Menampilkan nama & jabatan di ruang 3D.</div>
          </div>
          <input
            type="checkbox"
            checked={settings.showNameplates3D}
            onChange={(e) => updateSettings({ showNameplates3D: e.target.checked })}
          />
        </label>

        <label className="p-4 flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <div className="font-semibold text-white">Simulasi Progres Otomatis (Demo Mode)</div>
            <div className="text-[#94A3B8] mt-0.5">Menggerakkan progres tugas simulasi setiap beberapa detik secara bertahap.</div>
          </div>
          <input
            type="checkbox"
            checked={settings.autoSimulationTick}
            onChange={(e) => updateSettings({ autoSimulationTick: e.target.checked })}
          />
        </label>

        <div className="p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="font-semibold text-white">Batas Otonomi Anggaran COO NADIA (Conditional Logic)</div>
              <div className="text-[#94A3B8] mt-0.5">
                Keputusan internal dengan dampak biaya ≤ batas ini ditangani mandiri oleh NADIA; di atas batas ini otomatis masuk antrean persetujuan CEO.
              </div>
            </div>
            <span className="font-mono text-sm font-bold text-[#8B5CF6] tabular-nums">
              ${(settings.nadiaAutonomousBudgetUsd ?? 25).toFixed(2)}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-[11px] text-[#94A3B8]">$5</span>
            <input
              type="range"
              min={5}
              max={200}
              step={5}
              value={settings.nadiaAutonomousBudgetUsd ?? 25}
              onChange={(e) => updateSettings({ nadiaAutonomousBudgetUsd: Number(e.target.value) })}
              className="flex-1 accent-[#8B5CF6]"
            />
            <span className="font-mono text-[11px] text-[#94A3B8]">$200</span>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[#243044] bg-[#0F172A] p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div>
          <div className="font-semibold text-white">Reset Data Simulasi Lokal</div>
          <div className="text-[#94A3B8] mt-0.5">Mengembalikan seluruh status agen, tugas, laporan, dan log ke skenario awal.</div>
          {resetMsg && <div className="text-[#22C55E] mt-1">{resetMsg}</div>}
        </div>
        <button
          onClick={() => {
            resetSimulation();
            setResetMsg('Simulasi berhasil direset ke kondisi awal.');
          }}
          className="rounded-lg border border-[#EF4444]/60 bg-[#EF4444]/10 hover:bg-[#EF4444]/20 px-4 py-2 font-medium text-[#EF4444] flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Simulation</span>
        </button>
      </div>
    </div>
  );
};
