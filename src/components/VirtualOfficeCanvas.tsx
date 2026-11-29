import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  Grid,
  Maximize2,
  Minimize2,
  Moon,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  Sunrise,
  Sunset,
} from 'lucide-react';
import { AGENT_ORDER, AGENT_PROFILES } from '../data/employees';
import { OFFICE_ROOMS, ROOM_ORDER } from '../data/rooms';
import { STATUS_COLORS } from '../office3d/indicators/buildIndicators';
import { getSystemDecimalHour, getTimeOfDayPhase } from '../office3d/lighting/dayNightCycle';
import { OfficeEngine } from '../office3d/scene/OfficeEngine';
import { useCommandStore } from '../stores/useCommandStore';
import { AgentId, AgentStatus, GraphicsQuality, SocialActivityType } from '../types/domain';

const STATUS_LABELS: Record<AgentStatus, string> = {
  IDLE: 'Idle / Standby',
  WORKING: 'Working (Typing)',
  THINKING: 'Thinking / Planning',
  RESEARCHING: 'Researching',
  COLLABORATING: 'Collaborating',
  REPORT_READY: 'Report Ready',
  WAITING_APPROVAL: 'Waiting Approval',
  URGENT: 'Urgent Issue',
  REVIEWING: 'Reviewing / Audit',
  COMPLETED: 'Completed',
  ERROR: 'Error',
  OFFLINE: 'Offline',
};

const SOCIAL_ACTIVITY_LABELS: Record<SocialActivityType, string> = {
  DESK: 'Bekerja di Meja',
  COFFEE: 'Ngopi di Coffee Bar',
  MISSION_BOARD: 'Lihat Mission Board',
  SOFA_CHAT: 'Ngobrol di Sofa',
  MEETING: 'Rapat di Ruang Rapat',
  CORRIDOR_CHAT: 'Interaksi Koridor',
};

export const VirtualOfficeCanvas: React.FC<{ onToggleActivityFeed: () => void; showActivityFeed: boolean }> = ({
  onToggleActivityFeed,
  showActivityFeed,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<OfficeEngine | null>(null);

  const agentStates = useCommandStore((s) => s.agentStates);
  const agentCustomizations = useCommandStore((s) => s.agentCustomizations);
  const selectedAgentId = useCommandStore((s) => s.selectedAgentId);
  const hoveredAgentId = useCommandStore((s) => s.hoveredAgentId);
  const settings = useCommandStore((s) => s.settings);
  const tasks = useCommandStore((s) => s.tasks);
  const reports = useCommandStore((s) => s.reports);
  const approvals = useCommandStore((s) => s.approvals);
  const cameraPreset = useCommandStore((s) => s.cameraPreset);
  const cameraFocusTarget = useCommandStore((s) => s.cameraFocusTarget);
  const cameraTriggerId = useCommandStore((s) => s.cameraTriggerId);

  const setHoveredAgent = useCommandStore((s) => s.setHoveredAgent);
  const selectEmployeeIn3D = useCommandStore((s) => s.selectEmployeeIn3D);
  const selectRoomIn3D = useCommandStore((s) => s.selectRoomIn3D);
  const setCameraPreset = useCommandStore((s) => s.setCameraPreset);
  const openReportDrawer = useCommandStore((s) => s.openReportDrawer);
  const openApprovalDrawer = useCommandStore((s) => s.openApprovalDrawer);
  const openDirectConversation = useCommandStore((s) => s.openDirectConversation);
  const updateSettings = useCommandStore((s) => s.updateSettings);

  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [fps, setFps] = useState<number>(60);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [legendOpen, setLegendOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [tourActive, setTourActive] = useState(false);
  const [tourIndex, setTourIndex] = useState(0);
  const [spotlightAgentId, setSpotlightAgentId] = useState<AgentId | null>(null);
  const [systemHour, setSystemHour] = useState(() => getSystemDecimalHour());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSystemHour(getSystemDecimalHour());
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);

  // Store latest handlers in refs so OfficeEngine initializes strictly once
  const handlersRef = useRef({
    onHoverAgent: (agentId: AgentId | null, pos: { x: number; y: number } | null) => {
      setHoveredAgent(agentId);
      setTooltipPos(pos);
    },
    onClickEmployee: (agentId: AgentId) => {
      setTourActive(false);
      setSpotlightAgentId(null);
      selectEmployeeIn3D(agentId, true);
    },
    onDoubleClickEmployee: (agentId: AgentId) => {
      setTourActive(false);
      setSpotlightAgentId(null);
      openDirectConversation(agentId);
    },
    onClickIndicator: (agentId: AgentId) => {
      setTourActive(false);
      setSpotlightAgentId(null);
      const state = useCommandStore.getState();
      const agentSt = state.agentStates[agentId];
      if (agentSt.status === 'REPORT_READY') {
        const unread =
          state.reports.find((r) => (r.author === agentId || r.compiledFrom?.includes(agentId)) && !r.isRead) ||
          state.reports.find((r) => r.author === agentId || r.compiledFrom?.includes(agentId));
        if (unread) {
          openReportDrawer(unread.id);
          return;
        }
      }
      if (agentSt.status === 'WAITING_APPROVAL' || agentSt.status === 'URGENT') {
        const pending =
          state.approvals.find(
            (a) => (a.requestingAgent === agentId || a.escalatedFrom === agentId) && a.status === 'PENDING'
          ) || state.approvals.find((a) => a.status === 'PENDING');
        if (pending) {
          openApprovalDrawer(pending.id);
          return;
        }
      }
      selectEmployeeIn3D(agentId, true);
    },
    onClickRoom: (roomId: keyof typeof OFFICE_ROOMS) => {
      setTourActive(false);
      setSpotlightAgentId(null);
      selectRoomIn3D(roomId);
    },
    onContextLost: (lost: boolean) => setContextLost(lost),
    onFpsUpdate: (nextFps: number) => setFps(nextFps),
    onUserInteractCamera: () => {
      setTourActive(false);
    },
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const initialState = useCommandStore.getState();
    const engine = new OfficeEngine(
      container,
      {
        agentStates: initialState.agentStates,
        agentCustomizations: initialState.agentCustomizations,
        selectedAgentId: initialState.selectedAgentId,
        hoveredAgentId: initialState.hoveredAgentId,
        quality: initialState.settings.graphicsQuality,
        reducedMotion: initialState.settings.reducedMotion,
        disableUrgentBlinking: initialState.settings.disableUrgentBlinking,
        showNameplates: initialState.settings.showNameplates3D,
        lightingMode: initialState.settings.lightingMode ?? 'AUTO_SYSTEM_TIME',
        manualHour: initialState.settings.manualHour ?? 12,
      },
      handlersRef.current
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Push Zustand reactive state updates into OfficeEngine without re-creating canvas
  useEffect(() => {
    engineRef.current?.updateSnapshot({
      agentStates,
      agentCustomizations,
      selectedAgentId,
      hoveredAgentId,
      quality: settings.graphicsQuality,
      reducedMotion: settings.reducedMotion,
      disableUrgentBlinking: settings.disableUrgentBlinking,
      showNameplates: settings.showNameplates3D,
      lightingMode: settings.lightingMode ?? 'AUTO_SYSTEM_TIME',
      manualHour: settings.manualHour ?? 12,
    });
  }, [agentStates, agentCustomizations, selectedAgentId, hoveredAgentId, settings]);

  // Execute smooth camera focus transitions
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (cameraFocusTarget.type === 'agent') {
      engine.focusEmployee(cameraFocusTarget.agentId);
    } else if (cameraFocusTarget.type === 'room') {
      engine.focusRoom(cameraFocusTarget.roomId);
    } else {
      engine.focusPreset(cameraFocusTarget.preset);
    }
  }, [cameraFocusTarget, cameraTriggerId]);

  // Auto Close-Up Camera Tour across all 8 AI employees
  useEffect(() => {
    if (!tourActive) return;
    const focusAt = (idx: number) => {
      const id = AGENT_ORDER[idx];
      setSpotlightAgentId(id);
      engineRef.current?.focusEmployee(id);
    };
    focusAt(tourIndex);
    const timer = window.setInterval(() => {
      setTourIndex((prev) => {
        const next = (prev + 1) % AGENT_ORDER.length;
        const id = AGENT_ORDER[next];
        setSpotlightAgentId(id);
        engineRef.current?.focusEmployee(id);
        return next;
      });
    }, 5500);
    return () => window.clearInterval(timer);
  }, [tourActive]);

  const stepCloseUp = (dir: -1 | 1) => {
    const nextIdx = (tourIndex + dir + AGENT_ORDER.length) % AGENT_ORDER.length;
    setTourIndex(nextIdx);
    const id = AGENT_ORDER[nextIdx];
    setSpotlightAgentId(id);
    engineRef.current?.focusEmployee(id);
  };

  // Keyboard shortcut 'H' to toggle HUD dock
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const toggleFullscreen = () => {
    if (!viewportRef.current) return;
    if (!document.fullscreenElement) {
      viewportRef.current.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const hoveredProfile = hoveredAgentId ? AGENT_PROFILES[hoveredAgentId] : null;
  const hoveredState = hoveredAgentId ? agentStates[hoveredAgentId] : null;
  const hoveredTask = hoveredState?.currentTaskId ? tasks.find((t) => t.id === hoveredState.currentTaskId) : null;

  const activeHour = (settings.lightingMode ?? 'AUTO_SYSTEM_TIME') === 'MANUAL_TIME' ? (settings.manualHour ?? 12) : systemHour;
  const phaseInfo = getTimeOfDayPhase(activeHour);
  const PhaseIcon =
    phaseInfo.phaseId === 'NIGHT'
      ? Moon
      : phaseInfo.phaseId === 'DAWN'
        ? Sunrise
        : phaseInfo.phaseId === 'SUNSET'
          ? Sunset
          : Sun;

  return (
    <div ref={viewportRef} className="relative w-full h-full overflow-hidden bg-[#080C14] select-none">
      {/* Dedicated WebGL mount container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Top-Left Minimal Mode, Time-of-Day Phase & Instruction Hint */}
      <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-wrap items-center gap-2">
        <div className="pointer-events-auto rounded-lg border border-[#243044] bg-[#0F172A]/95 px-3 py-1.5 text-xs text-[#F8FAFC] flex items-center gap-2.5">
          <span className={`font-mono font-semibold ${settings.mode === 'LIVE' ? 'text-[#22C55E]' : 'text-[#F59E0B]'}`}>
            {settings.mode === 'DEMO' ? 'DEMO MODE' : 'LIVE AI'}
          </span>
          <span className="text-[#475569]">·</span>
          <span className="inline-flex items-center gap-1 font-mono text-[#CBD5E1] tabular-nums" title="Siklus Pencahayaan Siang/Malam 3D">
            <PhaseIcon className={`w-3.5 h-3.5 ${phaseInfo.isNight ? 'text-[#818CF8]' : 'text-[#FBBF24]'}`} />
            <span>{phaseInfo.labelId}</span>
            <span className="text-[#94A3B8]">{phaseInfo.formattedTime}</span>
          </span>
          <span className="text-[#475569]">·</span>
          <span className="text-[#94A3B8] font-mono tabular-nums">{fps} FPS</span>
          <span className="hidden xl:inline text-[#475569]">·</span>
          <span className="hidden xl:inline text-[#94A3B8]">Klik karakter / gelembung / ruangan</span>
        </div>
      </div>

      {/* Top-Right Compact Quick Actions (Fullscreen + Legend) */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-2">
        <button
          onClick={() => setLegendOpen((v) => !v)}
          className="rounded-lg border border-[#243044] bg-[#0F172A]/95 px-2.5 py-1.5 text-xs font-medium text-[#CBD5E1] hover:text-white hover:border-[#6366F1] transition-colors flex items-center gap-1.5 whitespace-nowrap"
          title="Legenda Status 12-State"
        >
          <Eye className="w-3.5 h-3.5 text-[#6366F1]" />
          <span>Legenda Status</span>
        </button>
        <button
          onClick={toggleFullscreen}
          className="rounded-lg border border-[#243044] bg-[#0F172A]/95 p-1.5 text-[#CBD5E1] hover:text-white hover:border-[#6366F1] transition-colors"
          title="Layar Penuh"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Status Legend Popover */}
      {legendOpen && (
        <div className="absolute top-12 right-3 z-20 w-72 rounded-xl border border-[#243044] bg-[#0F172A]/98 p-3.5 shadow-xl">
          <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-[#243044]">
            <span className="text-xs font-semibold text-[#F8FAFC]">12-State Visual Indicators</span>
            <button onClick={() => setLegendOpen(false)} className="text-xs text-[#94A3B8] hover:text-white">
              Tutup
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            {(Object.keys(STATUS_LABELS) as AgentStatus[]).map((st) => (
              <div key={st} className="flex items-center gap-2 py-0.5">
                <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: STATUS_COLORS[st] }} />
                <span className="text-[#CBD5E1] truncate">{STATUS_LABELS[st]}</span>
              </div>
            ))}
          </div>
          <p className="mt-2.5 pt-2 border-t border-[#243044] text-[11px] text-[#94A3B8]">
            Gelembung di atas kepala dan area ruangan dapat diklik langsung di tampilan 3D.
          </p>
        </div>
      )}

      {/* Spotlight Close-Up Caption (when Auto Close-Up Tour or Prev/Next Step is active) */}
      {spotlightAgentId && (() => {
        const spProfile = AGENT_PROFILES[spotlightAgentId];
        const spState = agentStates[spotlightAgentId];
        const spSocial = spState.socialActivity ?? 'DESK';
        return (
          <div className="pointer-events-auto absolute top-14 left-1/2 -translate-x-1/2 z-20 rounded-xl border border-[#243044] bg-[#0F172A]/95 px-3.5 py-2 shadow-2xl flex items-center gap-3 max-w-[92vw]">
            <div
              className="w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold text-white shrink-0"
              style={{ backgroundColor: spProfile.accentColor }}
            >
              {spProfile.name.slice(0, 2)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-bold text-white">{spProfile.name}</span>
                <span className="text-[#64748B]">·</span>
                <span className="text-[#CBD5E1]">{spProfile.shortTitle}</span>
                <span className="text-[#64748B]">·</span>
                <span className="font-mono text-[11px]" style={{ color: STATUS_COLORS[spState.status] }}>
                  {SOCIAL_ACTIVITY_LABELS[spSocial]}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1 ml-1 shrink-0">
              <button
                onClick={() => stepCloseUp(-1)}
                className="p-1 rounded bg-[#111827] text-[#CBD5E1] hover:text-white"
                title="AI Sebelumnya"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setTourActive((v) => !v)}
                className="p-1 rounded bg-[#6366F1] text-white hover:bg-[#5558E6]"
                title={tourActive ? 'Jeda Close-Up Tour' : 'Lanjutkan Tour'}
              >
                {tourActive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={() => stepCloseUp(1)}
                className="p-1 rounded bg-[#111827] text-[#CBD5E1] hover:text-white"
                title="AI Berikutnya"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => {
                  setTourActive(false);
                  selectEmployeeIn3D(spotlightAgentId, true);
                }}
                className="ml-1 px-2 py-1 rounded border border-[#243044] bg-[#111827] text-[11px] text-[#F8FAFC] hover:border-[#6366F1] whitespace-nowrap"
              >
                Profil
              </button>
              <button
                onClick={() => {
                  setTourActive(false);
                  setSpotlightAgentId(null);
                  setCameraPreset('full-office');
                }}
                className="px-2 py-1 rounded text-[11px] text-[#94A3B8] hover:text-white whitespace-nowrap"
              >
                Full
              </button>
            </div>
          </div>
        );
      })()}

      {/* Hover Employee Tooltip */}
      {hoveredProfile && hoveredState && tooltipPos && (
        <div
          className="pointer-events-none fixed z-30 w-64 rounded-lg border border-[#243044] bg-[#0F172A]/98 p-3 shadow-2xl"
          style={{
            left: Math.min(tooltipPos.x + 16, window.innerWidth - 275),
            top: Math.min(tooltipPos.y + 16, window.innerHeight - 170),
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-white">{hoveredProfile.name}</span>
            <span className="text-[11px] font-mono text-[#94A3B8]">{hoveredProfile.employeeCode}</span>
          </div>
          <div className="text-xs text-[#94A3B8] mt-0.5">{hoveredProfile.title}</div>
          <div className="mt-2 pt-2 border-t border-[#243044] flex items-center justify-between text-xs">
            <span className="font-medium" style={{ color: STATUS_COLORS[hoveredState.status] }}>
              {STATUS_LABELS[hoveredState.status]}
            </span>
            <span className="font-mono tabular-nums text-[#CBD5E1]">{hoveredState.progress}%</span>
          </div>
          <div className="mt-1 text-[11px] text-[#F59E0B] font-medium">
            {SOCIAL_ACTIVITY_LABELS[hoveredState.socialActivity ?? 'DESK']}
          </div>
          {hoveredTask && (
            <div className="mt-1 text-[11px] text-[#CBD5E1] line-clamp-2">
              {hoveredTask.priority} · {hoveredTask.title}
            </div>
          )}
        </div>
      )}

      {/* WebGL Context Lost Fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#080C14]/95 p-6">
          <div className="max-w-md rounded-xl border border-[#243044] bg-[#111827] p-6 text-center">
            <h3 className="text-base font-semibold text-white">Konteks WebGL Terhenti</h3>
            <p className="mt-2 text-xs text-[#94A3B8]">
              GPU/browser mereset konteks rendering 3D. Muat ulang halaman atau turunkan kualitas grafis ke LOW.
            </p>
          </div>
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
      <div className="pointer-events-none fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center w-[min(920px,94vw)] lg:left-[calc(50%+120px)]">
        <button
          onClick={() => setDockCollapsed((v) => !v)}
          className="pointer-events-auto mb-1.5 rounded-md border border-[#243044] bg-[#0F172A]/95 px-3 py-1 text-[11px] font-medium text-[#CBD5E1] hover:text-white flex items-center gap-1.5 transition-colors"
        >
          {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{dockCollapsed ? 'Tampilkan Kontrol 3D (H)' : 'Sembunyikan Kontrol (H)'}</span>
        </button>

        {!dockCollapsed && (
          <div className="pointer-events-auto w-full rounded-xl border border-[#243044] bg-[#0F172A]/95 px-3 py-2.5 shadow-2xl flex flex-wrap items-center justify-between gap-2">
            {/* Camera Presets + Close-Up Tour */}
            <div className="flex items-center gap-1 overflow-x-auto">
              <button
                onClick={() => {
                  setTourActive(false);
                  setSpotlightAgentId(null);
                  setCameraPreset('full-office');
                }}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                  cameraPreset === 'full-office' && !spotlightAgentId
                    ? 'bg-[#6366F1] text-white'
                    : 'bg-[#111827] text-[#CBD5E1] hover:text-white'
                }`}
              >
                Full Office
              </button>
              <button
                onClick={() => {
                  setTourActive(false);
                  setSpotlightAgentId(null);
                  setCameraPreset('top-down');
                }}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors flex items-center gap-1 ${
                  cameraPreset === 'top-down' && !spotlightAgentId
                    ? 'bg-[#6366F1] text-white'
                    : 'bg-[#111827] text-[#CBD5E1] hover:text-white'
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
                <span>Top-Down</span>
              </button>
              <button
                onClick={() => setTourActive((v) => !v)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors flex items-center gap-1 border ${
                  tourActive
                    ? 'border-[#F59E0B] bg-[#F59E0B]/20 text-[#FCD34D]'
                    : 'border-[#243044] bg-[#111827] text-[#CBD5E1] hover:text-white'
                }`}
                title="Kamera Close-Up Bergantian ke Tiap Karyawan AI"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{tourActive ? 'Pause Tour' : 'Close-Up Tour'}</span>
              </button>
              <button
                onClick={() => {
                  setTourActive(false);
                  setSpotlightAgentId(null);
                  setCameraPreset('full-office');
                }}
                className="px-2 py-1.5 rounded-md text-xs bg-[#111827] text-[#94A3B8] hover:text-white whitespace-nowrap flex items-center gap-1"
                title="Reset Kamera Isometrik"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Room Selector (including Ruang Rapat & Lobby & Ngopi) */}
            <div className="flex items-center gap-1 overflow-x-auto">
              {ROOM_ORDER.map((rId) => {
                const room = OFFICE_ROOMS[rId];
                const active = cameraPreset === rId && !spotlightAgentId;
                return (
                  <button
                    key={rId}
                    onClick={() => {
                      setTourActive(false);
                      setSpotlightAgentId(null);
                      selectRoomIn3D(rId);
                    }}
                    className={`px-2 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors border ${
                      active
                        ? 'border-[#6366F1] bg-[#1E293B] text-white'
                        : 'border-transparent bg-[#111827] text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    {room.code}
                  </button>
                );
              })}
            </div>

            {/* Quick Employee Focus & Quality & Feed Toggle */}
            <div className="flex items-center gap-1.5 ml-auto">
              <select
                aria-label="Fokus Karyawan AI"
                value={selectedAgentId ?? spotlightAgentId ?? ''}
                onChange={(e) => {
                  if (e.target.value) {
                    setTourActive(false);
                    setSpotlightAgentId(null);
                    const id = e.target.value as AgentId;
                    setTourIndex(AGENT_ORDER.indexOf(id));
                    selectEmployeeIn3D(id, true);
                  }
                }}
                className="rounded-md border border-[#243044] bg-[#111827] px-2 py-1.5 text-xs text-[#F8FAFC] focus:outline-none focus:border-[#6366F1]"
              >
                <option value="">Fokus AI...</option>
                {AGENT_ORDER.map((id) => (
                  <option key={id} value={id}>
                    {id} ({AGENT_PROFILES[id].shortTitle})
                  </option>
                ))}
              </select>

              {/* Compact Day/Night Cycle Selector (Auto System Time or Preview Phase) */}
              <div className="flex items-center gap-1 rounded-md border border-[#243044] bg-[#111827] px-2 py-1 text-xs">
                <PhaseIcon className={`w-3.5 h-3.5 ${phaseInfo.isNight ? 'text-[#818CF8]' : 'text-[#FBBF24]'}`} />
                <select
                  aria-label="Siklus Waktu Pencahayaan 3D"
                  value={
                    (settings.lightingMode ?? 'AUTO_SYSTEM_TIME') === 'AUTO_SYSTEM_TIME'
                      ? 'AUTO'
                      : [6, 9, 13, 18, 22].includes(settings.manualHour ?? 12)
                        ? String(settings.manualHour)
                        : 'CUSTOM'
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === 'AUTO') {
                      updateSettings({ lightingMode: 'AUTO_SYSTEM_TIME' });
                    } else if (val !== 'CUSTOM') {
                      updateSettings({ lightingMode: 'MANUAL_TIME', manualHour: Number(val) });
                    }
                  }}
                  className="bg-transparent text-xs text-[#F8FAFC] focus:outline-none"
                >
                  <option value="AUTO" className="bg-[#111827]">Auto (Jam Sistem)</option>
                  <option value="6" className="bg-[#111827]">Fajar (06:00)</option>
                  <option value="9" className="bg-[#111827]">Pagi (09:00)</option>
                  <option value="13" className="bg-[#111827]">Siang (13:00)</option>
                  <option value="18" className="bg-[#111827]">Senja (18:00)</option>
                  <option value="22" className="bg-[#111827]">Malam (22:00)</option>
                  {(settings.lightingMode ?? 'AUTO_SYSTEM_TIME') === 'MANUAL_TIME' &&
                    ![6, 9, 13, 18, 22].includes(settings.manualHour ?? 12) && (
                      <option value="CUSTOM" className="bg-[#111827]">
                        Manual ({phaseInfo.formattedTime})
                      </option>
                    )}
                </select>
              </div>

              <div className="flex items-center gap-1 rounded-md border border-[#243044] bg-[#111827] px-2 py-1 text-xs">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#94A3B8]" />
                <select
                  aria-label="Kualitas Grafis 3D"
                  value={settings.graphicsQuality}
                  onChange={(e) => updateSettings({ graphicsQuality: e.target.value as GraphicsQuality })}
                  className="bg-transparent text-xs text-[#F8FAFC] focus:outline-none"
                >
                  <option value="LOW" className="bg-[#111827]">LOW</option>
                  <option value="MEDIUM" className="bg-[#111827]">MEDIUM</option>
                  <option value="HIGH" className="bg-[#111827]">HIGH</option>
                  <option value="ULTRA" className="bg-[#111827]">ULTRA</option>
                </select>
              </div>

              <button
                onClick={onToggleActivityFeed}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap flex items-center gap-1.5 border transition-colors ${
                  showActivityFeed
                    ? 'border-[#6366F1] bg-[#6366F1]/20 text-white'
                    : 'border-[#243044] bg-[#111827] text-[#CBD5E1] hover:text-white'
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Log &amp; Diskusi</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
