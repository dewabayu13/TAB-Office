import React, { useState } from 'react';
import { ArrowUpRight, FileUp, Send } from 'lucide-react';
import { AGENT_ORDER, AGENT_PROFILES, COMPANY_INFO } from '../data/employees';
import { STATUS_COLORS } from '../office3d/indicators/buildIndicators';
import { useCommandStore } from '../stores/useCommandStore';
import { AgentId, TaskPriority } from '../types/domain';

export const CommandCenterView: React.FC = () => {
  const agentStates = useCommandStore((s) => s.agentStates);
  const tasks = useCommandStore((s) => s.tasks);
  const reports = useCommandStore((s) => s.reports);
  const approvals = useCommandStore((s) => s.approvals);
  const activities = useCommandStore((s) => s.activities);
  const settings = useCommandStore((s) => s.settings);

  const issueExecutiveCommand = useCommandStore((s) => s.issueExecutiveCommand);
  const setActiveSection = useCommandStore((s) => s.setActiveSection);
  const selectEmployeeIn3D = useCommandStore((s) => s.selectEmployeeIn3D);

  const [instruction, setInstruction] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('HIGH');
  const [deadline, setDeadline] = useState('2026-12-07');
  const [targetAgent, setTargetAgent] = useState<AgentId | 'AUTO_NADIA'>('AUTO_NADIA');
  const [expectedFormat, setExpectedFormat] = useState('Laporan & Blueprint Terstruktur');
  const [attachmentName, setAttachmentName] = useState('');
  const [costLimitUsd, setCostLimitUsd] = useState(settings.costLimitUsd);
  const [dispatchedNotice, setDispatchedNotice] = useState('');

  const values = Object.values(agentStates);
  const available = values.filter((a) => a.isAvailable && !a.isPaused).length;
  const working = values.filter((a) => a.status === 'WORKING' || a.status === 'RESEARCHING' || a.status === 'COLLABORATING' || a.status === 'THINKING').length;
  const idle = values.filter((a) => a.status === 'IDLE').length;
  const urgentIssues = values.filter((a) => a.status === 'URGENT').length;
  const activeTasks = tasks.filter((t) => !['COMPLETED', 'CANCELLED', 'FAILED'].includes(t.status)).length;
  const completedTasks = tasks.filter((t) => t.status === 'COMPLETED').length;
  const failedTasks = tasks.filter((t) => t.status === 'FAILED').length;
  const pendingReports = reports.filter((r) => !r.isRead).length;
  const pendingApprovals = approvals.filter((a) => a.status === 'PENDING').length;
  const nadiaHandledCount = approvals.filter((a) => a.status === 'NADIA_HANDLED').length;
  const totalCost = values.reduce((acc, v) => acc + v.metrics.estimatedCostUsd, 0);

  const handleDispatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!instruction.trim()) return;
    issueExecutiveCommand({
      instruction,
      priority,
      deadline,
      targetAgent,
      expectedFormat,
      attachmentName: attachmentName || undefined,
      costLimitUsd,
    });
    setDispatchedNotice(
      targetAgent === 'AUTO_NADIA' || targetAgent === 'NADIA'
        ? 'Instruksi dikirim ke komando tunggal NADIA untuk diorkestrasi ke seluruh divisi terkait.'
        : `Instruksi dikirim melalui komando NADIA dan ditugaskan ke ${targetAgent}.`
    );
    setInstruction('');
    setAttachmentName('');
  };

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#243044] pb-4">
        <div>
          <div className="text-xs font-mono text-[#94A3B8]">
            {COMPANY_INFO.name} · KOMANDO TUNGGAL NADIA · {settings.mode === 'DEMO' ? 'DEMO MODE' : 'LIVE AI MODE'}
          </div>
          <h1 className="text-2xl font-bold text-white mt-1">Executive Command Center</h1>
        </div>
        <button
          onClick={() => setActiveSection('virtual-office')}
          className="rounded-lg bg-[#6366F1] hover:bg-[#5558E6] px-4 py-2 text-xs font-medium text-white flex items-center gap-1.5 whitespace-nowrap"
        >
          <span>Buka Kantor Virtual 3D</span>
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </div>

      {/* Executive Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total AI Employees', val: '8', sub: `${available} Di Bawah NADIA` },
          { label: 'Working / Active', val: String(working), sub: `${idle} Idle` },
          { label: 'Active Tasks', val: String(activeTasks), sub: `${completedTasks} Completed` },
          { label: 'Laporan NADIA', val: String(pendingReports), sub: `${reports.length} Terpadu` },
          { label: 'Eskalasi Krusial CEO', val: String(pendingApprovals), sub: `${nadiaHandledCount} Diselesaikan NADIA`, warn: pendingApprovals > 0 },
          { label: 'Est. AI Cost', val: `$${totalCost.toFixed(2)}`, sub: `${urgentIssues} Urgent · ${failedTasks} Failed` },
        ].map((m) => (
          <div key={m.label} className="rounded-xl border border-[#243044] bg-[#111827] p-3.5">
            <div className="text-[11px] text-[#94A3B8] truncate">{m.label}</div>
            <div className={`text-xl font-mono font-bold tabular-nums mt-1 ${m.warn ? 'text-[#F59E0B]' : 'text-white'}`}>
              {m.val}
            </div>
            <div className="text-[11px] text-[#64748B] mt-0.5 tabular-nums">{m.sub}</div>
          </div>
        ))}
      </div>

      {/* Executive Command Input */}
      <form onSubmit={handleDispatch} className="rounded-xl border border-[#243044] bg-[#0F172A] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-white">Instruksi Eksekutif CEO (Saluran Komando NADIA)</h2>
          <span className="text-[11px] font-mono text-[#94A3B8]">Otoritas: {COMPANY_INFO.ceo.code} → COO NADIA</span>
        </div>

        <textarea
          rows={3}
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          placeholder="Berikan instruksi kepada perusahaan... (Contoh: Susun analisis ekspansi kemitraan B2G lengkap dengan RAB, kajian hukum, dan audit risiko)"
          className="w-full rounded-lg border border-[#243044] bg-[#080C14] px-3.5 py-2.5 text-sm text-white placeholder-[#64748B] focus:outline-none focus:border-[#6366F1]"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <div>
            <label className="block text-[11px] text-[#94A3B8] mb-1">Penugasan AI</label>
            <select
              value={targetAgent}
              onChange={(e) => setTargetAgent(e.target.value as AgentId | 'AUTO_NADIA')}
              className="w-full rounded-lg border border-[#243044] bg-[#111827] px-2.5 py-2 text-white"
            >
              <option value="AUTO_NADIA">Serahkan ke NADIA (Auto-Orchestrate)</option>
              {AGENT_ORDER.map((id) => (
                <option key={id} value={id}>
                  {id} ({AGENT_PROFILES[id].shortTitle})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-[#94A3B8] mb-1">Prioritas</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="w-full rounded-lg border border-[#243044] bg-[#111827] px-2.5 py-2 text-white"
            >
              <option value="LOW">LOW</option>
              <option value="NORMAL">NORMAL</option>
              <option value="HIGH">HIGH</option>
              <option value="URGENT">URGENT</option>
              <option value="CRITICAL">CRITICAL</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-[#94A3B8] mb-1">Tenggat Waktu</label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full rounded-lg border border-[#243044] bg-[#111827] px-2.5 py-2 text-white font-mono"
            />
          </div>

          <div>
            <label className="block text-[11px] text-[#94A3B8] mb-1">Format Hasil</label>
            <input
              type="text"
              value={expectedFormat}
              onChange={(e) => setExpectedFormat(e.target.value)}
              className="w-full rounded-lg border border-[#243044] bg-[#111827] px-2.5 py-2 text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] text-[#94A3B8] mb-1">Batas Biaya (USD)</label>
            <input
              type="number"
              min={1}
              max={1000}
              value={costLimitUsd}
              onChange={(e) => setCostLimitUsd(Number(e.target.value))}
              className="w-full rounded-lg border border-[#243044] bg-[#111827] px-2.5 py-2 text-white font-mono tabular-nums"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="flex items-center gap-2 text-xs text-[#94A3B8] cursor-pointer hover:text-white">
            <FileUp className="w-4 h-4 text-[#6366F1]" />
            <span>{attachmentName || 'Lampirkan Dokumen Referensi (Opsional)'}</span>
            <input
              type="file"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) setAttachmentName(file.name);
              }}
            />
          </label>

          <button
            type="submit"
            className="rounded-lg bg-[#6366F1] hover:bg-[#5558E6] px-4 py-2 text-xs font-medium text-white flex items-center gap-2"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Kirim Instruksi</span>
          </button>
        </div>

        {dispatchedNotice && (
          <div className="text-xs text-[#22C55E] pt-1">{dispatchedNotice}</div>
        )}
      </form>

      {/* Two-Column Operational Overview: 8 AI Status + Activity Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-xl border border-[#243044] bg-[#0F172A] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#243044] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Status Delapan Karyawan AI</h3>
            <span className="text-[11px] text-[#94A3B8]">Klik baris untuk fokus di 3D</span>
          </div>
          <div className="divide-y divide-[#243044]">
            {AGENT_ORDER.map((id) => {
              const p = AGENT_PROFILES[id];
              const st = agentStates[id];
              const t = tasks.find((item) => item.id === st.currentTaskId);
              return (
                <button
                  key={id}
                  onClick={() => {
                    setActiveSection('virtual-office');
                    selectEmployeeIn3D(id, true);
                  }}
                  className="w-full text-left px-4 py-2.5 hover:bg-[#111827] transition-colors flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white">{p.name}</span>
                      <span className="font-mono text-[11px] text-[#94A3B8]">{p.shortTitle}</span>
                    </div>
                    <div className="text-[11px] text-[#94A3B8] truncate mt-0.5">
                      {t ? t.title : 'Standby menunggu penugasan'}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums">
                    <span className="text-[11px]" style={{ color: STATUS_COLORS[st.status] }}>
                      {st.status}
                    </span>
                    <span className="text-[11px] text-[#CBD5E1] w-9 text-right">{st.progress}%</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-[#243044] bg-[#0F172A] overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-[#243044] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Aktivitas Terbaru</h3>
            <span className="text-[11px] font-mono text-[#94A3B8] tabular-nums">{activities.length} log</span>
          </div>
          <div className="divide-y divide-[#243044]/60 max-h-96 overflow-y-auto px-4">
            {activities.slice(0, 12).map((a) => (
              <div key={a.id} className="py-2.5 text-xs">
                <div className="flex items-center justify-between text-[11px] text-[#64748B] font-mono">
                  <span className="text-[#CBD5E1]">{a.agentId}</span>
                  <span>{new Date(a.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <p className="text-[#94A3B8] mt-0.5 leading-relaxed">{a.message}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
