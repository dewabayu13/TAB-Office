import React, { useState } from 'react';
import { Calendar, Columns3, Plus, RotateCw, Table2 } from 'lucide-react';
import { AGENT_ORDER, AGENT_PROFILES } from '../data/employees';
import { useCommandStore } from '../stores/useCommandStore';
import { AgentId, TaskLifecycleStatus, TaskPriority } from '../types/domain';

const KANBAN_GROUPS: { title: string; statuses: TaskLifecycleStatus[] }[] = [
  { title: 'Planning & Assigned', statuses: ['CREATED', 'PLANNING', 'ASSIGNED'] },
  { title: 'In Progress', statuses: ['IN_PROGRESS', 'BLOCKED'] },
  { title: 'Review & Approval', statuses: ['UNDER_REVIEW', 'REVISION_REQUIRED', 'WAITING_APPROVAL'] },
  { title: 'Completed / Closed', statuses: ['COMPLETED', 'FAILED', 'CANCELLED'] },
];

const ALL_TASK_STATUSES: TaskLifecycleStatus[] = [
  'CREATED',
  'PLANNING',
  'ASSIGNED',
  'IN_PROGRESS',
  'BLOCKED',
  'UNDER_REVIEW',
  'REVISION_REQUIRED',
  'WAITING_APPROVAL',
  'COMPLETED',
  'FAILED',
  'CANCELLED',
];

export const TaskManagementView: React.FC = () => {
  const tasks = useCommandStore((s) => s.tasks);
  const createTask = useCommandStore((s) => s.createTask);
  const updateTaskStatus = useCommandStore((s) => s.updateTaskStatus);
  const retryTask = useCommandStore((s) => s.retryTask);

  const [viewMode, setViewMode] = useState<'kanban' | 'table' | 'timeline'>('kanban');
  const [filterAgent, setFilterAgent] = useState<string>('ALL');
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [agent, setAgent] = useState<AgentId>('ATLAS');
  const [priority, setPriority] = useState<TaskPriority>('NORMAL');
  const [deadline, setDeadline] = useState('2026-12-08');

  const filteredTasks = tasks.filter((t) => filterAgent === 'ALL' || t.assignedAgent === filterAgent);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    createTask({
      title: title.trim(),
      description: desc.trim() || title.trim(),
      assignedAgent: agent,
      priority,
      deadline,
    });
    setTitle('');
    setDesc('');
    setShowCreate(false);
  };

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-5 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#243044] pb-4">
        <div>
          <div className="text-xs font-mono text-[#94A3B8]">OPERATIONAL WORKFLOW</div>
          <h1 className="text-2xl font-bold text-white mt-1">Task Management System</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterAgent}
            onChange={(e) => setFilterAgent(e.target.value)}
            className="rounded-lg border border-[#243044] bg-[#111827] px-3 py-1.5 text-xs text-white"
          >
            <option value="ALL">Semua AI (8)</option>
            {AGENT_ORDER.map((id) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>

          <div className="flex items-center rounded-lg border border-[#243044] bg-[#111827] p-0.5 text-xs">
            <button
              onClick={() => setViewMode('kanban')}
              className={`px-2.5 py-1 rounded flex items-center gap-1 ${viewMode === 'kanban' ? 'bg-[#6366F1] text-white' : 'text-[#94A3B8]'}`}
            >
              <Columns3 className="w-3.5 h-3.5" />
              <span>Kanban</span>
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`px-2.5 py-1 rounded flex items-center gap-1 ${viewMode === 'table' ? 'bg-[#6366F1] text-white' : 'text-[#94A3B8]'}`}
            >
              <Table2 className="w-3.5 h-3.5" />
              <span>Table</span>
            </button>
            <button
              onClick={() => setViewMode('timeline')}
              className={`px-2.5 py-1 rounded flex items-center gap-1 ${viewMode === 'timeline' ? 'bg-[#6366F1] text-white' : 'text-[#94A3B8]'}`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Timeline</span>
            </button>
          </div>

          <button
            onClick={() => setShowCreate((v) => !v)}
            className="rounded-lg bg-[#6366F1] hover:bg-[#5558E6] px-3.5 py-1.5 text-xs font-medium text-white flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Buat Tugas</span>
          </button>
        </div>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="rounded-xl border border-[#243044] bg-[#0F172A] p-4 space-y-3">
          <div className="text-sm font-semibold text-white">Penugasan Tugas Baru</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Judul tugas..."
              className="sm:col-span-2 rounded-lg border border-[#243044] bg-[#080C14] px-3 py-2 text-white"
            />
            <select
              value={agent}
              onChange={(e) => setAgent(e.target.value as AgentId)}
              className="rounded-lg border border-[#243044] bg-[#080C14] px-3 py-2 text-white"
            >
              {AGENT_ORDER.map((id) => (
                <option key={id} value={id}>
                  {id} ({AGENT_PROFILES[id].shortTitle})
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={2}
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Deskripsi, objektif, dan kriteria penerimaan..."
            className="w-full rounded-lg border border-[#243044] bg-[#080C14] px-3 py-2 text-xs text-white"
          />
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="rounded-lg border border-[#243044] bg-[#080C14] px-2.5 py-1.5 text-white"
              >
                <option value="LOW">LOW</option>
                <option value="NORMAL">NORMAL</option>
                <option value="HIGH">HIGH</option>
                <option value="URGENT">URGENT</option>
                <option value="CRITICAL">CRITICAL</option>
              </select>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="rounded-lg border border-[#243044] bg-[#080C14] px-2.5 py-1.5 text-white font-mono"
              />
            </div>
            <button type="submit" className="rounded-lg bg-[#6366F1] px-4 py-1.5 font-medium text-white">
              Simpan & Tugaskan
            </button>
          </div>
        </form>
      )}

      {viewMode === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {KANBAN_GROUPS.map((col) => {
            const colTasks = filteredTasks.filter((t) => col.statuses.includes(t.status));
            return (
              <div key={col.title} className="rounded-xl border border-[#243044] bg-[#0F172A] p-3 flex flex-col gap-3">
                <div className="flex items-center justify-between text-xs pb-2 border-b border-[#243044]">
                  <span className="font-semibold text-white">{col.title}</span>
                  <span className="font-mono text-[#94A3B8] tabular-nums">{colTasks.length}</span>
                </div>
                <div className="space-y-2.5">
                  {colTasks.length === 0 ? (
                    <div className="text-xs text-[#64748B] py-4 text-center">Kosong</div>
                  ) : (
                    colTasks.map((t) => (
                      <div key={t.id} className="rounded-lg border border-[#243044] bg-[#111827] p-3 space-y-2 text-xs">
                        <div className="flex items-center justify-between text-[11px] font-mono text-[#94A3B8]">
                          <span>{t.id}</span>
                          <span className={t.priority === 'CRITICAL' || t.priority === 'URGENT' ? 'text-[#EF4444]' : 'text-[#CBD5E1]'}>
                            {t.priority}
                          </span>
                        </div>
                        <div className="font-medium text-white leading-snug">{t.title}</div>
                        <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
                          <span style={{ color: AGENT_PROFILES[t.assignedAgent].accentColor }}>{t.assignedAgent}</span>
                          <span className="font-mono tabular-nums">{t.progress}%</span>
                        </div>
                        <select
                          aria-label={`Ubah status ${t.id}`}
                          value={t.status}
                          onChange={(e) => updateTaskStatus(t.id, e.target.value as TaskLifecycleStatus)}
                          className="w-full rounded border border-[#243044] bg-[#080C14] px-2 py-1 text-[11px] text-[#CBD5E1]"
                        >
                          {ALL_TASK_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                        {t.status === 'FAILED' && (
                          <button
                            onClick={() => retryTask(t.id)}
                            className="w-full rounded bg-[#EF4444]/20 text-[#EF4444] py-1 text-[11px] flex items-center justify-center gap-1"
                          >
                            <RotateCw className="w-3 h-3" />
                            <span>Retry</span>
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {viewMode === 'table' && (
        <div className="rounded-xl border border-[#243044] bg-[#0F172A] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#243044] text-[11px] text-[#94A3B8] uppercase">
              <tr>
                <th className="py-3 px-4">ID</th>
                <th className="py-3 px-4">Judul Tugas</th>
                <th className="py-3 px-4">Penanggung Jawab</th>
                <th className="py-3 px-4">Prioritas</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Progres</th>
                <th className="py-3 px-4 text-right">Deadline</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#243044]/60">
              {filteredTasks.map((t) => (
                <tr key={t.id} className="hover:bg-[#111827]">
                  <td className="py-2.5 px-4 font-mono text-[#94A3B8]">{t.id}</td>
                  <td className="py-2.5 px-4 font-medium text-white">{t.title}</td>
                  <td className="py-2.5 px-4 font-mono" style={{ color: AGENT_PROFILES[t.assignedAgent].accentColor }}>
                    {t.assignedAgent}
                  </td>
                  <td className="py-2.5 px-4 font-mono">{t.priority}</td>
                  <td className="py-2.5 px-4">
                    <select
                      value={t.status}
                      onChange={(e) => updateTaskStatus(t.id, e.target.value as TaskLifecycleStatus)}
                      className="rounded border border-[#243044] bg-[#080C14] px-2 py-1 text-[11px] text-[#CBD5E1]"
                    >
                      {ALL_TASK_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">{t.progress}%</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#94A3B8]">{t.deadline}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {viewMode === 'timeline' && (
        <div className="rounded-xl border border-[#243044] bg-[#0F172A] p-4 space-y-3">
          <div className="text-xs font-semibold text-white">Kalender & Timeline Deadline</div>
          <div className="space-y-2">
            {[...filteredTasks]
              .sort((a, b) => a.deadline.localeCompare(b.deadline))
              .map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-4 py-2 border-b border-[#243044]/60 text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-[#6366F1] shrink-0 tabular-nums">{t.deadline}</span>
                    <span className="font-mono text-[#94A3B8] shrink-0">{t.assignedAgent}</span>
                    <span className="text-white truncate">{t.title}</span>
                  </div>
                  <span className="font-mono text-[11px] text-[#94A3B8] shrink-0 tabular-nums">
                    {t.status} · {t.progress}%
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};
