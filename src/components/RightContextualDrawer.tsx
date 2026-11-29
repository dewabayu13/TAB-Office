import React, { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  MessageSquare,
  Palette,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Settings,
  X,
} from 'lucide-react';
import { AGENT_ORDER, AGENT_PROFILES } from '../data/employees';
import { OFFICE_ROOMS } from '../data/rooms';
import { STATUS_COLORS } from '../office3d/indicators/buildIndicators';
import { getProviderLabel } from '../services/ai/adapters';
import { useCommandStore } from '../stores/useCommandStore';
import {
  AgentStatus,
  ApprovalDecisionType,
  GlassesStyle,
  HairStyle,
  SocialActivityType,
  TaskPriority,
} from '../types/domain';

const HAIR_STYLE_OPTS: { value: HairStyle; label: string }[] = [
  { value: 'long-sleek', label: 'Panjang Lurus' },
  { value: 'bob-elegant', label: 'Bob Elegan' },
  { value: 'high-bun', label: 'Sanggul Modern' },
  { value: 'wavy-part', label: 'Bergelombang' },
  { value: 'modern-creative', label: 'Asimetris Kreatif' },
  { value: 'short-tech', label: 'Short Tech Quiff' },
  { value: 'executive-sweep', label: 'Executive Sweep' },
  { value: 'formal-side', label: 'Belah Samping Formal' },
  { value: 'intellectual-glasses', label: 'Klasik Akademik' },
  { value: 'dark-crop', label: 'Crop Rapi' },
];

const SKIN_SWATCHES = ['#F0C7AA', '#EAC09E', '#D9A785', '#C89474', '#9E6E52'];
const HAIR_SWATCHES = ['#121318', '#2A2520', '#4A2E1B', '#6B3E26', '#94A3B8', '#3B1E3E'];
const OUTFIT_SWATCHES = ['#1E293B', '#241B35', '#112A24', '#292218', '#2D1A2B', '#1B191E', '#1E3A5F'];
const ACCENT_SWATCHES = ['#8B5CF6', '#3B82F6', '#10B981', '#F59E0B', '#06B6D4', '#EC4899', '#F97316', '#EF4444'];
const PANTS_SWATCHES = ['#151821', '#1E2430', '#231F20', '#1A2421', '#2B241E'];

const SOCIAL_OPTS: { value: SocialActivityType; label: string }[] = [
  { value: 'DESK', label: 'Meja Kerja (Fokus)' },
  { value: 'COFFEE', label: 'Tempat Ngopi (Coffee Bar)' },
  { value: 'MISSION_BOARD', label: 'Lihat Mission Board' },
  { value: 'SOFA_CHAT', label: 'Ngobrol di Sofa Lounge' },
  { value: 'MEETING', label: 'Diskusi di Ruang Rapat' },
  { value: 'CORRIDOR_CHAT', label: 'Interaksi Sosial Koridor' },
];

const ALL_STATUSES: AgentStatus[] = [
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

export const RightContextualDrawer: React.FC = () => {
  const rightDrawer = useCommandStore((s) => s.rightDrawer);
  const agentStates = useCommandStore((s) => s.agentStates);
  const agentCustomizations = useCommandStore((s) => s.agentCustomizations);
  const tasks = useCommandStore((s) => s.tasks);
  const reports = useCommandStore((s) => s.reports);
  const approvals = useCommandStore((s) => s.approvals);
  const activities = useCommandStore((s) => s.activities);
  const settings = useCommandStore((s) => s.settings);

  const closeRightDrawer = useCommandStore((s) => s.closeRightDrawer);
  const selectEmployeeIn3D = useCommandStore((s) => s.selectEmployeeIn3D);
  const setAgentStatus = useCommandStore((s) => s.setAgentStatus);
  const setAgentSocialActivity = useCommandStore((s) => s.setAgentSocialActivity);
  const togglePauseAgent = useCommandStore((s) => s.togglePauseAgent);
  const updateAgentCustomization = useCommandStore((s) => s.updateAgentCustomization);
  const resetAgentCustomization = useCommandStore((s) => s.resetAgentCustomization);
  const openDirectConversation = useCommandStore((s) => s.openDirectConversation);
  const createTask = useCommandStore((s) => s.createTask);
  const setActiveSection = useCommandStore((s) => s.setActiveSection);
  const openReportDrawer = useCommandStore((s) => s.openReportDrawer);
  const openApprovalDrawer = useCommandStore((s) => s.openApprovalDrawer);
  const resolveApproval = useCommandStore((s) => s.resolveApproval);
  const addReportComment = useCommandStore((s) => s.addReportComment);
  const updateReportReviewStatus = useCommandStore((s) => s.updateReportReviewStatus);

  const [assignFormOpen, setAssignFormOpen] = useState(false);
  const [customizerOpen, setCustomizerOpen] = useState(true);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('NORMAL');
  const [ceoNote, setCeoNote] = useState('');
  const [reportComment, setReportComment] = useState('');

  if (!rightDrawer) return null;

  return (
    <aside className="fixed inset-y-14 right-0 z-30 w-full sm:w-96 border-l border-[#243044] bg-[#0F172A] flex flex-col shadow-2xl">
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#243044] flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#F8FAFC] uppercase tracking-wider">
          {rightDrawer.type === 'employee'
            ? 'Profil & Aktivitas AI'
            : rightDrawer.type === 'room'
              ? 'Detail Ruangan Kantor'
              : rightDrawer.type === 'report'
                ? 'Inspeksi Laporan'
                : rightDrawer.type === 'approval'
                  ? 'Permintaan Keputusan CEO'
                  : 'Detail Tugas'}
        </span>
        <button
          onClick={closeRightDrawer}
          className="p-1 rounded-md text-[#94A3B8] hover:text-white hover:bg-[#1E293B]"
          aria-label="Tutup Panel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
        {rightDrawer.type === 'employee' && (() => {
          const id = rightDrawer.agentId;
          const profile = AGENT_PROFILES[id];
          const runtime = agentStates[id];
          const currentTask = tasks.find((t) => t.id === runtime.currentTaskId);
          const agentTasks = tasks.filter((t) => t.assignedAgent === id);
          const agentReports = reports.filter((r) => r.author === id || r.compiledFrom?.includes(id));
          const agentApprovals = approvals.filter(
            (a) => (a.requestingAgent === id || a.escalatedFrom === id) && a.status === 'PENDING'
          );
          const agentLogs = activities.filter((a) => a.agentId === id).slice(0, 6);

          return (
            <>
              {/* Identity Header */}
              <div className="flex items-start gap-3">
                <div
                  className="w-11 h-11 rounded-lg flex items-center justify-center font-display font-bold text-sm text-white shrink-0"
                  style={{ backgroundColor: profile.accentColor }}
                >
                  {profile.name.slice(0, 2)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-white">{profile.name}</h3>
                    <span className="font-mono text-[11px] text-[#94A3B8]">{profile.employeeCode}</span>
                  </div>
                  <p className="text-xs text-[#CBD5E1]">{profile.title}</p>
                  <p className="text-[11px] text-[#94A3B8] mt-0.5">
                    {profile.department} · {profile.roomName}
                  </p>
                </div>
              </div>

              {/* Status & Demo Manual Control */}
              <div className="pt-3 border-t border-[#243044] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[#94A3B8]">Status Operasional</span>
                  <span className="font-mono font-semibold" style={{ color: STATUS_COLORS[runtime.status] }}>
                    {runtime.status}
                  </span>
                </div>

                {settings.mode === 'DEMO' && (
                  <div>
                    <label className="block text-[11px] text-[#94A3B8] mb-1">
                      Kontrol Status Manual (Simulasi 3D)
                    </label>
                    <select
                      value={runtime.status}
                      onChange={(e) => setAgentStatus(id, e.target.value as AgentStatus)}
                      className="w-full rounded-lg border border-[#243044] bg-[#111827] px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#6366F1]"
                    >
                      {ALL_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] text-[#94A3B8] mb-1">
                    Aktivitas &amp; Lokasi Kantor 3D
                  </label>
                  <select
                    value={runtime.socialActivity ?? 'DESK'}
                    onChange={(e) => setAgentSocialActivity(id, e.target.value as SocialActivityType)}
                    className="w-full rounded-lg border border-[#243044] bg-[#111827] px-2.5 py-1.5 text-xs text-[#FCD34D] focus:outline-none focus:border-[#F59E0B]"
                  >
                    {SOCIAL_OPTS.map((opt) => (
                      <option key={opt.value} value={opt.value} className="text-white">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#94A3B8] pt-1">
                  <span>Provider: {getProviderLabel(runtime.provider)}</span>
                  <span className="font-mono">{runtime.model}</span>
                </div>
              </div>

              {/* Primary Action Buttons */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => openDirectConversation(id)}
                  className="flex items-center justify-center gap-1.5 rounded-lg bg-[#6366F1] hover:bg-[#5558E6] text-white py-2 px-3 font-medium transition-colors"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Start Conversation</span>
                </button>
                <button
                  onClick={() => setAssignFormOpen((v) => !v)}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-[#243044] bg-[#111827] hover:border-[#6366F1] text-[#F8FAFC] py-2 px-3 font-medium transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Assign Task</span>
                </button>
                <button
                  onClick={() => setActiveSection('reports')}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-[#243044] bg-[#111827] hover:text-white text-[#CBD5E1] py-1.5 px-2.5"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>View Reports ({agentReports.length})</span>
                </button>
                <button
                  onClick={() => setActiveSection('analytics')}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-[#243044] bg-[#111827] hover:text-white text-[#CBD5E1] py-1.5 px-2.5"
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>View Activity</span>
                </button>
                <button
                  onClick={() => setActiveSection('integrations')}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-[#243044] bg-[#111827] hover:text-white text-[#CBD5E1] py-1.5 px-2.5"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>Change Settings</span>
                </button>
                <button
                  onClick={() => togglePauseAgent(id)}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-[#243044] bg-[#111827] hover:text-white text-[#CBD5E1] py-1.5 px-2.5"
                >
                  {runtime.isPaused ? <Play className="w-3.5 h-3.5 text-[#22C55E]" /> : <Pause className="w-3.5 h-3.5 text-[#F59E0B]" />}
                  <span>{runtime.isPaused ? 'Resume Agent' : 'Pause Agent'}</span>
                </button>
              </div>

              {/* Inline Assign Task Form */}
              {assignFormOpen && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!taskTitle.trim()) return;
                    createTask({
                      title: taskTitle.trim(),
                      description: taskDesc.trim() || taskTitle.trim(),
                      assignedAgent: id,
                      priority: taskPriority,
                      deadline: '2026-12-07',
                    });
                    setTaskTitle('');
                    setTaskDesc('');
                    setAssignFormOpen(false);
                  }}
                  className="rounded-lg border border-[#243044] bg-[#111827] p-3 space-y-2.5"
                >
                  <div className="font-semibold text-white">Berikan Tugas Baru ke {id}</div>
                  <input
                    type="text"
                    required
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    placeholder="Judul tugas..."
                    className="w-full rounded border border-[#243044] bg-[#080C14] px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#6366F1]"
                  />
                  <textarea
                    rows={2}
                    value={taskDesc}
                    onChange={(e) => setTaskDesc(e.target.value)}
                    placeholder="Objektif & detail tugas..."
                    className="w-full rounded border border-[#243044] bg-[#080C14] px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#6366F1]"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={taskPriority}
                      onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                      className="rounded border border-[#243044] bg-[#080C14] px-2 py-1 text-xs text-white"
                    >
                      <option value="LOW">LOW</option>
                      <option value="NORMAL">NORMAL</option>
                      <option value="HIGH">HIGH</option>
                      <option value="URGENT">URGENT</option>
                      <option value="CRITICAL">CRITICAL</option>
                    </select>
                    <button type="submit" className="rounded bg-[#6366F1] px-3 py-1 text-xs font-medium text-white">
                      Kirim Tugas
                    </button>
                  </div>
                </form>
              )}

              {/* Live 3D Character Customizer */}
              {(() => {
                const app = agentCustomizations[id] ?? profile.appearance;
                return (
                  <div className="pt-3 border-t border-[#243044] space-y-2.5">
                    <button
                      type="button"
                      onClick={() => setCustomizerOpen((v) => !v)}
                      className="w-full flex items-center justify-between font-semibold text-[#F8FAFC] hover:text-white"
                    >
                      <span className="flex items-center gap-1.5">
                        <Palette className="w-3.5 h-3.5 text-[#6366F1]" />
                        <span>Kustomisasi Visual 3D</span>
                      </span>
                      {customizerOpen ? <ChevronUp className="w-3.5 h-3.5 text-[#94A3B8]" /> : <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8]" />}
                    </button>

                    {customizerOpen && (
                      <div className="rounded-lg border border-[#243044] bg-[#111827] p-3 space-y-3 text-[11px]">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[#94A3B8] mb-1">Gaya Rambut</label>
                            <select
                              value={app.hairStyle}
                              onChange={(e) => updateAgentCustomization(id, { hairStyle: e.target.value as HairStyle })}
                              className="w-full rounded border border-[#243044] bg-[#080C14] px-2 py-1 text-xs text-white"
                            >
                              {HAIR_STYLE_OPTS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[#94A3B8] mb-1">Kacamata</label>
                            <select
                              value={app.glassesStyle}
                              onChange={(e) => updateAgentCustomization(id, { glassesStyle: e.target.value as GlassesStyle })}
                              className="w-full rounded border border-[#243044] bg-[#080C14] px-2 py-1 text-xs text-white"
                            >
                              <option value="none">Tanpa Kacamata</option>
                              <option value="classic">Klasik Bulat</option>
                              <option value="visor">Tech Visor</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <div className="text-[#94A3B8] mb-1">Warna Kulit &amp; Rambut</div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1">
                              {SKIN_SWATCHES.map((col) => (
                                <button
                                  key={col}
                                  type="button"
                                  onClick={() => updateAgentCustomization(id, { skinTone: col })}
                                  className={`w-4 h-4 rounded-sm border ${app.skinTone === col ? 'border-white scale-110' : 'border-[#243044]'}`}
                                  style={{ backgroundColor: col }}
                                  title={`Kulit ${col}`}
                                />
                              ))}
                            </div>
                            <div className="flex items-center gap-1">
                              {HAIR_SWATCHES.map((col) => (
                                <button
                                  key={col}
                                  type="button"
                                  onClick={() => updateAgentCustomization(id, { hairColor: col })}
                                  className={`w-4 h-4 rounded-sm border ${app.hairColor === col ? 'border-white scale-110' : 'border-[#243044]'}`}
                                  style={{ backgroundColor: col }}
                                  title={`Rambut ${col}`}
                                />
                              ))}
                            </div>
                          </div>
                        </div>

                        <div>
                          <div className="text-[#94A3B8] mb-1">Warna Blazer &amp; Aksen Dasi</div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1">
                              {OUTFIT_SWATCHES.map((col) => (
                                <button
                                  key={col}
                                  type="button"
                                  onClick={() => updateAgentCustomization(id, { outfitPrimary: col })}
                                  className={`w-4 h-4 rounded-sm border ${app.outfitPrimary === col ? 'border-white scale-110' : 'border-[#243044]'}`}
                                  style={{ backgroundColor: col }}
                                  title={`Blazer ${col}`}
                                />
                              ))}
                            </div>
                            <input
                              type="color"
                              value={app.outfitPrimary}
                              onChange={(e) => updateAgentCustomization(id, { outfitPrimary: e.target.value })}
                              className="w-5 h-5 rounded border border-[#243044] bg-transparent cursor-pointer"
                              title="Pilih warna blazer kustom"
                            />
                          </div>
                          <div className="flex items-center justify-between gap-2 mt-1.5">
                            <div className="flex items-center gap-1">
                              {ACCENT_SWATCHES.map((col) => (
                                <button
                                  key={col}
                                  type="button"
                                  onClick={() => updateAgentCustomization(id, { outfitSecondary: col })}
                                  className={`w-4 h-4 rounded-sm border ${app.outfitSecondary === col ? 'border-white scale-110' : 'border-[#243044]'}`}
                                  style={{ backgroundColor: col }}
                                  title={`Aksen ${col}`}
                                />
                              ))}
                            </div>
                            <input
                              type="color"
                              value={app.outfitSecondary}
                              onChange={(e) => updateAgentCustomization(id, { outfitSecondary: e.target.value })}
                              className="w-5 h-5 rounded border border-[#243044] bg-transparent cursor-pointer"
                              title="Pilih warna dasi/aksen kustom"
                            />
                          </div>
                        </div>

                        <div>
                          <div className="text-[#94A3B8] mb-1">Warna Celana</div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1">
                              {PANTS_SWATCHES.map((col) => (
                                <button
                                  key={col}
                                  type="button"
                                  onClick={() => updateAgentCustomization(id, { pantsColor: col })}
                                  className={`w-4 h-4 rounded-sm border ${app.pantsColor === col ? 'border-white scale-110' : 'border-[#243044]'}`}
                                  style={{ backgroundColor: col }}
                                  title={`Celana ${col}`}
                                />
                              ))}
                            </div>
                            <label className="inline-flex items-center gap-1.5 text-[#CBD5E1] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={app.hasHeadset}
                                onChange={(e) => updateAgentCustomization(id, { hasHeadset: e.target.checked })}
                                className="accent-[#6366F1]"
                              />
                              <span>Headset Kom</span>
                            </label>
                          </div>
                        </div>

                        <div className="flex justify-end pt-1 border-t border-[#243044]">
                          <button
                            type="button"
                            onClick={() => resetAgentCustomization(id)}
                            className="inline-flex items-center gap-1 text-[11px] text-[#94A3B8] hover:text-white"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Reset Default</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Current Task */}
              <div className="pt-3 border-t border-[#243044] space-y-1.5">
                <div className="font-semibold text-[#F8FAFC]">Tugas Aktif</div>
                {currentTask ? (
                  <div className="rounded-lg border border-[#243044] bg-[#111827] p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
                      <span className="font-mono">{currentTask.id}</span>
                      <span>{currentTask.priority}</span>
                    </div>
                    <div className="font-medium text-white">{currentTask.title}</div>
                    <div className="w-full h-1.5 rounded bg-[#1E293B] overflow-hidden">
                      <div
                        className="h-full transition-all"
                        style={{ width: `${currentTask.progress}%`, backgroundColor: profile.accentColor }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] font-mono tabular-nums text-[#94A3B8]">
                      <span>{currentTask.status}</span>
                      <span>{currentTask.progress}%</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-[#94A3B8]">Tidak ada tugas aktif.</p>
                )}
              </div>

              {/* Pending Approvals & Reports */}
              {(agentApprovals.length > 0 || agentReports.length > 0) && (
                <div className="pt-3 border-t border-[#243044] space-y-2">
                  {agentApprovals.map((ap) => (
                    <button
                      key={ap.id}
                      onClick={() => openApprovalDrawer(ap.id)}
                      className="w-full text-left rounded-lg border border-[#F59E0B]/40 bg-[#111827] p-2.5 hover:border-[#F59E0B]"
                    >
                      <div className="text-[11px] font-mono text-[#F59E0B]">MENUNGGU PERSETUJUAN · {ap.id}</div>
                      <div className="text-xs font-medium text-white mt-0.5">{ap.title}</div>
                    </button>
                  ))}
                  {agentReports.map((rp) => (
                    <button
                      key={rp.id}
                      onClick={() => openReportDrawer(rp.id)}
                      className="w-full text-left rounded-lg border border-[#243044] bg-[#111827] p-2.5 hover:border-[#38BDF8]"
                    >
                      <div className="text-[11px] font-mono text-[#38BDF8]">
                        {rp.category} · {rp.id}
                      </div>
                      <div className="text-xs font-medium text-white mt-0.5">{rp.title}</div>
                    </button>
                  ))}
                </div>
              )}

              {/* Performance Metrics */}
              <div className="pt-3 border-t border-[#243044]">
                <div className="font-semibold text-[#F8FAFC] mb-2">Metrik Operasional</div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded border border-[#243044] bg-[#111827] p-2">
                    <div className="text-[#94A3B8]">Tugas Selesai</div>
                    <div className="font-mono text-sm font-semibold text-white tabular-nums mt-0.5">
                      {runtime.metrics.tasksCompleted}
                    </div>
                  </div>
                  <div className="rounded border border-[#243044] bg-[#111827] p-2">
                    <div className="text-[#94A3B8]">Skor Kualitas</div>
                    <div className="font-mono text-sm font-semibold text-[#22C55E] tabular-nums mt-0.5">
                      {runtime.metrics.avgQualityScore}/100
                    </div>
                  </div>
                  <div className="rounded border border-[#243044] bg-[#111827] p-2">
                    <div className="text-[#94A3B8]">Token Simulasi</div>
                    <div className="font-mono text-sm font-semibold text-white tabular-nums mt-0.5">
                      {runtime.metrics.tokensUsed.toLocaleString('id-ID')}
                    </div>
                  </div>
                  <div className="rounded border border-[#243044] bg-[#111827] p-2">
                    <div className="text-[#94A3B8]">Estimasi Biaya</div>
                    <div className="font-mono text-sm font-semibold text-white tabular-nums mt-0.5">
                      ${runtime.metrics.estimatedCostUsd.toFixed(2)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Behavioral Guideline & History */}
              <div className="pt-3 border-t border-[#243044] space-y-2">
                <div className="font-semibold text-[#F8FAFC]">Instruksi Perilaku</div>
                <p className="text-[#94A3B8] leading-relaxed">{profile.behaviorRule}</p>
                <div className="font-semibold text-[#F8FAFC] pt-2">Riwayat Tugas ({agentTasks.length})</div>
                <div className="space-y-1">
                  {agentTasks.slice(0, 4).map((t) => (
                    <div key={t.id} className="flex items-center justify-between text-[11px] py-1 border-b border-[#243044]/50">
                      <span className="text-[#CBD5E1] truncate pr-2">{t.title}</span>
                      <span className="font-mono text-[#94A3B8] shrink-0">{t.status}</span>
                    </div>
                  ))}
                </div>
                <div className="font-semibold text-[#F8FAFC] pt-2">Log Aktivitas Terbaru</div>
                <div className="space-y-1.5">
                  {agentLogs.map((l) => (
                    <div key={l.id} className="text-[11px] text-[#94A3B8]">
                      <span className="font-mono text-[#64748B]">
                        {new Date(l.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                      </span>{' '}
                      · {l.message}
                    </div>
                  ))}
                </div>
              </div>
            </>
          );
        })()}

        {rightDrawer.type === 'room' && (() => {
          const room = OFFICE_ROOMS[rightDrawer.roomId];
          const activeVisitors =
            room.id === 'room-05-meeting'
              ? AGENT_ORDER.filter((agId) => agentStates[agId].socialActivity === 'MEETING')
              : room.id === 'room-06-lobby-coffee'
                ? AGENT_ORDER.filter((agId) => {
                    const act = agentStates[agId].socialActivity;
                    return act === 'COFFEE' || act === 'MISSION_BOARD' || act === 'SOFA_CHAT';
                  })
                : room.occupants;

          return (
            <>
              <div>
                <div className="font-mono text-[11px]" style={{ color: room.accentColor }}>
                  {room.code}
                </div>
                <h3 className="text-base font-bold text-white mt-0.5">{room.name}</h3>
                <p className="text-[#94A3B8] mt-1 leading-relaxed">{room.description}</p>
              </div>
              <div className="pt-3 border-t border-[#243044] space-y-2">
                <div className="font-semibold text-[#F8FAFC]">
                  {room.occupants.length > 0 ? 'Penghuni Ruangan' : 'Aktivitas Karyawan Saat Ini'}
                </div>
                {activeVisitors.length === 0 ? (
                  <p className="text-[#94A3B8]">Belum ada karyawan di area bersama ini saat ini.</p>
                ) : (
                  activeVisitors.map((agId) => {
                    const p = AGENT_PROFILES[agId];
                    const st = agentStates[agId];
                    return (
                      <button
                        key={agId}
                        onClick={() => selectEmployeeIn3D(agId, true)}
                        className="w-full text-left rounded-lg border border-[#243044] bg-[#111827] p-3 hover:border-[#6366F1] flex items-center justify-between"
                      >
                        <div>
                          <div className="font-semibold text-white">{p.name}</div>
                          <div className="text-[11px] text-[#94A3B8]">
                            {SOCIAL_OPTS.find((o) => o.value === (st.socialActivity ?? 'DESK'))?.label ?? p.title}
                          </div>
                        </div>
                        <span className="font-mono text-[11px]" style={{ color: STATUS_COLORS[st.status] }}>
                          {st.status}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
              <div className="pt-3 border-t border-[#243044]">
                <div className="font-semibold text-[#F8FAFC] mb-1">Palet & Tema Ruang</div>
                <p className="text-[#94A3B8]">{room.dominantColors}</p>
              </div>
            </>
          );
        })()}

        {rightDrawer.type === 'report' && (() => {
          const rpt = reports.find((r) => r.id === rightDrawer.reportId);
          if (!rpt) return <p className="text-[#94A3B8]">Laporan tidak ditemukan.</p>;
          return (
            <>
              <div>
                <div className="font-mono text-[11px] text-[#38BDF8]">
                  {rpt.id} · {rpt.category} · {rpt.version}
                </div>
                <h3 className="text-base font-bold text-white mt-1">{rpt.title}</h3>
                <div className="text-[11px] text-[#94A3B8] mt-1">
                  Disampaikan oleh: {rpt.author}
                  {rpt.compiledFrom && rpt.compiledFrom.length > 0 ? ` (Koordinasi: ${rpt.compiledFrom.join(', ')})` : ''} · Status: {rpt.reviewStatus}
                </div>
              </div>

              <div className="pt-3 border-t border-[#243044] space-y-2">
                <div className="font-semibold text-white">Ringkasan Eksekutif</div>
                <p className="text-[#CBD5E1] leading-relaxed">{rpt.executiveSummary}</p>
              </div>

              <div className="pt-3 border-t border-[#243044] space-y-1.5">
                <div className="font-semibold text-white">Temuan Utama</div>
                <ul className="list-disc pl-4 space-y-1 text-[#CBD5E1]">
                  {rpt.findings.map((f, idx) => (
                    <li key={idx}>{f}</li>
                  ))}
                </ul>
              </div>

              <div className="pt-3 border-t border-[#243044] space-y-1.5">
                <div className="font-semibold text-white">Rekomendasi</div>
                <ul className="list-disc pl-4 space-y-1 text-[#CBD5E1]">
                  {rpt.recommendations.map((rec, idx) => (
                    <li key={idx}>{rec}</li>
                  ))}
                </ul>
              </div>

              <div className="pt-3 border-t border-[#243044] flex gap-2">
                <button
                  onClick={() => updateReportReviewStatus(rpt.id, 'CEO_APPROVED')}
                  className="flex-1 rounded-lg bg-[#22C55E] hover:bg-[#16A34A] text-white py-2 font-medium flex items-center justify-center gap-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Setujui Laporan</span>
                </button>
                <button
                  onClick={() => updateReportReviewStatus(rpt.id, 'REVISION_REQUESTED')}
                  className="flex-1 rounded-lg border border-[#F59E0B] text-[#F59E0B] hover:bg-[#F59E0B]/10 py-2 font-medium"
                >
                  Minta Revisi
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!reportComment.trim()) return;
                  addReportComment(rpt.id, reportComment.trim());
                  setReportComment('');
                }}
                className="pt-3 border-t border-[#243044] space-y-2"
              >
                <input
                  type="text"
                  value={reportComment}
                  onChange={(e) => setReportComment(e.target.value)}
                  placeholder="Tambah catatan CEO..."
                  className="w-full rounded-lg border border-[#243044] bg-[#111827] px-3 py-1.5 text-xs text-white"
                />
                <button type="submit" className="w-full rounded-lg border border-[#243044] bg-[#111827] py-1.5 text-xs text-[#CBD5E1] hover:text-white">
                  Simpan Komentar
                </button>
              </form>
            </>
          );
        })()}

        {rightDrawer.type === 'approval' && (() => {
          const ap = approvals.find((a) => a.id === rightDrawer.approvalId);
          if (!ap) return <p className="text-[#94A3B8]">Permintaan persetujuan tidak ditemukan.</p>;
          const decide = (decision: ApprovalDecisionType) => {
            resolveApproval(ap.id, decision, ceoNote);
            setCeoNote('');
          };
          return (
            <>
              <div>
                <div className="font-mono text-[11px] text-[#F59E0B]">
                  {ap.id} · Risiko: {ap.riskAssessment}
                  {typeof ap.budgetImpactUsd === 'number' ? ` · Biaya: $${ap.budgetImpactUsd.toFixed(2)}` : ''} · Eskalasi: {ap.requestingAgent}
                  {ap.escalatedFrom ? ` (dari ${ap.escalatedFrom})` : ''}
                </div>
                <h3 className="text-base font-bold text-white mt-1">{ap.title}</h3>
                <p className="text-[#CBD5E1] mt-2 leading-relaxed">{ap.decisionRequired}</p>
              </div>

              {ap.policyRulesMatched && ap.policyRulesMatched.length > 0 && (
                <div className="pt-3 border-t border-[#243044] space-y-1.5">
                  <div className="font-semibold text-white">Evaluasi Aturan Conditional Layer</div>
                  <div className="flex flex-wrap gap-1.5">
                    {ap.policyRulesMatched.map((rule, idx) => (
                      <span
                        key={idx}
                        className="rounded border border-[#243044] bg-[#111827] px-2 py-0.5 text-[11px] font-mono text-[#CBD5E1]"
                      >
                        {rule}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-[#243044] space-y-1.5">
                <div className="font-semibold text-white">Latar Belakang & Dampak</div>
                <p className="text-[#94A3B8]">{ap.background}</p>
                <p className="text-[#CBD5E1]">Dampak: {ap.estimatedImpact}</p>
              </div>

              <div className="pt-3 border-t border-[#243044] space-y-1.5">
                <div className="font-semibold text-white">Opsi Rekomendasi</div>
                <div className="rounded-lg border border-[#6366F1]/40 bg-[#111827] p-2.5 text-[#F8FAFC]">
                  {ap.recommendedOption}
                </div>
              </div>

              {ap.status === 'PENDING' ? (
                <div className="pt-3 border-t border-[#243044] space-y-2.5">
                  <textarea
                    rows={2}
                    value={ceoNote}
                    onChange={(e) => setCeoNote(e.target.value)}
                    placeholder="Catatan keputusan CEO (opsional, dicatat di Audit Log)..."
                    className="w-full rounded-lg border border-[#243044] bg-[#111827] px-3 py-2 text-xs text-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => decide('APPROVED')}
                      className="rounded-lg bg-[#22C55E] hover:bg-[#16A34A] text-white py-2 font-medium"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => decide('REJECTED')}
                      className="rounded-lg bg-[#EF4444] hover:bg-[#DC2626] text-white py-2 font-medium"
                    >
                      Reject
                    </button>
                    <button
                      onClick={() => decide('REVISION_REQUESTED')}
                      className="rounded-lg border border-[#F59E0B] text-[#F59E0B] py-1.5 font-medium"
                    >
                      Request Revision
                    </button>
                    <button
                      onClick={() => decide('EXPLANATION_REQUESTED')}
                      className="rounded-lg border border-[#243044] bg-[#111827] text-[#CBD5E1] py-1.5"
                    >
                      Ask Explanation
                    </button>
                    <button
                      onClick={() => decide('DELEGATED')}
                      className="rounded-lg border border-[#243044] bg-[#111827] text-[#CBD5E1] py-1.5"
                    >
                      Delegate
                    </button>
                    <button
                      onClick={() => decide('POSTPONED')}
                      className="rounded-lg border border-[#243044] bg-[#111827] text-[#CBD5E1] py-1.5"
                    >
                      Postpone
                    </button>
                  </div>
                </div>
              ) : ap.status === 'NADIA_HANDLED' ? (
                <div className="rounded-lg border border-[#8B5CF6]/50 bg-[#111827] p-3">
                  <div className="font-semibold text-[#A78BFA]">Ditangani Mandiri oleh NADIA</div>
                  {ap.ceoNote && <p className="text-[#CBD5E1] mt-1">{ap.ceoNote}</p>}
                </div>
              ) : (
                <div className="rounded-lg border border-[#243044] bg-[#111827] p-3">
                  <div className="font-semibold text-[#22C55E]">Keputusan Tercatat: {ap.status}</div>
                  {ap.ceoNote && <p className="text-[#94A3B8] mt-1">{ap.ceoNote}</p>}
                </div>
              )}
            </>
          );
        })()}
      </div>
    </aside>
  );
};
