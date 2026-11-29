import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Download, FileUp, Loader2, MessageSquareText, Plus, Search, Send, Sparkles, Users } from 'lucide-react';
import { AGENT_ORDER, AGENT_PROFILES } from '../data/employees';
import { useCommandStore } from '../stores/useCommandStore';
import { AgentId } from '../types/domain';

function renderFormattedText(content: string): React.ReactNode {
  const blocks = content.split(/```([\s\S]*?)```/g);
  return blocks.map((part, idx) => {
    if (idx % 2 === 1) {
      return (
        <pre key={idx} className="my-2 rounded-lg border border-[#243044] bg-[#080C14] p-3 font-mono text-[11px] text-[#38BDF8] overflow-x-auto">
          <code>{part.replace(/^[a-z]+\n/i, '')}</code>
        </pre>
      );
    }
    return (
      <div key={idx} className="space-y-1 whitespace-pre-wrap">
        {part.split('\n').map((line, lIdx) => {
          const boldParts = line.split(/\*\*(.*?)\*\*/g);
          return (
            <div key={lIdx}>
              {boldParts.map((bp, bIdx) =>
                bIdx % 2 === 1 ? (
                  <strong key={bIdx} className="font-semibold text-white">
                    {bp}
                  </strong>
                ) : (
                  <span key={bIdx}>{bp}</span>
                )
              )}
            </div>
          );
        })}
      </div>
    );
  });
}

export const ConversationsView: React.FC = () => {
  const conversations = useCommandStore((s) => s.conversations);
  const agentDiscussions = useCommandStore((s) => s.agentDiscussions);
  const isGeneratingDiscussion = useCommandStore((s) => s.isGeneratingDiscussion);
  const activeConversationId = useCommandStore((s) => s.activeConversationId);
  const settings = useCommandStore((s) => s.settings);
  const geminiConfigured = useCommandStore((s) => s.geminiConfigured);
  const pendingConversationIds = useCommandStore((s) => s.pendingConversationIds);
  const conversationErrors = useCommandStore((s) => s.conversationErrors);
  const setActiveConversationId = useCommandStore((s) => s.setActiveConversationId);
  const sendConversationMessage = useCommandStore((s) => s.sendConversationMessage);
  const createGroupConversation = useCommandStore((s) => s.createGroupConversation);
  const triggerAgentDiscussion = useCommandStore((s) => s.triggerAgentDiscussion);
  const openDirectConversation = useCommandStore((s) => s.openDirectConversation);
  const updateSettings = useCommandStore((s) => s.updateSettings);
  const clearConversationError = useCommandStore((s) => s.clearConversationError);

  const [viewTab, setViewTab] = useState<'ceo-chat' | 'agent-log'>('ceo-chat');
  const [discAgentA, setDiscAgentA] = useState<AgentId>('NADIA');
  const [discAgentB, setDiscAgentB] = useState<AgentId>('ATLAS');
  const [discTopic, setDiscTopic] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [draft, setDraft] = useState('');
  const [attachment, setAttachment] = useState('');
  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const [groupTitle, setGroupTitle] = useState('');
  const [groupMembers, setGroupMembers] = useState<AgentId[]>(['NADIA', 'ATLAS', 'SENTINEL']);

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const activeConv = conversations.find((c) => c.id === activeConversationId) || conversations[0];
  const pendingResponders = activeConv ? pendingConversationIds[activeConv.id] ?? [] : [];
  const activeError = activeConv ? conversationErrors[activeConv.id] ?? null : null;
  const isSending = pendingResponders.length > 0;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv?.id, activeConv?.messages.length, pendingResponders.length]);

  const filteredConvs = conversations.filter(
    (c) =>
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.participants.some((p) => p.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !activeConv || isSending) return;
    const textToSend = draft.trim();
    const attachmentToSend = attachment || undefined;
    setDraft('');
    setAttachment('');
    await sendConversationMessage(activeConv.id, textToSend, attachmentToSend);
  };

  const handleExportMarkdown = () => {
    if (!activeConv) return;
    const md = [
      `# ${activeConv.title}`,
      `Mode: ${settings.mode} | Tipe: ${activeConv.type} | Putaran: ${activeConv.currentRound}/${activeConv.maxRounds}`,
      '',
      ...activeConv.messages.map((m) => `### ${m.senderName} (${new Date(m.timestamp).toLocaleString('id-ID')})\n${m.content}\n`),
    ].join('\n');
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeConv.id}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full flex flex-col md:flex-row overflow-hidden">
      {/* Left Thread List */}
      <div className="w-full md:w-80 border-b md:border-b-0 md:border-r border-[#243044] bg-[#0F172A] flex flex-col shrink-0 max-h-64 md:max-h-full">
        <div className="p-3 border-b border-[#243044] space-y-2.5">
          <div className="grid grid-cols-2 gap-1 rounded-lg border border-[#243044] bg-[#080C14] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setViewTab('ceo-chat')}
              className={`py-1.5 rounded-md font-medium transition-colors ${
                viewTab === 'ceo-chat' ? 'bg-[#6366F1] text-white' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              Chat CEO
            </button>
            <button
              type="button"
              onClick={() => setViewTab('agent-log')}
              className={`py-1.5 rounded-md font-medium flex items-center justify-center gap-1 transition-colors ${
                viewTab === 'agent-log' ? 'bg-[#6366F1] text-white' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              <MessageSquareText className="w-3 h-3" />
              <span>Diskusi Agen ({agentDiscussions.length})</span>
            </button>
          </div>

          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Komunikasi AI</h2>
            <button
              onClick={() => setNewGroupOpen((v) => !v)}
              className="rounded-md bg-[#6366F1] px-2.5 py-1 text-[11px] font-medium text-white flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              <span>Rapat Grup</span>
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari percakapan atau AI..."
              className="w-full rounded-lg border border-[#243044] bg-[#080C14] pl-8 pr-3 py-1.5 text-xs text-white"
            />
          </div>

          {/* Quick 1-on-1 agent shortcuts */}
          <div className="flex flex-wrap gap-1">
            {AGENT_ORDER.map((id) => {
              const isSelectedAgent = viewTab === 'ceo-chat' && activeConv?.type === 'DIRECT' && activeConv.participants[0] === id;
              return (
                <button
                  key={id}
                  onClick={() => {
                    setViewTab('ceo-chat');
                    openDirectConversation(id);
                  }}
                  className={`px-2 py-0.5 rounded border text-[10px] font-mono transition-colors ${
                    isSelectedAgent
                      ? 'border-[#6366F1] bg-[#6366F1]/25 text-white'
                      : 'border-[#243044] bg-[#111827] text-[#CBD5E1] hover:border-[#6366F1]'
                  }`}
                >
                  {id}
                </button>
              );
            })}
          </div>
        </div>

        {newGroupOpen && (
          <div className="p-3 border-b border-[#243044] bg-[#111827] space-y-2 text-xs">
            <input
              type="text"
              value={groupTitle}
              onChange={(e) => setGroupTitle(e.target.value)}
              placeholder="Nama ruang rapat..."
              className="w-full rounded border border-[#243044] bg-[#080C14] px-2.5 py-1.5 text-white"
            />
            <div className="flex flex-wrap gap-1">
              {AGENT_ORDER.map((id) => {
                const picked = groupMembers.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() =>
                      setGroupMembers((prev) =>
                        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                      )
                    }
                    className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
                      picked ? 'border-[#6366F1] bg-[#6366F1]/20 text-white' : 'border-[#243044] text-[#94A3B8]'
                    }`}
                  >
                    {id}
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => {
                if (!groupTitle.trim() || groupMembers.length === 0) return;
                createGroupConversation(groupTitle.trim(), groupMembers, 'NADIA');
                setGroupTitle('');
                setNewGroupOpen(false);
              }}
              className="w-full rounded bg-[#6366F1] py-1.5 font-medium text-white"
            >
              Buat Ruang Diskusi (Maks 6 Putaran)
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto divide-y divide-[#243044]/60">
          {filteredConvs.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                setViewTab('ceo-chat');
                setActiveConversationId(c.id);
              }}
              className={`w-full text-left px-3.5 py-3 hover:bg-[#111827] transition-colors ${
                viewTab === 'ceo-chat' && activeConv?.id === c.id ? 'bg-[#111827]' : ''
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-mono text-[#94A3B8]">
                <span>{c.type}</span>
                <span>{c.participants.join(', ')}</span>
              </div>
              <div className="text-xs font-semibold text-white mt-0.5 truncate">{c.title}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Right Chat Stream or Inter-Agent Discussion Log */}
      <div className="flex-1 flex flex-col bg-[#080C14] min-w-0">
        {viewTab === 'agent-log' ? (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="px-4 py-3 border-b border-[#243044] bg-[#0F172A] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <MessageSquareText className="w-4 h-4 text-[#6366F1]" />
                  <span>Log Obrolan Diskusi Antar Agent</span>
                </h3>
                <p className="text-[11px] text-[#94A3B8]">
                  Pantau percakapan koordinasi internal antar karyawan AI di Ruang Rapat, Coffee Bar, Sofa Lounge, &amp; Divisi.
                </p>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void triggerAgentDiscussion(discAgentA, discAgentB === discAgentA ? undefined : discAgentB, discTopic);
                  setDiscTopic('');
                }}
                className="flex flex-wrap items-center gap-2 text-xs"
              >
                <select
                  value={discAgentA}
                  onChange={(e) => setDiscAgentA(e.target.value as AgentId)}
                  className="rounded border border-[#243044] bg-[#111827] px-2 py-1.5 text-white"
                >
                  {AGENT_ORDER.map((id) => (
                    <option key={id} value={id}>
                      {id}
                    </option>
                  ))}
                </select>
                <span className="text-[#64748B]">↔</span>
                <select
                  value={discAgentB}
                  onChange={(e) => setDiscAgentB(e.target.value as AgentId)}
                  className="rounded border border-[#243044] bg-[#111827] px-2 py-1.5 text-white"
                >
                  {AGENT_ORDER.filter((id) => id !== discAgentA).map((id) => (
                    <option key={id} value={id}>
                      {id}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={discTopic}
                  onChange={(e) => setDiscTopic(e.target.value)}
                  placeholder="Topik diskusi (opsional)..."
                  className="rounded border border-[#243044] bg-[#080C14] px-2.5 py-1.5 text-white w-48"
                />
                <button
                  type="submit"
                  disabled={isGeneratingDiscussion}
                  className="rounded-lg bg-[#6366F1] hover:bg-[#5558E6] disabled:opacity-50 px-3 py-1.5 text-white font-medium flex items-center gap-1.5"
                >
                  {isGeneratingDiscussion ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>Picu Diskusi</span>
                </button>
              </form>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {agentDiscussions.map((disc) => (
                <div key={disc.id} className="rounded-xl border border-[#243044] bg-[#0F172A] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#243044] pb-2">
                    <div>
                      <div className="text-xs font-bold text-white">{disc.topic}</div>
                      <div className="text-[11px] font-mono text-[#94A3B8] mt-0.5">
                        {disc.participants.join(' ↔ ')} · {disc.location} ·{' '}
                        <span className={disc.mode === 'LIVE_AI' ? 'text-[#22C55E]' : 'text-[#F59E0B]'}>
                          {disc.mode === 'LIVE_AI' ? 'GEMINI LIVE' : disc.mode === 'AUTO' ? 'SINKRONISASI KANTOR' : 'SIMULASI'}
                        </span>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                      {new Date(disc.timestamp).toLocaleString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {disc.messages.map((m) => {
                      const prof = AGENT_PROFILES[m.agentId];
                      return (
                        <div key={m.id} className="rounded-lg border border-[#243044]/70 bg-[#111827] px-3.5 py-2.5 text-xs">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-semibold" style={{ color: prof?.accentColor ?? '#6366F1' }}>
                              {prof?.name ?? m.agentId} ({prof?.shortTitle ?? 'AI'})
                            </span>
                            <span className="font-mono text-[10px] text-[#64748B]">
                              {new Date(m.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p className="text-[#CBD5E1] leading-relaxed">{m.text}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : activeConv ? (
          <>
            <div className="px-4 py-3 border-b border-[#243044] bg-[#0F172A] flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  {activeConv.type === 'GROUP' && <Users className="w-4 h-4 text-[#6366F1]" />}
                  <h3 className="text-sm font-bold text-white truncate">{activeConv.title}</h3>
                </div>
                <div className="text-[11px] text-[#94A3B8] font-mono">
                  Peserta: {activeConv.participants.join(', ')} · Putaran: {activeConv.currentRound}/{activeConv.maxRounds} ·{' '}
                  {settings.mode === 'LIVE' ? 'Gemini API (Live)' : 'Demo Simulator'}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="inline-flex rounded-lg border border-[#243044] bg-[#111827] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => updateSettings({ mode: 'LIVE' })}
                    className={`px-2.5 py-1 rounded-md font-medium flex items-center gap-1 transition-colors ${
                      settings.mode === 'LIVE'
                        ? 'bg-[#6366F1] text-white'
                        : 'text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Live Gemini</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSettings({ mode: 'DEMO' })}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      settings.mode === 'DEMO'
                        ? 'bg-[#243044] text-white'
                        : 'text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    Demo
                  </button>
                </div>

                <button
                  onClick={handleExportMarkdown}
                  className="rounded-lg border border-[#243044] bg-[#111827] px-3 py-1.5 text-xs text-[#CBD5E1] hover:text-white flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Ekspor MD</span>
                </button>
              </div>
            </div>

            {settings.mode === 'LIVE' && geminiConfigured === false && (
              <div className="px-4 py-2.5 border-b border-[#F59E0B]/30 bg-[#F59E0B]/10 text-xs text-[#FCD34D] flex flex-wrap items-center justify-between gap-2">
                <span>
                  Backend Gemini siap, namun <strong>GEMINI_API_KEY</strong> belum terdeteksi pada server. Tambahkan kunci di <strong>Settings &gt; Secrets</strong> AI Studio atau gunakan mode Demo.
                </span>
                <button
                  type="button"
                  onClick={() => updateSettings({ mode: 'DEMO' })}
                  className="rounded border border-[#F59E0B]/50 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#F59E0B]/20"
                >
                  Pakai Mode Demo
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {activeConv.messages.map((m) => {
                const isCeo = m.senderId === 'CEO-000';
                const accent =
                  !isCeo && m.senderId in AGENT_PROFILES
                    ? AGENT_PROFILES[m.senderId as AgentId].accentColor
                    : '#6366F1';
                return (
                  <div key={m.id} className={`flex flex-col ${isCeo ? 'items-end' : 'items-start'}`}>
                    <div className="flex items-center gap-2 text-[11px] text-[#94A3B8] mb-1">
                      <span className="font-semibold" style={{ color: isCeo ? '#F8FAFC' : accent }}>
                        {m.senderName}
                      </span>
                      <span className="font-mono text-[10px]">
                        {new Date(m.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      {!isCeo && (
                        <span className="font-mono text-[10px] text-[#64748B]">
                          · {m.isSimulated ? 'SIMULATED' : 'GEMINI LIVE'}
                        </span>
                      )}
                    </div>
                    <div
                      className={`max-w-2xl rounded-xl border px-4 py-3 text-xs leading-relaxed ${
                        isCeo
                          ? 'border-[#6366F1]/50 bg-[#1E1B4B]/40 text-white'
                          : 'border-[#243044] bg-[#0F172A] text-[#CBD5E1]'
                      }`}
                    >
                      {renderFormattedText(m.content)}
                      {m.attachments && m.attachments.length > 0 && (
                        <div className="mt-2 pt-2 border-t border-[#243044] text-[11px] font-mono text-[#94A3B8]">
                          Lampiran: {m.attachments.join(', ')}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {isSending && (
                <div className="flex items-center gap-2 rounded-xl border border-[#243044] bg-[#0F172A] px-4 py-3 text-xs text-[#CBD5E1] max-w-md">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#6366F1]" />
                  <span>
                    <strong>{pendingResponders.join(', ')}</strong> sedang menganalisis dan menyusun respons...
                  </span>
                </div>
              )}

              {activeError && (
                <div className="rounded-xl border border-[#EF4444]/50 bg-[#EF4444]/10 p-3.5 text-xs text-[#FCA5A5] space-y-2">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" />
                    <div className="flex-1">{activeError}</div>
                  </div>
                  <div className="flex items-center gap-2 pl-6">
                    <button
                      type="button"
                      onClick={() => updateSettings({ mode: 'DEMO' })}
                      className="rounded border border-[#243044] bg-[#111827] px-2.5 py-1 text-[11px] text-white hover:border-[#6366F1]"
                    >
                      Beralih ke Demo Mode
                    </button>
                    <button
                      type="button"
                      onClick={() => clearConversationError(activeConv.id)}
                      className="text-[11px] text-[#94A3B8] hover:text-white"
                    >
                      Tutup
                    </button>
                  </div>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            <form onSubmit={handleSend} className="p-3 border-t border-[#243044] bg-[#0F172A] space-y-2">
              {activeConv.type === 'GROUP' && activeConv.currentRound >= activeConv.maxRounds ? (
                <div className="text-xs text-[#F59E0B] py-1">
                  Batas maksimum {activeConv.maxRounds} putaran diskusi tercapai untuk mencegah loop agen dan pemborosan token.
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <label className="p-2 rounded-lg border border-[#243044] bg-[#111827] text-[#94A3B8] hover:text-white cursor-pointer" title="Lampirkan Dokumen">
                    <FileUp className="w-4 h-4" />
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) setAttachment(f.name);
                      }}
                    />
                  </label>
                  <input
                    type="text"
                    value={draft}
                    disabled={isSending}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={
                      isSending
                        ? 'Menunggu respons AI...'
                        : attachment
                          ? `Lampiran: ${attachment} — Tulis pesan...`
                          : 'Tulis instruksi atau pertanyaan kepada AI...'
                    }
                    className="flex-1 rounded-lg border border-[#243044] bg-[#080C14] px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#6366F1] disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={isSending || !draft.trim()}
                    className="rounded-lg bg-[#6366F1] hover:bg-[#5558E6] disabled:opacity-50 px-4 py-2 text-xs font-medium text-white flex items-center gap-1.5"
                  >
                    {isSending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    <span>{isSending ? 'Mengirim...' : 'Kirim'}</span>
                  </button>
                </div>
              )}
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-xs text-[#94A3B8]">
            Pilih percakapan atau mulai chat langsung dengan karyawan AI.
          </div>
        )}
      </div>
    </div>
  );
};
