import React, { useState } from 'react';
import { Loader2, MessageSquareText, Sparkles, X } from 'lucide-react';
import { AGENT_ORDER, AGENT_PROFILES } from '../data/employees';
import { useCommandStore } from '../stores/useCommandStore';
import { AgentId } from '../types/domain';

export const ActivityFeedPanel: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const activities = useCommandStore((s) => s.activities);
  const agentDiscussions = useCommandStore((s) => s.agentDiscussions);
  const isGeneratingDiscussion = useCommandStore((s) => s.isGeneratingDiscussion);
  const triggerAgentDiscussion = useCommandStore((s) => s.triggerAgentDiscussion);
  const selectEmployeeIn3D = useCommandStore((s) => s.selectEmployeeIn3D);

  const [tab, setTab] = useState<'discussions' | 'activities'>('discussions');
  const [agentA, setAgentA] = useState<AgentId>('NADIA');
  const [agentB, setAgentB] = useState<AgentId>('ATLAS');

  const severityColor = (sev: 'info' | 'success' | 'warning' | 'critical') => {
    if (sev === 'critical') return 'text-[#EF4444]';
    if (sev === 'warning') return 'text-[#F59E0B]';
    if (sev === 'success') return 'text-[#22C55E]';
    return 'text-[#3B82F6]';
  };

  return (
    <div className="h-64 border-t border-[#243044] bg-[#0F172A] flex flex-col shrink-0 z-10">
      <div className="px-4 py-2 border-b border-[#243044] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setTab('discussions')}
            className={`px-2.5 py-1 rounded-md font-semibold flex items-center gap-1.5 transition-colors ${
              tab === 'discussions' ? 'bg-[#6366F1] text-white' : 'bg-[#111827] text-[#94A3B8] hover:text-white'
            }`}
          >
            <MessageSquareText className="w-3.5 h-3.5" />
            <span>Diskusi Antar Agent</span>
            <span className="font-mono text-[10px] opacity-80">({agentDiscussions.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('activities')}
            className={`px-2.5 py-1 rounded-md font-semibold flex items-center gap-1.5 transition-colors ${
              tab === 'activities' ? 'bg-[#6366F1] text-white' : 'bg-[#111827] text-[#94A3B8] hover:text-white'
            }`}
          >
            <span>Activity Feed</span>
            <span className="font-mono text-[10px] opacity-80">({activities.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {tab === 'discussions' && (
            <div className="hidden sm:flex items-center gap-1.5 text-[11px]">
              <select
                aria-label="Agen Pertama"
                value={agentA}
                onChange={(e) => setAgentA(e.target.value as AgentId)}
                className="rounded border border-[#243044] bg-[#111827] px-1.5 py-1 text-white"
              >
                {AGENT_ORDER.map((id) => (
                  <option key={id} value={id}>
                    {id}
                  </option>
                ))}
              </select>
              <span className="text-[#64748B]">↔</span>
              <select
                aria-label="Agen Kedua"
                value={agentB}
                onChange={(e) => setAgentB(e.target.value as AgentId)}
                className="rounded border border-[#243044] bg-[#111827] px-1.5 py-1 text-white"
              >
                {AGENT_ORDER.filter((id) => id !== agentA).map((id) => (
                  <option key={id} value={id}>
                    {id}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={isGeneratingDiscussion}
                onClick={() => void triggerAgentDiscussion(agentA, agentB === agentA ? undefined : agentB)}
                className="rounded border border-[#6366F1]/60 bg-[#6366F1]/20 hover:bg-[#6366F1]/35 disabled:opacity-50 px-2.5 py-1 text-[#E0E7FF] font-medium flex items-center gap-1"
              >
                {isGeneratingDiscussion ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                <span>Picu Diskusi</span>
              </button>
            </div>
          )}

          <button onClick={onClose} className="text-xs text-[#94A3B8] hover:text-white flex items-center gap-1">
            <X className="w-3.5 h-3.5" />
            <span>Tutup</span>
          </button>
        </div>
      </div>

      {tab === 'discussions' ? (
        <div className="flex-1 overflow-y-auto p-3 grid grid-cols-1 lg:grid-cols-2 gap-3">
          {agentDiscussions.map((disc) => (
            <div key={disc.id} className="rounded-lg border border-[#243044] bg-[#111827] p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2 border-b border-[#243044]/70 pb-1.5">
                <div className="min-w-0">
                  <div className="font-semibold text-[#F8FAFC] truncate">{disc.topic}</div>
                  <div className="text-[10px] font-mono text-[#94A3B8] mt-0.5">
                    {disc.location} · {disc.mode === 'LIVE_AI' ? 'GEMINI LIVE' : disc.mode === 'AUTO' ? 'SINKRONISASI KANTOR' : 'SIMULASI'}
                  </div>
                </div>
                <span className="font-mono text-[10px] text-[#64748B] shrink-0 tabular-nums">
                  {new Date(disc.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>

              <div className="space-y-1.5">
                {disc.messages.map((m) => {
                  const prof = AGENT_PROFILES[m.agentId];
                  return (
                    <div key={m.id} className="flex items-start gap-2 leading-relaxed">
                      <button
                        type="button"
                        onClick={() => selectEmployeeIn3D(m.agentId, true)}
                        className="font-mono text-[10px] font-bold shrink-0 mt-0.5 hover:underline"
                        style={{ color: prof?.accentColor ?? '#6366F1' }}
                      >
                        {m.agentId}:
                      </button>
                      <span className="text-[#CBD5E1] text-[11px]">{m.text}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto divide-y divide-[#243044]/60 px-4">
          {activities.map((act) => (
            <div key={act.id} className="py-2 flex items-start justify-between gap-4 text-xs">
              <div className="min-w-0 flex items-baseline gap-2.5">
                <span className={`font-mono font-semibold shrink-0 ${severityColor(act.severity)}`}>
                  {act.agentId}
                </span>
                <span className="text-[#CBD5E1]">{act.message}</span>
              </div>
              <span className="font-mono text-[11px] text-[#64748B] shrink-0 tabular-nums">
                {new Date(act.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
