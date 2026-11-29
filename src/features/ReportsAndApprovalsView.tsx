import React, { useState } from 'react';
import { CheckCircle2, Cpu, Download, Printer, ShieldAlert, XCircle } from 'lucide-react';
import { AGENT_ORDER, AGENT_PROFILES } from '../data/employees';
import { useCommandStore } from '../stores/useCommandStore';
import { AgentId, ApprovalDecisionType, ApprovalRequestItem, TaskPriority } from '../types/domain';

export const ReportsView: React.FC = () => {
  const reports = useCommandStore((s) => s.reports);
  const markReportRead = useCommandStore((s) => s.markReportRead);
  const addReportComment = useCommandStore((s) => s.addReportComment);
  const updateReportReviewStatus = useCommandStore((s) => s.updateReportReviewStatus);

  const [selectedId, setSelectedId] = useState(reports[0]?.id ?? '');
  const [commentText, setCommentText] = useState('');

  const active = reports.find((r) => r.id === selectedId) || reports[0];

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full flex flex-col lg:flex-row overflow-hidden">
      <div className="w-full lg:w-88 border-b lg:border-b-0 lg:border-r border-[#243044] bg-[#0F172A] overflow-y-auto shrink-0 max-h-60 lg:max-h-full">
        <div className="px-4 py-3 border-b border-[#243044]">
          <h2 className="text-sm font-bold text-white">Laporan Terpadu NADIA ({reports.length})</h2>
          <p className="text-[11px] text-[#94A3B8] mt-0.5">
            Seluruh laporan divisi dikonsolidasikan satu pintu melalui COO NADIA.
          </p>
        </div>
        <div className="divide-y divide-[#243044]">
          {reports.map((r) => (
            <button
              key={r.id}
              onClick={() => {
                setSelectedId(r.id);
                markReportRead(r.id);
              }}
              className={`w-full text-left px-4 py-3 hover:bg-[#111827] ${active?.id === r.id ? 'bg-[#111827]' : ''}`}
            >
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span style={{ color: AGENT_PROFILES[r.author].accentColor }}>
                  {r.author}
                  {r.compiledFrom && r.compiledFrom.length > 0 ? ` (${r.compiledFrom.join(', ')})` : ''} · {r.id}
                </span>
                {!r.isRead && <span className="text-[#38BDF8]">UNREAD</span>}
              </div>
              <div className="text-xs font-semibold text-white mt-1">{r.title}</div>
              <div className="text-[11px] text-[#94A3B8] mt-0.5">{r.category} · {r.reviewStatus}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5 sm:p-8 bg-[#080C14]">
        {active ? (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#243044] pb-4">
              <div>
                <div className="text-xs font-mono text-[#38BDF8]">
                  {active.id} · {active.category} · {active.version}
                </div>
                <h1 className="text-xl font-bold text-white mt-1">{active.title}</h1>
                <div className="text-xs text-[#94A3B8] mt-1">
                  Disampaikan oleh: <span className="text-white font-medium">{active.author} (COO)</span>
                  {active.compiledFrom && active.compiledFrom.length > 0 && (
                    <> · Sumber Koordinasi: <span className="text-[#CBD5E1]">{active.compiledFrom.join(', ')}</span></>
                  )}
                  {' '}· Terkait Tugas: {active.relatedTaskId} · Status: {active.reviewStatus}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 text-xs">
                <button
                  onClick={() => downloadFile(JSON.stringify(active, null, 2), `${active.id}.json`, 'application/json')}
                  className="rounded-lg border border-[#243044] bg-[#111827] px-3 py-1.5 text-[#CBD5E1] hover:text-white flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>JSON</span>
                </button>
                <button
                  onClick={() => {
                    const md = `# ${active.title}\n\n## Ringkasan Eksekutif\n${active.executiveSummary}\n\n## Temuan\n${active.findings.map((f) => `- ${f}`).join('\n')}\n\n## Rekomendasi\n${active.recommendations.map((r) => `- ${r}`).join('\n')}`;
                    downloadFile(md, `${active.id}.md`, 'text/markdown');
                  }}
                  className="rounded-lg border border-[#243044] bg-[#111827] px-3 py-1.5 text-[#CBD5E1] hover:text-white flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Markdown</span>
                </button>
                <button
                  onClick={() => window.print()}
                  className="rounded-lg border border-[#243044] bg-[#111827] px-3 py-1.5 text-[#CBD5E1] hover:text-white flex items-center gap-1"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak PDF</span>
                </button>
              </div>
            </div>

            <section className="space-y-2">
              <h3 className="text-sm font-semibold text-white">Ringkasan Eksekutif</h3>
              <p className="text-sm text-[#CBD5E1] leading-relaxed">{active.executiveSummary}</p>
            </section>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <section className="rounded-xl border border-[#243044] bg-[#0F172A] p-4 space-y-2">
                <h3 className="text-xs font-semibold text-white uppercase tracking-wider">Temuan Utama</h3>
                <ul className="list-disc pl-4 space-y-1.5 text-xs text-[#CBD5E1]">
                  {active.findings.map((f, i) => <li key={i}>{f}</li>)}
                </ul>
              </section>
              <section className="rounded-xl border border-[#243044] bg-[#0F172A] p-4 space-y-2">
                <h3 className="text-xs font-semibold text-white uppercase tracking-wider">Bukti Pendukung</h3>
                <ul className="list-disc pl-4 space-y-1.5 text-xs text-[#CBD5E1]">
                  {active.supportingEvidence.map((e, i) => <li key={i}>{e}</li>)}
                </ul>
              </section>
              <section className="rounded-xl border border-[#243044] bg-[#0F172A] p-4 space-y-2">
                <h3 className="text-xs font-semibold text-white uppercase tracking-wider">Rekomendasi</h3>
                <ul className="list-disc pl-4 space-y-1.5 text-xs text-[#CBD5E1]">
                  {active.recommendations.map((rec, i) => <li key={i}>{rec}</li>)}
                </ul>
              </section>
              <section className="rounded-xl border border-[#243044] bg-[#0F172A] p-4 space-y-2">
                <h3 className="text-xs font-semibold text-white uppercase tracking-wider">Risiko & Keterbatasan</h3>
                <ul className="list-disc pl-4 space-y-1.5 text-xs text-[#EF4444]">
                  {active.risks.map((rk, i) => <li key={i}>{rk}</li>)}
                </ul>
                <p className="text-xs text-[#94A3B8] pt-1">{active.limitations}</p>
              </section>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => updateReportReviewStatus(active.id, 'CEO_APPROVED')}
                className="rounded-lg bg-[#22C55E] hover:bg-[#16A34A] px-4 py-2 text-xs font-medium text-white flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Setujui Laporan</span>
              </button>
              <button
                onClick={() => updateReportReviewStatus(active.id, 'REVISION_REQUESTED')}
                className="rounded-lg border border-[#F59E0B] text-[#F59E0B] px-4 py-2 text-xs font-medium"
              >
                Minta Revisi ke {active.author}
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!commentText.trim()) return;
                addReportComment(active.id, commentText.trim());
                setCommentText('');
              }}
              className="rounded-xl border border-[#243044] bg-[#0F172A] p-4 space-y-3"
            >
              <h3 className="text-xs font-semibold text-white">Komentar & Catatan CEO ({active.ceoComments.length})</h3>
              {active.ceoComments.map((c, idx) => (
                <div key={idx} className="text-xs text-[#CBD5E1] border-b border-[#243044]/60 pb-2">
                  <span className="font-mono text-[11px] text-[#64748B]">
                    {new Date(c.timestamp).toLocaleString('id-ID')} ·{' '}
                  </span>
                  {c.comment}
                </div>
              ))}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Tulis catatan evaluasi CEO..."
                  className="flex-1 rounded-lg border border-[#243044] bg-[#080C14] px-3 py-1.5 text-xs text-white"
                />
                <button type="submit" className="rounded-lg bg-[#6366F1] px-4 py-1.5 text-xs font-medium text-white">
                  Simpan
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="text-center text-xs text-[#94A3B8] py-12">Belum ada laporan tersedia.</div>
        )}
      </div>
    </div>
  );
};

export const ApprovalsView: React.FC = () => {
  const approvals = useCommandStore((s) => s.approvals);
  const settings = useCommandStore((s) => s.settings);
  const resolveApproval = useCommandStore((s) => s.resolveApproval);
  const submitAgentDecision = useCommandStore((s) => s.submitAgentDecision);

  const [notes, setNotes] = useState<Record<string, string>>({});
  const [triageOpen, setTriageOpen] = useState(true);
  const [sourceAgent, setSourceAgent] = useState<AgentId>('ORION');
  const [decisionTitle, setDecisionTitle] = useState('');
  const [decisionDesc, setDecisionDesc] = useState('');
  const [decisionPriority, setDecisionPriority] = useState<TaskPriority>('NORMAL');
  const [budgetUsd, setBudgetUsd] = useState<number>(8);
  const [touchesExternal, setTouchesExternal] = useState(false);
  const [touchesSecurity, setTouchesSecurity] = useState(false);
  const [isIrreversible, setIsIrreversible] = useState(false);
  const [lastTriageResult, setLastTriageResult] = useState<{
    tier: 'AUTONOMOUS_NADIA' | 'CEO_CRITICAL';
    record: ApprovalRequestItem;
  } | null>(null);

  const autonomousLimit = settings.nadiaAutonomousBudgetUsd ?? 25;
  const pending = approvals.filter((a) => a.status === 'PENDING');
  const nadiaHandled = approvals.filter((a) => a.status === 'NADIA_HANDLED');
  const history = approvals.filter((a) => a.status !== 'PENDING' && a.status !== 'NADIA_HANDLED');

  const handleDecision = (id: string, dec: ApprovalDecisionType) => {
    resolveApproval(id, dec, notes[id] || '');
  };

  const applyPreset = (preset: 'routine' | 'security' | 'budget') => {
    if (preset === 'routine') {
      setSourceAgent('ORION');
      setDecisionTitle('Optimasi Cache Render Panel Harian');
      setDecisionDesc(
        'Penyesuaian parameter cache UI internal dan tata letak sumbu grafik untuk mempercepat pemuatan dasbor operasional tanpa menyentuh privasi data.'
      );
      setDecisionPriority('NORMAL');
      setBudgetUsd(8);
      setTouchesExternal(false);
      setTouchesSecurity(false);
      setIsIrreversible(false);
    } else if (preset === 'security') {
      setSourceAgent('LEXA');
      setDecisionTitle('Otorisasi Ekspor Massal & Penandatanganan MoU Pemda');
      setDecisionDesc(
        'Permintaan otorisasi ekspor dataset lintas modul untuk finalisasi MoU kemitraan eksternal bersama Pemerintah Daerah.'
      );
      setDecisionPriority('HIGH');
      setBudgetUsd(0);
      setTouchesExternal(true);
      setTouchesSecurity(true);
      setIsIrreversible(false);
    } else {
      setSourceAgent('NEXUS');
      setDecisionTitle('Aktivasi Klaster Komputasi Eksternal Kuartalan');
      setDecisionDesc(
        'Penambahan kapasitas node pihak ketiga dengan komitmen biaya operasional melebihi batas otonomi rutin NADIA.'
      );
      setDecisionPriority('NORMAL');
      setBudgetUsd(Math.max(120, autonomousLimit * 3));
      setTouchesExternal(true);
      setTouchesSecurity(false);
      setIsIrreversible(false);
    }
  };

  const handleSubmitTriage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!decisionTitle.trim()) return;
    const outcome = submitAgentDecision({
      sourceAgent,
      title: decisionTitle.trim(),
      description: decisionDesc.trim() || decisionTitle.trim(),
      priority: decisionPriority,
      budgetImpactUsd: Number(budgetUsd) || 0,
      touchesExternalCommitment: touchesExternal,
      touchesSecurityOrPrivacy: touchesSecurity,
      isIrreversible,
    });
    setLastTriageResult(outcome);
    setDecisionTitle('');
    setDecisionDesc('');
  };

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-6 max-w-6xl mx-auto">
      <div className="border-b border-[#243044] pb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs font-mono text-[#F59E0B]">HUMAN-IN-THE-LOOP GOVERNANCE · CONDITIONAL LOGIC LAYER</div>
          <h1 className="text-2xl font-bold text-white mt-1">Decision Approval System</h1>
          <p className="text-xs text-[#94A3B8] mt-1">
            Keputusan operasional non-krusial (≤ ${autonomousLimit.toFixed(0)} USD, lingkup internal) ditangani mandiri oleh COO NADIA. Pilihan strategis berdampak tinggi dieskalasikan NADIA ke antrean CEO.
          </p>
        </div>
        <div className="rounded-lg border border-[#243044] bg-[#0F172A] px-3 py-2 text-[11px] font-mono text-[#CBD5E1]">
          Batas Otonomi NADIA: <span className="text-[#8B5CF6] font-bold">${autonomousLimit.toFixed(2)}</span>
        </div>
      </div>

      {/* Conditional Logic Triage Tester / Submitter */}
      <section className="rounded-xl border border-[#243044] bg-[#0F172A] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#243044] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-[#8B5CF6]" />
            <h2 className="text-xs font-semibold text-white uppercase tracking-wider">
              Simulasi Triage Keputusan (Conditional Logic Layer NADIA)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setTriageOpen((v) => !v)}
            className="text-[11px] font-mono text-[#94A3B8] hover:text-white"
          >
            {triageOpen ? 'Sembunyikan Panel' : 'Buka Panel Uji'}
          </button>
        </div>

        {triageOpen && (
          <form onSubmit={handleSubmitTriage} className="p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-[#94A3B8]">Skenario Cepat:</span>
              <button
                type="button"
                onClick={() => applyPreset('routine')}
                className="rounded border border-[#8B5CF6]/40 bg-[#111827] px-2.5 py-1 text-[11px] text-[#C4B5FD] hover:border-[#8B5CF6]"
              >
                Taktis Non-Krusial ($8, Normal)
              </button>
              <button
                type="button"
                onClick={() => applyPreset('security')}
                className="rounded border border-[#EF4444]/40 bg-[#111827] px-2.5 py-1 text-[11px] text-[#FCA5A5] hover:border-[#EF4444]"
              >
                Keamanan &amp; MoU Eksternal (High)
              </button>
              <button
                type="button"
                onClick={() => applyPreset('budget')}
                className="rounded border border-[#F59E0B]/40 bg-[#111827] px-2.5 py-1 text-[11px] text-[#FCD34D] hover:border-[#F59E0B]"
              >
                Anggaran Melebihi Batas Otonomi
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] text-[#94A3B8] mb-1">Agen Pengusul</label>
                <select
                  value={sourceAgent}
                  onChange={(e) => setSourceAgent(e.target.value as AgentId)}
                  className="w-full rounded-lg border border-[#243044] bg-[#080C14] px-2.5 py-1.5 text-white"
                >
                  {AGENT_ORDER.filter((id) => id !== 'NADIA').map((id) => (
                    <option key={id} value={id}>
                      {id} — {AGENT_PROFILES[id].shortTitle}
                    </option>
                  ))}
                  <option value="NADIA">NADIA — COO</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] text-[#94A3B8] mb-1">Judul Keputusan Operasional</label>
                <input
                  type="text"
                  required
                  value={decisionTitle}
                  onChange={(e) => setDecisionTitle(e.target.value)}
                  placeholder="Contoh: Penyesuaian Cache API / Penandatanganan MoU..."
                  className="w-full rounded-lg border border-[#243044] bg-[#080C14] px-3 py-1.5 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-[#94A3B8] mb-1">Prioritas</label>
                  <select
                    value={decisionPriority}
                    onChange={(e) => setDecisionPriority(e.target.value as TaskPriority)}
                    className="w-full rounded-lg border border-[#243044] bg-[#080C14] px-2 py-1.5 text-white"
                  >
                    <option value="LOW">LOW</option>
                    <option value="NORMAL">NORMAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="URGENT">URGENT</option>
                    <option value="CRITICAL">CRITICAL</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-[#94A3B8] mb-1">Biaya (USD)</label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={budgetUsd}
                    onChange={(e) => setBudgetUsd(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#243044] bg-[#080C14] px-2.5 py-1.5 text-white font-mono"
                  />
                </div>
              </div>
            </div>

            <textarea
              rows={2}
              value={decisionDesc}
              onChange={(e) => setDecisionDesc(e.target.value)}
              placeholder="Deskripsi singkat konteks, lingkup dampak, dan implikasi keputusan..."
              className="w-full rounded-lg border border-[#243044] bg-[#080C14] px-3 py-1.5 text-white"
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#CBD5E1]">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={touchesExternal}
                    onChange={(e) => setTouchesExternal(e.target.checked)}
                    className="accent-[#F59E0B]"
                  />
                  <span>Komitmen Eksternal / Kontrak</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={touchesSecurity}
                    onChange={(e) => setTouchesSecurity(e.target.checked)}
                    className="accent-[#EF4444]"
                  />
                  <span>Keamanan / Privasi Data</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isIrreversible}
                    onChange={(e) => setIsIrreversible(e.target.checked)}
                    className="accent-[#EF4444]"
                  />
                  <span>Tindakan Irreversibel</span>
                </label>
              </div>
              <button
                type="submit"
                className="rounded-lg bg-[#6366F1] hover:bg-[#5558E6] px-4 py-2 font-medium text-white"
              >
                Evaluasi &amp; Rutekan via NADIA
              </button>
            </div>

            {lastTriageResult && (
              <div
                className={`rounded-lg border p-3 space-y-1 ${
                  lastTriageResult.tier === 'AUTONOMOUS_NADIA'
                    ? 'border-[#8B5CF6]/50 bg-[#111827]'
                    : 'border-[#F59E0B]/50 bg-[#111827]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                  <span
                    className={
                      lastTriageResult.tier === 'AUTONOMOUS_NADIA' ? 'text-[#A78BFA]' : 'text-[#F59E0B]'
                    }
                  >
                    {lastTriageResult.tier === 'AUTONOMOUS_NADIA'
                      ? 'HASIL TRIAGE: DITANGANI MANDIRI OLEH NADIA (TIDAK MENGGANGGU CEO)'
                      : 'HASIL TRIAGE: ESKALASI STRATEGIS KE ANTREAN CEO'}
                  </span>
                  <span className="text-[#94A3B8]">{lastTriageResult.record.id}</span>
                </div>
                <div className="text-white font-semibold">{lastTriageResult.record.title}</div>
                {lastTriageResult.record.policyRulesMatched && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {lastTriageResult.record.policyRulesMatched.map((rule, idx) => (
                      <span
                        key={idx}
                        className="rounded border border-[#243044] bg-[#080C14] px-2 py-0.5 text-[10px] font-mono text-[#CBD5E1]"
                      >
                        {rule}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </form>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-white flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-[#F59E0B]" />
          <span>Eskalasi Krusial oleh NADIA — Menunggu Keputusan CEO ({pending.length})</span>
        </h2>
        {pending.length === 0 ? (
          <div className="rounded-xl border border-[#243044] bg-[#0F172A] p-8 text-center text-xs text-[#94A3B8]">
            Seluruh eskalasi krusial telah diputuskan.
          </div>
        ) : (
          pending.map((ap) => (
            <div key={ap.id} className="rounded-xl border border-[#243044] bg-[#0F172A] p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-mono text-[#F59E0B]">
                    {ap.id} · Eskalasi: {ap.requestingAgent}
                    {ap.escalatedFrom ? ` (Asal Divisi: ${ap.escalatedFrom})` : ''} · Risiko: {ap.riskAssessment}
                    {typeof ap.budgetImpactUsd === 'number' ? ` · Dampak Biaya: $${ap.budgetImpactUsd.toFixed(2)}` : ''} · Deadline: {ap.deadline}
                  </div>
                  <h3 className="text-base font-bold text-white mt-1">{ap.title}</h3>
                </div>
                <span className="font-mono text-xs text-[#94A3B8]">Task: {ap.relatedTaskId}</span>
              </div>

              <p className="text-xs text-[#CBD5E1] leading-relaxed">{ap.decisionRequired}</p>

              {ap.policyRulesMatched && ap.policyRulesMatched.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-mono text-[#94A3B8] mr-1">Aturan Terpicu:</span>
                  {ap.policyRulesMatched.map((rule, idx) => (
                    <span
                      key={idx}
                      className="rounded border border-[#F59E0B]/40 bg-[#111827] px-2 py-0.5 text-[11px] font-mono text-[#FCD34D]"
                    >
                      {rule}
                    </span>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="rounded-lg border border-[#243044] bg-[#111827] p-3 space-y-1">
                  <div className="font-semibold text-white">Latar Belakang & Dampak</div>
                  <p className="text-[#94A3B8]">{ap.background}</p>
                  <p className="text-[#CBD5E1] pt-1">Dampak: {ap.estimatedImpact}</p>
                </div>
                <div className="rounded-lg border border-[#6366F1]/40 bg-[#111827] p-3 space-y-1">
                  <div className="font-semibold text-white">Rekomendasi & Alasan</div>
                  <p className="text-[#F8FAFC]">{ap.recommendedOption}</p>
                  <ul className="list-disc pl-4 text-[#94A3B8] pt-1">
                    {ap.supportingReasons.map((r, i) => <li key={i}>{r}</li>)}
                  </ul>
                </div>
              </div>

              <div className="space-y-2.5 pt-2">
                <input
                  type="text"
                  value={notes[ap.id] || ''}
                  onChange={(e) => setNotes({ ...notes, [ap.id]: e.target.value })}
                  placeholder="Catatan keputusan CEO (tersimpan permanen di Audit Log)..."
                  className="w-full rounded-lg border border-[#243044] bg-[#080C14] px-3 py-2 text-xs text-white"
                />
                <div className="flex flex-wrap gap-2 text-xs">
                  <button
                    onClick={() => handleDecision(ap.id, 'APPROVED')}
                    className="rounded-lg bg-[#22C55E] hover:bg-[#16A34A] px-4 py-2 font-medium text-white flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Approve</span>
                  </button>
                  <button
                    onClick={() => handleDecision(ap.id, 'REJECTED')}
                    className="rounded-lg bg-[#EF4444] hover:bg-[#DC2626] px-4 py-2 font-medium text-white flex items-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                  <button
                    onClick={() => handleDecision(ap.id, 'REVISION_REQUESTED')}
                    className="rounded-lg border border-[#F59E0B] text-[#F59E0B] px-3 py-2 font-medium"
                  >
                    Revise
                  </button>
                  <button
                    onClick={() => handleDecision(ap.id, 'EXPLANATION_REQUESTED')}
                    className="rounded-lg border border-[#243044] bg-[#111827] text-[#CBD5E1] px-3 py-2"
                  >
                    Request Explanation
                  </button>
                  <button
                    onClick={() => handleDecision(ap.id, 'POSTPONED')}
                    className="rounded-lg border border-[#243044] bg-[#111827] text-[#CBD5E1] px-3 py-2"
                  >
                    Postpone
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-white">
            Keputusan Non-Krusial Ditangani Mandiri oleh NADIA ({nadiaHandled.length})
          </h2>
          <span className="text-[11px] font-mono text-[#8B5CF6]">AUTO-TRIAGE · TANPA MENGGANGGU CEO</span>
        </div>
        {nadiaHandled.length === 0 ? (
          <div className="rounded-xl border border-[#243044] bg-[#0F172A] p-4 text-xs text-[#94A3B8]">
            Belum ada catatan keputusan mandiri NADIA.
          </div>
        ) : (
          <div className="rounded-xl border border-[#8B5CF6]/30 bg-[#0F172A] divide-y divide-[#243044]">
            {nadiaHandled.map((item) => (
              <div key={item.id} className="p-4 flex flex-wrap items-start justify-between gap-3 text-xs">
                <div className="space-y-1.5 max-w-3xl">
                  <div className="font-mono text-[11px] text-[#A78BFA]">
                    {item.id} · Risiko {item.riskAssessment}
                    {typeof item.budgetImpactUsd === 'number' ? ` · Biaya $${item.budgetImpactUsd.toFixed(2)}` : ''}
                    {item.escalatedFrom ? ` · Dari Koordinasi: ${item.escalatedFrom}` : ''} · Task: {item.relatedTaskId}
                  </div>
                  <div className="font-semibold text-white">{item.title}</div>
                  <p className="text-[#94A3B8]">{item.decisionRequired}</p>
                  {item.policyRulesMatched && item.policyRulesMatched.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {item.policyRulesMatched.map((rule, idx) => (
                        <span
                          key={idx}
                          className="rounded border border-[#8B5CF6]/35 bg-[#111827] px-2 py-0.5 text-[10px] font-mono text-[#C4B5FD]"
                        >
                          {rule}
                        </span>
                      ))}
                    </div>
                  )}
                  {item.ceoNote && <div className="text-[11px] text-[#CBD5E1]">{item.ceoNote}</div>}
                </div>
                <span className="font-mono text-[11px] font-semibold text-[#8B5CF6] shrink-0">
                  DITANGANI NADIA
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {history.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-white">Riwayat Keputusan CEO ({history.length})</h2>
          <div className="rounded-xl border border-[#243044] bg-[#0F172A] divide-y divide-[#243044]">
            {history.map((h) => (
              <div key={h.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-semibold text-white">{h.title}</div>
                  <div className="text-[#94A3B8] mt-0.5">
                    {h.id} · Eskalasi: {h.requestingAgent}
                    {h.escalatedFrom ? ` (dari ${h.escalatedFrom})` : ''} {h.ceoNote ? `· Catatan: ${h.ceoNote}` : ''}
                  </div>
                </div>
                <span className="font-mono font-semibold text-[#22C55E]">{h.status}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
