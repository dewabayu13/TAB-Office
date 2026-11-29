import React from 'react';
import { Box, MessageSquare, Pause, Play } from 'lucide-react';
import { AGENT_ORDER, AGENT_PROFILES } from '../data/employees';
import { STATUS_COLORS } from '../office3d/indicators/buildIndicators';
import { useCommandStore } from '../stores/useCommandStore';
import { AgentStatus, SocialActivityType } from '../types/domain';

const STATUS_OPTS: AgentStatus[] = [
  'IDLE',
  'WORKING',
  'THINKING',
  'RESEARCHING',
  'COLLABORATING',
  'REPORT_READY',
  'WAITING_APPROVAL',
  'URGENT',
  'REVIEWING',
  'COMPLETED',
  'ERROR',
  'OFFLINE',
];

const SOCIAL_OPTS: { value: SocialActivityType; label: string }[] = [
  { value: 'DESK', label: 'Meja Kerja (Fokus)' },
  { value: 'COFFEE', label: 'Tempat Ngopi (Coffee Bar)' },
  { value: 'MISSION_BOARD', label: 'Lihat Mission Board' },
  { value: 'SOFA_CHAT', label: 'Ngobrol di Sofa Lounge' },
  { value: 'MEETING', label: 'Diskusi di Ruang Rapat' },
  { value: 'CORRIDOR_CHAT', label: 'Interaksi Sosial Koridor' },
];

export const AIEmployeesView: React.FC = () => {
  const agentStates = useCommandStore((s) => s.agentStates);
  const settings = useCommandStore((s) => s.settings);
  const setActiveSection = useCommandStore((s) => s.setActiveSection);
  const selectEmployeeIn3D = useCommandStore((s) => s.selectEmployeeIn3D);
  const openDirectConversation = useCommandStore((s) => s.openDirectConversation);
  const setAgentStatus = useCommandStore((s) => s.setAgentStatus);
  const setAgentSocialActivity = useCommandStore((s) => s.setAgentSocialActivity);
  const togglePauseAgent = useCommandStore((s) => s.togglePauseAgent);

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      <div className="border-b border-[#243044] pb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs font-mono text-[#94A3B8]">ORGANIZATIONAL DIRECTORY</div>
          <h1 className="text-2xl font-bold text-white mt-1">Delapan Karyawan AI</h1>
        </div>
        <div className="text-xs text-[#94A3B8]">
          Hierarki: CEO Bayu Rizki Maulana → COO NADIA (Komandan Tunggal Seluruh 7 Agen AI)
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {AGENT_ORDER.map((id) => {
          const p = AGENT_PROFILES[id];
          const st = agentStates[id];
          return (
            <div key={id} className="rounded-xl border border-[#243044] bg-[#0F172A] p-4 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center font-display font-bold text-sm text-white shrink-0"
                      style={{ backgroundColor: p.accentColor }}
                    >
                      {p.name.slice(0, 2)}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">{p.name}</h3>
                      <div className="text-[11px] font-mono text-[#94A3B8]">{p.employeeCode}</div>
                    </div>
                  </div>
                  <span className="font-mono text-[11px] font-semibold" style={{ color: STATUS_COLORS[st.status] }}>
                    {st.status}
                  </span>
                </div>

                <div>
                  <div className="text-xs font-medium text-[#F8FAFC]">{p.title}</div>
                  <div className="text-[11px] text-[#94A3B8] mt-0.5">
                    {p.department} · {p.roomName}
                  </div>
                </div>

                <p className="text-xs text-[#94A3B8] leading-relaxed">{p.personality}</p>

                <div className="text-[11px] text-[#CBD5E1]">
                  <span className="text-[#64748B]">Pelaporan:</span> {p.reportsTo}
                </div>

                {settings.mode === 'DEMO' && (
                  <div>
                    <label className="block text-[11px] text-[#64748B] mb-1">Status Simulasi</label>
                    <select
                      value={st.status}
                      onChange={(e) => setAgentStatus(id, e.target.value as AgentStatus)}
                      className="w-full rounded border border-[#243044] bg-[#111827] px-2 py-1 text-xs text-white"
                    >
                      {STATUS_OPTS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] text-[#64748B] mb-1">Lokasi &amp; Aktivitas 3D</label>
                  <select
                    value={st.socialActivity ?? 'DESK'}
                    onChange={(e) => setAgentSocialActivity(id, e.target.value as SocialActivityType)}
                    className="w-full rounded border border-[#243044] bg-[#111827] px-2 py-1 text-xs text-[#FCD34D]"
                  >
                    {SOCIAL_OPTS.map((opt) => (
                      <option key={opt.value} value={opt.value} className="text-white">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-[#243044] flex items-center gap-2 text-xs">
                <button
                  onClick={() => {
                    setActiveSection('virtual-office');
                    selectEmployeeIn3D(id, true);
                  }}
                  className="flex-1 rounded-lg bg-[#111827] border border-[#243044] hover:border-[#6366F1] py-1.5 px-2 text-[#F8FAFC] flex items-center justify-center gap-1"
                  title="Buka tampilan 3D & kustomisasi karakter"
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>3D &amp; Kustom</span>
                </button>
                <button
                  onClick={() => openDirectConversation(id)}
                  className="flex-1 rounded-lg bg-[#6366F1] hover:bg-[#5558E6] py-1.5 px-2 text-white flex items-center justify-center gap-1"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Chat</span>
                </button>
                <button
                  onClick={() => togglePauseAgent(id)}
                  className="rounded-lg border border-[#243044] bg-[#111827] p-1.5 text-[#CBD5E1] hover:text-white"
                  title={st.isPaused ? 'Resume Agent' : 'Pause Agent'}
                >
                  {st.isPaused ? <Play className="w-3.5 h-3.5 text-[#22C55E]" /> : <Pause className="w-3.5 h-3.5 text-[#F59E0B]" />}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const ProjectsView: React.FC = () => {
  const projects = useCommandStore((s) => s.projects);
  const tasks = useCommandStore((s) => s.tasks);

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      <div className="border-b border-[#243044] pb-4">
        <div className="text-xs font-mono text-[#94A3B8]">STRATEGIC PORTFOLIO</div>
        <h1 className="text-2xl font-bold text-white mt-1">Proyek Perusahaan</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {projects.map((prj) => {
          const prjTasks = tasks.filter((t) => t.projectId === prj.id);
          return (
            <div key={prj.id} className="rounded-xl border border-[#243044] bg-[#0F172A] p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-mono text-[#94A3B8]">
                    {prj.id} · Lead: {prj.leadAgent} · {prj.priority}
                  </div>
                  <h2 className="text-base font-bold text-white mt-1">{prj.title}</h2>
                </div>
                <span className="font-mono text-xs text-[#6366F1]">{prj.status}</span>
              </div>

              <p className="text-xs text-[#94A3B8] leading-relaxed">{prj.description}</p>

              <div>
                <div className="flex justify-between text-xs font-mono tabular-nums text-[#CBD5E1] mb-1">
                  <span>Progres Portofolio</span>
                  <span>{prj.progress}%</span>
                </div>
                <div className="w-full h-2 rounded bg-[#1E293B] overflow-hidden">
                  <div className="h-full bg-[#6366F1]" style={{ width: `${prj.progress}%` }} />
                </div>
              </div>

              <div className="pt-3 border-t border-[#243044] flex flex-wrap items-center justify-between gap-2 text-xs text-[#94A3B8] tabular-nums">
                <span>Tim: {prj.involvedAgents.join(', ')}</span>
                <span className="font-mono">
                  Anggaran: ${prj.spentUsd} / ${prj.budgetUsd} · {prjTasks.length} tugas
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
