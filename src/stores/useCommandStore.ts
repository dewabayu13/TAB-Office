import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { AGENT_ORDER, AGENT_PROFILES } from '../data/employees';
import {
  INITIAL_ACTIVITIES,
  INITIAL_AGENT_DISCUSSIONS,
  INITIAL_AGENT_STATES,
  INITIAL_APPROVALS,
  INITIAL_AUDIT_LOGS,
  INITIAL_CONVERSATIONS,
  INITIAL_KNOWLEDGE,
  INITIAL_NOTIFICATIONS,
  INITIAL_PROJECTS,
  INITIAL_REPORTS,
  INITIAL_SETTINGS,
  INITIAL_TASKS,
} from '../data/seedData';
import { fetchAiStatus, generateSimulatedAgentReply, sendLiveAgentChat } from '../services/ai/adapters';
import { evaluateOperationalDecision } from '../services/governance/nadiaDecisionEngine';
import {
  ActivityEvent,
  AgentDiscussionEntry,
  AgentId,
  AgentRuntimeState,
  AgentStatus,
  AIProviderType,
  AppSettings,
  ApprovalDecisionType,
  ApprovalRequestItem,
  AuditLogEntry,
  CameraPreset,
  CharacterAppearance,
  ConversationThread,
  KnowledgeEntry,
  NavSection,
  NotificationItem,
  ProjectItem,
  ReportItem,
  RoomId,
  SocialActivityType,
  TaskItem,
  TaskLifecycleStatus,
  TaskPriority,
} from '../types/domain';

export type RightDrawerContent =
  | { type: 'employee'; agentId: AgentId }
  | { type: 'room'; roomId: RoomId }
  | { type: 'report'; reportId: string }
  | { type: 'approval'; approvalId: string }
  | { type: 'task'; taskId: string }
  | null;

interface CommandStoreState {
  // Navigation & UI selection
  activeSection: NavSection;
  selectedAgentId: AgentId | null;
  hoveredAgentId: AgentId | null;
  selectedRoomId: RoomId | null;
  activeConversationId: string;
  rightDrawer: RightDrawerContent;
  cameraPreset: CameraPreset;
  cameraFocusTarget: { type: 'preset'; preset: CameraPreset } | { type: 'agent'; agentId: AgentId } | { type: 'room'; roomId: RoomId };
  cameraTriggerId: number;

  // Server AI Status & Live Chat State (non-persisted)
  geminiConfigured: boolean | null;
  defaultGeminiModel: string;
  pendingConversationIds: Record<string, AgentId[]>;
  conversationErrors: Record<string, string | null>;
  isGeneratingDiscussion: boolean;

  // Domain Data
  settings: AppSettings;
  agentStates: Record<AgentId, AgentRuntimeState>;
  agentCustomizations: Partial<Record<AgentId, CharacterAppearance>>;
  projects: ProjectItem[];
  tasks: TaskItem[];
  reports: ReportItem[];
  approvals: ApprovalRequestItem[];
  conversations: ConversationThread[];
  agentDiscussions: AgentDiscussionEntry[];
  activities: ActivityEvent[];
  notifications: NotificationItem[];
  knowledgeBase: KnowledgeEntry[];
  auditLogs: AuditLogEntry[];

  // UI Actions
  setActiveSection: (section: NavSection) => void;
  setHoveredAgent: (agentId: AgentId | null) => void;
  selectEmployeeIn3D: (agentId: AgentId, focusCamera?: boolean) => void;
  selectRoomIn3D: (roomId: RoomId) => void;
  setCameraPreset: (preset: CameraPreset) => void;
  openReportDrawer: (reportId: string) => void;
  openApprovalDrawer: (approvalId: string) => void;
  openTaskDrawer: (taskId: string) => void;
  closeRightDrawer: () => void;
  setActiveConversationId: (conversationId: string) => void;
  openDirectConversation: (agentId: AgentId) => void;

  // Agent & Simulation Controls
  setAgentStatus: (agentId: AgentId, status: AgentStatus) => void;
  setAgentSocialActivity: (agentId: AgentId, socialActivity: SocialActivityType) => void;
  togglePauseAgent: (agentId: AgentId) => void;
  updateAgentProvider: (agentId: AgentId, provider: AIProviderType, model: string) => void;
  updateAgentCustomization: (agentId: AgentId, partial: Partial<CharacterAppearance>) => void;
  resetAgentCustomization: (agentId: AgentId) => void;
  triggerAgentDiscussion: (agentA?: AgentId, agentB?: AgentId, customTopic?: string) => Promise<void>;
  runSimulationStep: () => void;
  resetSimulation: () => void;

  // Executive Command & Tasks
  issueExecutiveCommand: (payload: {
    instruction: string;
    priority: TaskPriority;
    deadline: string;
    targetAgent: AgentId | 'AUTO_NADIA';
    expectedFormat: string;
    attachmentName?: string;
    costLimitUsd?: number;
  }) => void;
  createTask: (payload: {
    title: string;
    description: string;
    assignedAgent: AgentId;
    priority: TaskPriority;
    deadline: string;
    projectId?: string;
    expectedOutput?: string;
  }) => void;
  updateTaskStatus: (taskId: string, status: TaskLifecycleStatus) => void;
  retryTask: (taskId: string) => void;

  // Approvals & Reports
  submitAgentDecision: (payload: {
    sourceAgent: AgentId;
    title: string;
    description: string;
    priority: TaskPriority;
    budgetImpactUsd?: number;
    touchesExternalCommitment?: boolean;
    touchesSecurityOrPrivacy?: boolean;
    isIrreversible?: boolean;
    relatedTaskId?: string;
    deadline?: string;
  }) => { tier: 'AUTONOMOUS_NADIA' | 'CEO_CRITICAL'; record: ApprovalRequestItem };
  resolveApproval: (approvalId: string, decision: ApprovalDecisionType, ceoNote: string) => void;
  markReportRead: (reportId: string) => void;
  addReportComment: (reportId: string, comment: string) => void;
  updateReportReviewStatus: (reportId: string, status: ReportItem['reviewStatus']) => void;

  // Conversations & Live AI
  sendConversationMessage: (conversationId: string, content: string, attachmentName?: string) => Promise<void>;
  createGroupConversation: (title: string, participants: AgentId[], moderator?: AgentId) => string;
  checkServerAiStatus: () => Promise<void>;
  clearConversationError: (conversationId: string) => void;

  // Knowledge Base & Notifications & Settings
  addKnowledgeEntry: (entry: Omit<KnowledgeEntry, 'id' | 'updatedAt'>) => void;
  deleteKnowledgeEntry: (id: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
}

const nowIso = () => new Date().toISOString();
const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

function makeActivity(a: Omit<ActivityEvent, 'id' | 'timestamp'>): ActivityEvent {
  return { id: uid('ACT'), timestamp: nowIso(), ...a };
}

function mapTaskToAgentStatus(taskStatus: TaskLifecycleStatus): AgentStatus {
  switch (taskStatus) {
    case 'PLANNING':
      return 'THINKING';
    case 'IN_PROGRESS':
      return 'WORKING';
    case 'UNDER_REVIEW':
      return 'REVIEWING';
    case 'WAITING_APPROVAL':
      return 'WAITING_APPROVAL';
    case 'FAILED':
      return 'ERROR';
    case 'COMPLETED':
      return 'COMPLETED';
    case 'BLOCKED':
    case 'REVISION_REQUIRED':
      return 'URGENT';
    default:
      return 'IDLE';
  }
}

const RELAXED_ACTIVITIES: SocialActivityType[] = ['COFFEE', 'MISSION_BOARD', 'SOFA_CHAT', 'CORRIDOR_CHAT'];

const SOCIAL_ACTIVITY_DESCRIPTIONS: Record<SocialActivityType, string> = {
  DESK: 'kembali ke meja kerja',
  COFFEE: 'sedang menikmati kopi di Tempat Ngopi',
  MISSION_BOARD: 'sedang meninjau Company Mission Board',
  SOFA_CHAT: 'sedang berbincang santai di Sofa Lounge',
  MEETING: 'sedang berdiskusi di Ruang Rapat',
  CORRIDOR_CHAT: 'sedang berinteraksi sosial di koridor kantor',
};

function defaultSocialActivityForStatus(status: AgentStatus, agentIdx: number): SocialActivityType {
  if (status === 'COLLABORATING') return agentIdx % 2 === 0 ? 'MEETING' : 'SOFA_CHAT';
  if (status === 'THINKING') return 'MISSION_BOARD';
  if (status === 'IDLE' || status === 'COMPLETED') {
    return RELAXED_ACTIVITIES[agentIdx % RELAXED_ACTIVITIES.length];
  }
  return 'DESK';
}

export const useCommandStore = create<CommandStoreState>()(
  persist(
    (set, get) => ({
      activeSection: 'virtual-office',
      selectedAgentId: null,
      hoveredAgentId: null,
      selectedRoomId: null,
      activeConversationId: INITIAL_CONVERSATIONS[0]?.id ?? 'CONV-DIRECT-NADIA',
      rightDrawer: null,
      cameraPreset: 'full-office',
      cameraFocusTarget: { type: 'preset', preset: 'full-office' },
      cameraTriggerId: 1,

      geminiConfigured: null,
      defaultGeminiModel: 'gemini-4-hydrogen',
      pendingConversationIds: {},
      conversationErrors: {},
      isGeneratingDiscussion: false,

      settings: INITIAL_SETTINGS,
      agentStates: INITIAL_AGENT_STATES,
      agentCustomizations: {},
      projects: INITIAL_PROJECTS,
      tasks: INITIAL_TASKS,
      reports: INITIAL_REPORTS,
      approvals: INITIAL_APPROVALS,
      conversations: INITIAL_CONVERSATIONS,
      agentDiscussions: INITIAL_AGENT_DISCUSSIONS,
      activities: INITIAL_ACTIVITIES,
      notifications: INITIAL_NOTIFICATIONS,
      knowledgeBase: INITIAL_KNOWLEDGE,
      auditLogs: INITIAL_AUDIT_LOGS,

      setActiveSection: (section) => set({ activeSection: section }),
      setHoveredAgent: (agentId) => set({ hoveredAgentId: agentId }),

      selectEmployeeIn3D: (agentId, focusCamera = true) =>
        set((state) => ({
          selectedAgentId: agentId,
          selectedRoomId: AGENT_PROFILES[agentId].roomId,
          rightDrawer: { type: 'employee', agentId },
          ...(focusCamera
            ? {
                cameraFocusTarget: { type: 'agent', agentId },
                cameraTriggerId: state.cameraTriggerId + 1,
              }
            : {}),
        })),

      selectRoomIn3D: (roomId) =>
        set((state) => ({
          selectedRoomId: roomId,
          selectedAgentId: null,
          rightDrawer: { type: 'room', roomId },
          cameraPreset: roomId,
          cameraFocusTarget: { type: 'room', roomId },
          cameraTriggerId: state.cameraTriggerId + 1,
        })),

      setCameraPreset: (preset) =>
        set((state) => ({
          cameraPreset: preset,
          cameraFocusTarget: { type: 'preset', preset },
          cameraTriggerId: state.cameraTriggerId + 1,
        })),

      openReportDrawer: (reportId) =>
        set((state) => ({
          reports: state.reports.map((r) => (r.id === reportId ? { ...r, isRead: true } : r)),
          rightDrawer: { type: 'report', reportId },
        })),

      openApprovalDrawer: (approvalId) =>
        set({
          rightDrawer: { type: 'approval', approvalId },
        }),

      openTaskDrawer: (taskId) =>
        set({
          rightDrawer: { type: 'task', taskId },
        }),

      closeRightDrawer: () => set({ rightDrawer: null, selectedAgentId: null }),

      setActiveConversationId: (conversationId) => set({ activeConversationId: conversationId }),

      openDirectConversation: (agentId) => {
        const state = get();
        const targetId = `CONV-DIRECT-${agentId}`;
        const existing = state.conversations.find(
          (c) =>
            c.id === targetId ||
            (c.type === 'DIRECT' && c.participants.length === 1 && c.participants[0] === agentId)
        );
        if (!existing) {
          const profile = AGENT_PROFILES[agentId];
          const newConv: ConversationThread = {
            id: targetId,
            title: `Direct Line — ${profile.name} (${profile.shortTitle})`,
            type: 'DIRECT',
            participants: [agentId],
            maxRounds: 20,
            currentRound: 0,
            updatedAt: nowIso(),
            messages: [
              {
                id: uid('MSG'),
                senderId: agentId,
                senderName: `${profile.name} (${profile.shortTitle})`,
                content: `Selamat bertugas, Pak Bayu. Saya **${profile.name}** (${profile.title}). Silakan sampaikan instruksi atau pertanyaan terkait bidang **${profile.department}**.`,
                timestamp: nowIso(),
                isSimulated: state.settings.mode === 'DEMO',
              },
            ],
          };
          set({
            conversations: [newConv, ...state.conversations],
            activeConversationId: newConv.id,
            activeSection: 'conversations',
          });
        } else {
          set({
            activeConversationId: existing.id,
            activeSection: 'conversations',
          });
        }
      },

      setAgentStatus: (agentId, status) =>
        set((state) => {
          const prev = state.agentStates[agentId];
          const nextAvailable = status !== 'OFFLINE';
          const newActivity: ActivityEvent = {
            id: uid('ACT'),
            timestamp: nowIso(),
            agentId,
            eventType: 'agent.status.changed',
            message: `${agentId} status diubah ke ${status}${state.settings.mode === 'DEMO' ? ' (Simulasi Manual)' : ''}.`,
            severity:
              status === 'URGENT' || status === 'ERROR'
                ? 'critical'
                : status === 'WAITING_APPROVAL'
                  ? 'warning'
                  : status === 'COMPLETED'
                    ? 'success'
                    : 'info',
          };

          // Ensure contextual items exist if user triggers REPORT_READY or WAITING_APPROVAL manually
          let reports = state.reports;
          let approvals = state.approvals;
          let notifications = state.notifications;
          let auditLogs = state.auditLogs;
          const extraActivities: ActivityEvent[] = [];

          if (
            status === 'REPORT_READY' &&
            !reports.some(
              (r) =>
                !r.isRead &&
                (agentId === 'NADIA' ? r.author === 'NADIA' && !r.compiledFrom?.length : r.compiledFrom?.includes(agentId))
            )
          ) {
            const deptName = AGENT_PROFILES[agentId].department;
            const newReport: ReportItem = {
              id: uid('RPT'),
              title:
                agentId === 'NADIA'
                  ? 'Laporan Konsolidasi Operasional Terpadu (NADIA)'
                  : `Laporan Konsolidasi ${deptName} (via NADIA)`,
              category:
                agentId === 'ORION'
                  ? 'Financial Report'
                  : agentId === 'ATLAS'
                    ? 'Technical Report'
                    : agentId === 'LEXA'
                      ? 'Legal Report'
                      : agentId === 'SAGE'
                        ? 'Research Report'
                        : agentId === 'ARIA'
                          ? 'Creative Report'
                          : agentId === 'NEXUS'
                            ? 'Marketing Report'
                            : agentId === 'SENTINEL'
                              ? 'Audit Report'
                              : 'Executive Report',
              author: 'NADIA',
              compiledFrom: agentId === 'NADIA' ? undefined : [agentId],
              relatedTaskId: prev.currentTaskId ?? 'TSK-SIM',
              executiveSummary:
                agentId === 'NADIA'
                  ? 'Ringkasan konsolidasi lintas divisi yang disusun dan disampaikan langsung oleh COO NADIA kepada CEO.'
                  : `Laporan hasil koordinasi ${agentId} (${deptName}) yang telah diverifikasi dan disampaikan secara terpadu melalui COO NADIA.`,
              findings: [
                `Koordinasi ${agentId} selesai disusun dan diselaraskan dengan standar operasional TAB.`,
                'Seluruh parameter berada pada batas toleransi kerja.',
              ],
              supportingEvidence: ['Data operasional TAB Command Center.'],
              recommendations: ['Tinjau ringkasan konsolidasi NADIA atau lanjutkan ke tahap berikutnya.'],
              risks: ['Risiko non-krusial telah ditangani di bawah koordinasi NADIA.'],
              limitations: state.settings.mode === 'DEMO' ? 'Dihasilkan pada Demo Simulator.' : 'Ringkasan terpadu.',
              reviewStatus: agentId === 'SENTINEL' ? 'SENTINEL_VERIFIED' : 'DRAFT',
              isRead: false,
              createdAt: nowIso(),
              version: 'v1.0',
              ceoComments: [],
            };
            reports = [newReport, ...reports];
            notifications = [
              {
                id: uid('NTF'),
                title: `Laporan Terpadu dari NADIA`,
                message: newReport.title,
                agentId: 'NADIA',
                type: 'REPORT',
                targetSection: 'reports',
                targetEntityId: newReport.id,
                isRead: false,
                createdAt: nowIso(),
              },
              ...notifications,
            ];
            extraActivities.push(
              makeActivity({
                agentId: 'NADIA',
                eventType: 'report.created',
                message:
                  agentId === 'NADIA'
                    ? `NADIA menyampaikan laporan terpadu baru: ${newReport.title}.`
                    : `NADIA mengonsolidasikan hasil kerja ${agentId} menjadi laporan CEO: ${newReport.title}.`,
                severity: 'info',
                relatedEntityId: newReport.id,
              })
            );
          }

          if (status === 'WAITING_APPROVAL') {
            const activeTask = state.tasks.find((t) => t.id === prev.currentTaskId);
            const evaluation = evaluateOperationalDecision({
              sourceAgent: agentId,
              title: activeTask?.title ?? `Permintaan Otorisasi ${AGENT_PROFILES[agentId].department}`,
              description: activeTask?.description ?? `Evaluasi langkah operasional pada departemen ${AGENT_PROFILES[agentId].department}.`,
              priority: activeTask?.priority ?? 'NORMAL',
              budgetImpactUsd: activeTask?.estimatedCostUsd ?? 0,
              autonomousBudgetLimitUsd: state.settings.nadiaAutonomousBudgetUsd ?? 25,
            });

            if (evaluation.tier === 'CEO_CRITICAL') {
              const alreadyPending = approvals.some(
                (a) => (a.escalatedFrom === agentId || (agentId === 'NADIA' && a.requestingAgent === 'NADIA')) && a.status === 'PENDING'
              );
              if (!alreadyPending) {
                const newApp: ApprovalRequestItem = {
                  id: uid('APR'),
                  requestingAgent: 'NADIA',
                  escalatedFrom: agentId === 'NADIA' ? undefined : agentId,
                  handledBy: 'CEO',
                  escalationTier: 'CEO_CRITICAL',
                  relatedTaskId: prev.currentTaskId ?? 'TSK-SIM',
                  title:
                    agentId === 'NADIA'
                      ? 'Eskalasi Krusial NADIA — Otorisasi Eksekutif CEO'
                      : `Eskalasi Krusial NADIA (dari ${agentId}) — Otorisasi CEO`,
                  decisionRequired: `NADIA meneruskan pengajuan berisiko ${evaluation.riskAssessment} dari ${agentId} karena memenuhi kriteria eskalasi strategis CEO.`,
                  background: `Dipicu pada departemen ${AGENT_PROFILES[agentId].department}; conditional policy engine menandai keputusan ini berisiko tinggi.`,
                  availableOptions: ['Approve (Lanjutkan Eksekusi)', 'Request Revision', 'Postpone'],
                  recommendedOption: 'Approve (Lanjutkan Eksekusi)',
                  supportingReasons: evaluation.matchedRules,
                  estimatedImpact: 'Membuka kunci progres tugas terkait setelah otorisasi CEO.',
                  riskAssessment: evaluation.riskAssessment,
                  budgetImpactUsd: activeTask?.estimatedCostUsd ?? 0,
                  policyRulesMatched: evaluation.matchedRules,
                  deadline: '2026-12-02',
                  status: 'PENDING',
                  createdAt: nowIso(),
                };
                approvals = [newApp, ...approvals];
                notifications = [
                  {
                    id: uid('NTF'),
                    title: `Eskalasi Krusial NADIA: ${agentId}`,
                    message: newApp.title,
                    agentId: 'NADIA',
                    type: 'APPROVAL',
                    targetSection: 'approvals',
                    targetEntityId: newApp.id,
                    isRead: false,
                    createdAt: nowIso(),
                  },
                  ...notifications,
                ];
                extraActivities.push(
                  makeActivity({
                    agentId: 'NADIA',
                    eventType: 'approval.requested',
                    message: `NADIA mengeskalasi keputusan krusial dari ${agentId} ke CEO (${newApp.id} · ${evaluation.matchedRules[0]}).`,
                    severity: 'warning',
                    relatedEntityId: newApp.id,
                  })
                );
              }
            } else {
              const autoApp: ApprovalRequestItem = {
                id: uid('APR'),
                requestingAgent: 'NADIA',
                escalatedFrom: agentId === 'NADIA' ? undefined : agentId,
                handledBy: 'NADIA',
                escalationTier: 'AUTONOMOUS_NADIA',
                relatedTaskId: prev.currentTaskId ?? 'TSK-SIM',
                title: `Keputusan Non-Krusial — ${agentId}: ${activeTask?.title ?? AGENT_PROFILES[agentId].department}`,
                decisionRequired: `Permintaan taktis ${agentId} (${AGENT_PROFILES[agentId].department}) diklasifikasikan non-krusial.`,
                background: evaluation.resolutionSummary,
                availableOptions: ['Disetujui Mandiri oleh NADIA'],
                recommendedOption: 'Disetujui Mandiri oleh NADIA',
                supportingReasons: evaluation.matchedRules,
                estimatedImpact: 'Eksekusi tim berjalan lancar tanpa membebani antrean keputusan CEO.',
                riskAssessment: evaluation.riskAssessment,
                budgetImpactUsd: activeTask?.estimatedCostUsd ?? 0,
                policyRulesMatched: evaluation.matchedRules,
                deadline: '2026-12-02',
                status: 'NADIA_HANDLED',
                decidedAt: nowIso(),
                ceoNote: evaluation.resolutionSummary,
                createdAt: nowIso(),
              };
              approvals = [autoApp, ...approvals];
              auditLogs = [
                {
                  id: uid('AUD'),
                  timestamp: nowIso(),
                  actor: 'NADIA (TAB-AI-001)',
                  action: `AUTONOMOUS_DECISION_${evaluation.riskAssessment}`,
                  target: `${autoApp.id} (${agentId})`,
                  severity: evaluation.riskAssessment,
                  details: `${evaluation.resolutionSummary} Aturan: ${evaluation.matchedRules.join('; ')}`,
                  verifiedBySentinel: true,
                },
                ...auditLogs,
              ];
              extraActivities.push(
                makeActivity({
                  agentId: 'NADIA',
                  eventType: 'approval.resolved',
                  message: `NADIA menangani mandiri keputusan non-krusial ${agentId} (${autoApp.id}) tanpa bertanya kepada CEO.`,
                  severity: 'success',
                  relatedEntityId: autoApp.id,
                })
              );
            }
          }

          const nextSocialActivity = defaultSocialActivityForStatus(status, AGENT_ORDER.indexOf(agentId));

          return {
            agentStates: {
              ...state.agentStates,
              [agentId]: {
                ...prev,
                status,
                socialActivity: nextSocialActivity,
                isAvailable: nextAvailable,
                isPaused: status === 'OFFLINE' ? true : prev.isPaused,
                errorMessage: status === 'ERROR' ? 'Simulasi gangguan koneksi adapter API / timeout eksekusi.' : undefined,
              },
            },
            reports,
            approvals,
            notifications,
            auditLogs,
            activities: [...extraActivities, newActivity, ...state.activities].slice(0, 80),
          };
        }),

      setAgentSocialActivity: (agentId, socialActivity) =>
        set((state) => {
          const prev = state.agentStates[agentId];
          if (!prev) return state;
          const nextStatus: AgentStatus =
            socialActivity === 'DESK' && (prev.status === 'IDLE' || prev.status === 'COLLABORATING')
              ? 'WORKING'
              : socialActivity === 'MEETING'
                ? 'COLLABORATING'
                : socialActivity === 'MISSION_BOARD' && prev.status === 'WORKING'
                  ? 'THINKING'
                  : (socialActivity === 'COFFEE' || socialActivity === 'SOFA_CHAT' || socialActivity === 'CORRIDOR_CHAT') &&
                      prev.status === 'WORKING'
                    ? 'IDLE'
                    : prev.status;

          return {
            agentStates: {
              ...state.agentStates,
              [agentId]: {
                ...prev,
                socialActivity,
                status: nextStatus,
              },
            },
            activities: [
              makeActivity({
                agentId,
                eventType: 'agent.status.changed',
                message: `${agentId} ${SOCIAL_ACTIVITY_DESCRIPTIONS[socialActivity]}.`,
                severity: 'info',
              }),
              ...state.activities,
            ].slice(0, 80),
          };
        }),

      togglePauseAgent: (agentId) =>
        set((state) => {
          const prev = state.agentStates[agentId];
          const nextPaused = !prev.isPaused;
          const nextStatus: AgentStatus = nextPaused ? 'OFFLINE' : 'IDLE';
          const nextSocial: SocialActivityType = nextPaused ? 'DESK' : 'COFFEE';
          return {
            agentStates: {
              ...state.agentStates,
              [agentId]: {
                ...prev,
                isPaused: nextPaused,
                isAvailable: !nextPaused,
                status: nextStatus,
                socialActivity: nextSocial,
              },
            },
            activities: [
              makeActivity({
                agentId,
                eventType: 'agent.status.changed',
                message: nextPaused ? `${agentId} dijeda (Paused / Offline) oleh CEO.` : `${agentId} diaktifkan kembali oleh CEO.`,
                severity: 'info',
              }),
              ...state.activities,
            ].slice(0, 80),
          };
        }),

      updateAgentProvider: (agentId, provider, model) =>
        set((state) => ({
          agentStates: {
            ...state.agentStates,
            [agentId]: { ...state.agentStates[agentId], provider, model },
          },
          auditLogs: [
            {
              id: uid('AUD'),
              timestamp: nowIso(),
              actor: 'CEO-000 (Bayu Rizki Maulana)',
              action: 'UPDATE_AGENT_PROVIDER',
              target: `${agentId} -> ${provider}/${model}`,
              severity: 'LOW',
              details: `Konfigurasi adapter AI ${agentId} diperbarui.`,
              verifiedBySentinel: true,
            },
            ...state.auditLogs,
          ],
        })),

      updateAgentCustomization: (agentId, partial) =>
        set((state) => {
          const base = AGENT_PROFILES[agentId].appearance;
          const prev = state.agentCustomizations[agentId] ?? base;
          return {
            agentCustomizations: {
              ...state.agentCustomizations,
              [agentId]: { ...prev, ...partial },
            },
          };
        }),

      resetAgentCustomization: (agentId) =>
        set((state) => {
          const next = { ...state.agentCustomizations };
          delete next[agentId];
          return { agentCustomizations: next };
        }),

      triggerAgentDiscussion: async (agentAArg, agentBArg, customTopic) => {
        const state = get();
        if (state.isGeneratingDiscussion) return;

        const activePool = AGENT_ORDER.filter((id) => !state.agentStates[id].isPaused && state.agentStates[id].status !== 'OFFLINE');
        const pool = activePool.length >= 2 ? activePool : AGENT_ORDER;

        const pickedA = agentAArg ?? pool[Math.floor(Math.random() * pool.length)];
        const remaining = pool.filter((id) => id !== pickedA);
        const pickedB = agentBArg ?? remaining[Math.floor(Math.random() * remaining.length)];

        const profileA = AGENT_PROFILES[pickedA];
        const profileB = AGENT_PROFILES[pickedB];
        const socialA = state.agentStates[pickedA].socialActivity ?? 'DESK';
        const locationLabel =
          socialA === 'COFFEE'
            ? 'Tempat Ngopi (Coffee Bar)'
            : socialA === 'SOFA_CHAT'
              ? 'Sofa Lounge'
              : socialA === 'MEETING'
                ? 'Ruang Rapat'
                : socialA === 'MISSION_BOARD'
                  ? 'Area Mission Board'
                  : socialA === 'CORRIDOR_CHAT'
                    ? 'Koridor Utama'
                    : profileA.roomName;

        const defaultTopics: Array<[string, string, string]> = [
          [
            `Sinkronisasi ${profileA.department} & ${profileB.department}`,
            `${pickedB}, bagaimana kesiapan deliverable di ${profileB.department} agar target SIMDES-TAB minggu ini tetap sesuai jadwal?`,
            `Progres berjalan lancar, ${pickedA}. Saya sedang menyelaraskan hasil ${profileB.shortTitle} agar langsung terhubung dengan kebutuhan ${profileA.department}.`,
          ],
          [
            'Evaluasi Kualitas & Mitigasi Risiko Operasional',
            `${pickedB}, sebelum laporan naik ke meja Pak Bayu, adakah celah validasi atau potensi bottleneck yang perlu kita tutup bersama?`,
            `Ada satu catatan kecil yang sedang saya periksa ulang, ${pickedA}. Setelah verifikasi silang selesai, hasilnya langsung kita kunci di audit log.`,
          ],
          [
            'Optimasi Alur Kerja & Pengalaman Pengguna',
            `${pickedB}, dari sudut pandang ${profileA.shortTitle}, saya melihat peluang penyederhanaan alur kerja antar divisi agar eksekusi lebih presisi.`,
            `Setuju, ${pickedA}. Pendekatan modular itu akan memangkas waktu koordinasi tanpa mengorbankan akurasi data dan kepatuhan standar.`,
          ],
        ];
        const chosen = defaultTopics[Math.floor(Math.random() * defaultTopics.length)];
        const topic = customTopic?.trim() || chosen[0];

        if (state.settings.mode === 'LIVE' && state.geminiConfigured) {
          set({ isGeneratingDiscussion: true });
          try {
            const firstTurn = await sendLiveAgentChat({
              agentId: pickedA,
              message: `Berikan 1 kalimat atau 2 kalimat singkat dalam Bahasa Indonesia formal saat Anda (${pickedA}) memulai diskusi internal dengan rekan Anda ${pickedB} (${profileB.title}) di ${locationLabel} mengenai topik: "${topic}".`,
              model: state.defaultGeminiModel,
              history: [],
              conversationType: 'DIRECT',
              conversationTitle: topic,
              participants: [pickedA, pickedB],
            });

            const secondTurn = await sendLiveAgentChat({
              agentId: pickedB,
              message: `${pickedA} baru saja berkata kepada Anda di ${locationLabel}: "${firstTurn.reply}"\nBerikan balasan 1-2 kalimat singkat yang konstruktif sesuai peran Anda sebagai ${profileB.title}.`,
              model: state.defaultGeminiModel,
              history: [],
              conversationType: 'DIRECT',
              conversationTitle: topic,
              participants: [pickedA, pickedB],
            });

            const ts = nowIso();
            const entry: AgentDiscussionEntry = {
              id: uid('DSC'),
              timestamp: ts,
              participants: [pickedA, pickedB],
              topic,
              location: locationLabel,
              mode: 'LIVE_AI',
              messages: [
                { id: uid('DMSG'), agentId: pickedA, text: firstTurn.reply, timestamp: ts },
                { id: uid('DMSG'), agentId: pickedB, text: secondTurn.reply, timestamp: nowIso() },
              ],
            };
            set((s) => ({
              isGeneratingDiscussion: false,
              agentDiscussions: [entry, ...s.agentDiscussions].slice(0, 40),
              activities: [
                makeActivity({
                  agentId: pickedA,
                  eventType: 'agent.status.changed',
                  message: `${pickedA} dan ${pickedB} berdiskusi (Live AI) di ${locationLabel}: "${topic}".`,
                  severity: 'info',
                }),
                ...s.activities,
              ].slice(0, 80),
            }));
            return;
          } catch {
            // Fall through smoothly to contextual fallback if Gemini request hits rate/network limit
            set({ isGeneratingDiscussion: false });
          }
        }

        const ts = nowIso();
        const fallbackEntry: AgentDiscussionEntry = {
          id: uid('DSC'),
          timestamp: ts,
          participants: [pickedA, pickedB],
          topic,
          location: locationLabel,
          mode: 'DEMO',
          messages: [
            { id: uid('DMSG'), agentId: pickedA, text: chosen[1], timestamp: ts },
            { id: uid('DMSG'), agentId: pickedB, text: chosen[2], timestamp: ts },
          ],
        };
        set((s) => ({
          isGeneratingDiscussion: false,
          agentDiscussions: [fallbackEntry, ...s.agentDiscussions].slice(0, 40),
          activities: [
            makeActivity({
              agentId: pickedA,
              eventType: 'agent.status.changed',
              message: `${pickedA} & ${pickedB} berdiskusi di ${locationLabel}: "${topic}".`,
              severity: 'info',
            }),
            ...s.activities,
          ].slice(0, 80),
        }));
      },

      runSimulationStep: () =>
        set((state) => {
          if (!state.settings.autoSimulationTick) return state;

          const updatedStates = { ...state.agentStates };
          let updatedTasks = state.tasks;
          let updatedReports = state.reports;
          let updatedNotifications = state.notifications;
          const newEvents: ActivityEvent[] = [];

          // Smoothly progress active tasks in DEMO mode
          if (state.settings.mode === 'DEMO') {
            updatedTasks = [...state.tasks];
            for (const id of AGENT_ORDER) {
              const st = updatedStates[id];
              if (st.isPaused || st.status === 'OFFLINE') continue;

              if (st.status === 'WORKING' || st.status === 'RESEARCHING' || st.status === 'THINKING') {
                const nextProg = Math.min(100, st.progress + 4);
                updatedStates[id] = {
                  ...st,
                  progress: nextProg,
                  metrics: {
                    ...st.metrics,
                    tokensUsed: st.metrics.tokensUsed + 120,
                    estimatedCostUsd: Number((st.metrics.estimatedCostUsd + 0.002).toFixed(3)),
                  },
                };

                if (st.currentTaskId) {
                  updatedTasks = updatedTasks.map((t) =>
                    t.id === st.currentTaskId ? { ...t, progress: nextProg, actualCostUsd: Number((t.actualCostUsd + 0.002).toFixed(3)) } : t
                  );
                }

                if (nextProg === 100) {
                  updatedStates[id] = { ...updatedStates[id], status: 'REPORT_READY', socialActivity: 'DESK' };
                  const alreadyUnread = updatedReports.some(
                    (r) => !r.isRead && (id === 'NADIA' ? r.author === 'NADIA' : r.compiledFrom?.includes(id))
                  );
                  if (!alreadyUnread) {
                    const deptName = AGENT_PROFILES[id].department;
                    const consolidatedRpt: ReportItem = {
                      id: uid('RPT'),
                      title: `Laporan Konsolidasi ${deptName} (via NADIA)`,
                      category:
                        id === 'ORION'
                          ? 'Financial Report'
                          : id === 'ATLAS'
                            ? 'Technical Report'
                            : id === 'LEXA'
                              ? 'Legal Report'
                              : id === 'SAGE'
                                ? 'Research Report'
                                : id === 'ARIA'
                                  ? 'Creative Report'
                                  : id === 'NEXUS'
                                    ? 'Marketing Report'
                                    : id === 'SENTINEL'
                                      ? 'Audit Report'
                                      : 'Executive Report',
                      author: 'NADIA',
                      compiledFrom: id === 'NADIA' ? undefined : [id],
                      relatedTaskId: st.currentTaskId ?? 'TSK-SIM',
                      executiveSummary: `Disampaikan oleh COO NADIA setelah ${id} menyelesaikan tugas 100% dan menyelaraskan output dengan divisi terkait.`,
                      findings: [`Tugas ${deptName} mencapai 100% sesuai target operasional.`],
                      supportingEvidence: ['Log simulasi progres TAB Command Center.'],
                      recommendations: ['Siap ditinjau oleh CEO melalui ringkasan terpadu NADIA.'],
                      risks: ['Penyesuaian minor telah ditangani mandiri oleh NADIA.'],
                      limitations: 'Dihasilkan otomatis oleh Demo Simulator.',
                      reviewStatus: id === 'SENTINEL' ? 'SENTINEL_VERIFIED' : 'DRAFT',
                      isRead: false,
                      createdAt: nowIso(),
                      version: 'v1.0',
                      ceoComments: [],
                    };
                    updatedReports = [consolidatedRpt, ...updatedReports];
                    updatedNotifications = [
                      {
                        id: uid('NTF'),
                        title: `Laporan Terpadu NADIA (${id})`,
                        message: consolidatedRpt.title,
                        agentId: 'NADIA',
                        type: 'REPORT',
                        targetSection: 'reports',
                        targetEntityId: consolidatedRpt.id,
                        isRead: false,
                        createdAt: nowIso(),
                      },
                      ...updatedNotifications,
                    ];
                  }
                  newEvents.push({
                    id: uid('ACT'),
                    timestamp: nowIso(),
                    agentId: 'NADIA',
                    eventType: 'task.completed',
                    message:
                      id === 'NADIA'
                        ? `NADIA menyelesaikan orkestrasi 100% dan menyiapkan laporan terpadu CEO.`
                        : `${id} mencapai progres 100%; hasilnya telah dikonsolidasikan NADIA untuk laporan CEO.`,
                    severity: 'success',
                  });
                }
              }
            }
          }

          // Rotate 1 relaxed/social employee every tick (~6s) to keep office lively
          const tickSlot = Math.floor(Date.now() / 6000);
          const candidatePool = AGENT_ORDER.filter((id) => {
            const st = updatedStates[id];
            return (
              !st.isPaused &&
              st.status !== 'OFFLINE' &&
              st.status !== 'URGENT' &&
              st.status !== 'ERROR' &&
              (st.status === 'IDLE' ||
                st.status === 'THINKING' ||
                st.status === 'COLLABORATING' ||
                st.status === 'COMPLETED' ||
                st.status === 'WAITING_APPROVAL')
            );
          });

          let nextDiscussions = state.agentDiscussions;
          if (candidatePool.length > 0 && tickSlot % 2 === 0) {
            const moverId = candidatePool[(tickSlot / 2) % candidatePool.length];
            const mover = updatedStates[moverId];
            const cycle: SocialActivityType[] = ['COFFEE', 'MISSION_BOARD', 'SOFA_CHAT', 'MEETING', 'CORRIDOR_CHAT', 'DESK'];
            const currentIdx = cycle.indexOf(mover.socialActivity ?? 'DESK');
            const nextSocial = cycle[(currentIdx + 1) % cycle.length];
            updatedStates[moverId] = {
              ...mover,
              socialActivity: nextSocial,
            };
            newEvents.push({
              id: uid('ACT'),
              timestamp: nowIso(),
              agentId: moverId,
              eventType: 'agent.status.changed',
              message: `${moverId} ${SOCIAL_ACTIVITY_DESCRIPTIONS[nextSocial]}.`,
              severity: 'info',
            });

            // Every 6 ticks (~36s) also log an ambient inter-agent discussion at their shared spot
            if (tickSlot % 6 === 0) {
              const peerId =
                candidatePool.find((id) => id !== moverId && updatedStates[id].socialActivity === nextSocial) ??
                AGENT_ORDER[(AGENT_ORDER.indexOf(moverId) + 1) % AGENT_ORDER.length];
              const locName =
                nextSocial === 'COFFEE'
                  ? 'Tempat Ngopi (Coffee Bar)'
                  : nextSocial === 'SOFA_CHAT'
                    ? 'Sofa Lounge'
                    : nextSocial === 'MEETING'
                      ? 'Ruang Rapat'
                      : nextSocial === 'MISSION_BOARD'
                        ? 'Area Mission Board'
                        : nextSocial === 'CORRIDOR_CHAT'
                          ? 'Koridor Utama'
                          : AGENT_PROFILES[moverId].roomName;
              const pMover = AGENT_PROFILES[moverId];
              const pPeer = AGENT_PROFILES[peerId];
              const ts = nowIso();
              const autoEntry: AgentDiscussionEntry = {
                id: uid('DSC'),
                timestamp: ts,
                participants: [moverId, peerId],
                topic: `Koordinasi Cepat ${pMover.shortTitle} ↔ ${pPeer.shortTitle}`,
                location: locName,
                mode: 'AUTO',
                messages: [
                  {
                    id: uid('DMSG'),
                    agentId: moverId,
                    text: `${peerId}, saya sedang menyelaraskan progres ${pMover.department}. Bagaimana kesiapan output dari tim ${pPeer.department}?`,
                    timestamp: ts,
                  },
                  {
                    id: uid('DMSG'),
                    agentId: peerId,
                    text:
                      peerId === 'NADIA' || moverId === 'NADIA'
                        ? `Aman. Hal teknis non-krusial langsung kita bereskan di sini agar laporan terpadu ke Pak Bayu tetap bersih.`
                        : `Aman, ${moverId}. Semua parameter kunci terjaga dan siap kita kirim ke NADIA untuk laporan terpadu Pak Bayu.`,
                    timestamp: ts,
                  },
                ],
              };
              nextDiscussions = [autoEntry, ...state.agentDiscussions].slice(0, 40);
            }
          }

          if (newEvents.length === 0) {
            return { agentStates: updatedStates, tasks: updatedTasks, reports: updatedReports, notifications: updatedNotifications };
          }
          return {
            agentStates: updatedStates,
            tasks: updatedTasks,
            reports: updatedReports,
            notifications: updatedNotifications,
            agentDiscussions: nextDiscussions,
            activities: [...newEvents, ...state.activities].slice(0, 80),
          };
        }),

      resetSimulation: () =>
        set({
          settings: INITIAL_SETTINGS,
          agentStates: INITIAL_AGENT_STATES,
          agentCustomizations: {},
          projects: INITIAL_PROJECTS,
          tasks: INITIAL_TASKS,
          reports: INITIAL_REPORTS,
          approvals: INITIAL_APPROVALS,
          conversations: INITIAL_CONVERSATIONS,
          agentDiscussions: INITIAL_AGENT_DISCUSSIONS,
          activities: INITIAL_ACTIVITIES,
          notifications: INITIAL_NOTIFICATIONS,
          knowledgeBase: INITIAL_KNOWLEDGE,
          auditLogs: INITIAL_AUDIT_LOGS,
          selectedAgentId: null,
          selectedRoomId: null,
          activeConversationId: INITIAL_CONVERSATIONS[0]?.id ?? 'CONV-DIRECT-NADIA',
          rightDrawer: null,
        }),

      issueExecutiveCommand: ({ instruction, priority, deadline, targetAgent, expectedFormat, attachmentName, costLimitUsd }) =>
        set((state) => {
          const clean = instruction.trim();
          if (!clean) return state;

          const specialistAgent: AgentId = targetAgent === 'AUTO_NADIA' ? 'ATLAS' : targetAgent;
          const projectId = uid('PRJ');
          const mainTaskId = uid('TSK');

          const newProject: ProjectItem = {
            id: projectId,
            title: clean.length > 64 ? `${clean.slice(0, 61)}...` : clean,
            description: clean,
            leadAgent: 'NADIA',
            involvedAgents:
              targetAgent === 'AUTO_NADIA'
                ? ['NADIA', 'ATLAS', 'SAGE', 'ORION', 'SENTINEL']
                : targetAgent === 'NADIA'
                  ? ['NADIA']
                  : ['NADIA', targetAgent],
            status: 'ACTIVE',
            priority,
            progress: 10,
            budgetUsd: costLimitUsd ?? state.settings.costLimitUsd,
            spentUsd: 0,
            createdAt: nowIso(),
            deadline,
          };

          const createdTasks: TaskItem[] = [
            {
              id: mainTaskId,
              projectId,
              title: `Orkestrasi NADIA: ${newProject.title}`,
              description: clean,
              objective: `Menyelesaikan instruksi CEO melalui komando NADIA dengan format keluaran ${expectedFormat}.`,
              assignedAgent: 'NADIA',
              createdBy: 'CEO-000',
              priority,
              status: 'IN_PROGRESS',
              createdAt: nowIso(),
              startedAt: nowIso(),
              deadline,
              dependencies: [],
              inputDocuments: attachmentName ? [attachmentName] : [],
              expectedOutput: expectedFormat,
              acceptanceCriteria: ['Dikonsolidasikan NADIA', `Format ${expectedFormat}`],
              progress: 15,
              reviewStatus: 'PENDING',
              approvalStatus: 'NOT_REQUIRED',
              estimatedCostUsd: 0.85,
              actualCostUsd: 0.05,
              activityLogs: [
                {
                  timestamp: nowIso(),
                  actor: 'CEO-000',
                  note: `Instruksi CEO diberikan kepada komandan tunggal NADIA.`,
                },
              ],
            },
          ];

          const nextAgentStates = { ...state.agentStates };
          nextAgentStates.NADIA = {
            ...nextAgentStates.NADIA,
            status: 'COLLABORATING',
            currentTaskId: mainTaskId,
            progress: 15,
          };

          const newActivities: ActivityEvent[] = [
            {
              id: uid('ACT'),
              timestamp: nowIso(),
              agentId: 'CEO-000',
              eventType: 'command.issued',
              message: `CEO memberikan instruksi baru ke NADIA: "${newProject.title}" (${priority}).`,
              severity: priority === 'CRITICAL' || priority === 'URGENT' ? 'warning' : 'info',
              relatedEntityId: mainTaskId,
            },
          ];

          if (targetAgent !== 'NADIA') {
            const subTaskId = uid('TSK');
            createdTasks.push({
              id: subTaskId,
              projectId,
              title: `Eksekusi ${specialistAgent}: ${newProject.title}`,
              description: `Subtask didelegasikan oleh COO NADIA dari instruksi CEO: ${clean}`,
              objective: `Eksekusi bidang ${AGENT_PROFILES[specialistAgent].department} lalu lapor kembali ke NADIA.`,
              assignedAgent: specialistAgent,
              createdBy: 'NADIA',
              priority,
              status: 'IN_PROGRESS',
              createdAt: nowIso(),
              startedAt: nowIso(),
              deadline,
              dependencies: [mainTaskId],
              inputDocuments: attachmentName ? [attachmentName] : [],
              expectedOutput: expectedFormat,
              acceptanceCriteria: ['Validasi lintas divisi', 'Diserahkan ke NADIA'],
              progress: 10,
              reviewStatus: 'PENDING',
              approvalStatus: 'NOT_REQUIRED',
              estimatedCostUsd: 1.1,
              actualCostUsd: 0.02,
              activityLogs: [
                { timestamp: nowIso(), actor: 'NADIA', note: `Subtask didelegasikan ke ${specialistAgent} di bawah komando NADIA.` },
              ],
            });
            nextAgentStates[specialistAgent] = {
              ...nextAgentStates[specialistAgent],
              status: 'WORKING',
              currentTaskId: subTaskId,
              progress: 10,
            };
            newActivities.unshift({
              id: uid('ACT'),
              timestamp: nowIso(),
              agentId: 'NADIA',
              eventType: 'task.assigned',
              message: `NADIA memproses arahan CEO dan mendelegasikan eksekusi kepada ${specialistAgent}.`,
              severity: 'success',
              relatedEntityId: subTaskId,
            });
          }

          const cmdEvaluation = evaluateOperationalDecision({
            sourceAgent: targetAgent === 'AUTO_NADIA' ? 'NADIA' : specialistAgent,
            title: newProject.title,
            description: clean,
            priority,
            budgetImpactUsd: costLimitUsd ?? state.settings.costLimitUsd,
            autonomousBudgetLimitUsd: state.settings.nadiaAutonomousBudgetUsd ?? 25,
          });

          return {
            projects: [newProject, ...state.projects],
            tasks: [...createdTasks, ...state.tasks],
            agentStates: nextAgentStates,
            activities: [...newActivities, ...state.activities].slice(0, 80),
            auditLogs: [
              {
                id: uid('AUD'),
                timestamp: nowIso(),
                actor: 'CEO-000 (Bayu Rizki Maulana)',
                action: 'ISSUE_EXECUTIVE_COMMAND',
                target: projectId,
                severity: cmdEvaluation.riskAssessment,
                details: `Instruksi prioritas ${priority} dikirim ke komando tunggal NADIA${targetAgent !== 'NADIA' ? ` (pelaksana: ${specialistAgent})` : ''}. Klasifikasi conditional layer: ${cmdEvaluation.tier} (${cmdEvaluation.matchedRules.join('; ')}).`,
                verifiedBySentinel: true,
              },
              ...state.auditLogs,
            ],
          };
        }),

      submitAgentDecision: ({
        sourceAgent,
        title,
        description,
        priority,
        budgetImpactUsd = 0,
        touchesExternalCommitment = false,
        touchesSecurityOrPrivacy = false,
        isIrreversible = false,
        relatedTaskId,
        deadline = '2026-12-03',
      }) => {
        const state = get();
        const evaluation = evaluateOperationalDecision({
          sourceAgent,
          title,
          description,
          priority,
          budgetImpactUsd,
          autonomousBudgetLimitUsd: state.settings.nadiaAutonomousBudgetUsd ?? 25,
          touchesExternalCommitment,
          touchesSecurityOrPrivacy,
          isIrreversible,
        });

        const record: ApprovalRequestItem = {
          id: uid('APR'),
          requestingAgent: 'NADIA',
          escalatedFrom: sourceAgent === 'NADIA' ? undefined : sourceAgent,
          handledBy: evaluation.handledBy,
          escalationTier: evaluation.tier,
          relatedTaskId: relatedTaskId ?? state.agentStates[sourceAgent]?.currentTaskId ?? 'TSK-SIM',
          title:
            evaluation.tier === 'CEO_CRITICAL'
              ? `Eskalasi Krusial NADIA${sourceAgent !== 'NADIA' ? ` (${sourceAgent})` : ''}: ${title}`
              : title,
          decisionRequired: description,
          background: evaluation.resolutionSummary,
          availableOptions:
            evaluation.tier === 'CEO_CRITICAL'
              ? ['Approve (Lanjutkan Eksekusi)', 'Request Revision', 'Reject']
              : ['Disetujui Mandiri oleh NADIA'],
          recommendedOption:
            evaluation.tier === 'CEO_CRITICAL'
              ? 'Approve (Lanjutkan Eksekusi)'
              : 'Disetujui Mandiri oleh NADIA',
          supportingReasons: evaluation.matchedRules,
          estimatedImpact:
            evaluation.tier === 'CEO_CRITICAL'
              ? `Membutuhkan persetujuan strategis CEO (Dampak anggaran: $${budgetImpactUsd.toFixed(2)}).`
              : `Keputusan taktis diselesaikan mandiri oleh NADIA tanpa mengganggu CEO.`,
          riskAssessment: evaluation.riskAssessment,
          budgetImpactUsd,
          policyRulesMatched: evaluation.matchedRules,
          deadline,
          status: evaluation.status,
          ...(evaluation.tier === 'AUTONOMOUS_NADIA'
            ? {
                decidedAt: nowIso(),
                ceoNote: evaluation.resolutionSummary,
              }
            : {}),
          createdAt: nowIso(),
        };

        set((prev) => ({
          approvals: [record, ...prev.approvals],
          notifications:
            evaluation.tier === 'CEO_CRITICAL'
              ? [
                  {
                    id: uid('NTF'),
                    title: `Eskalasi Strategis NADIA: ${record.riskAssessment}`,
                    message: record.title,
                    agentId: 'NADIA',
                    type: record.riskAssessment === 'CRITICAL' ? 'URGENT' : 'APPROVAL',
                    targetSection: 'approvals',
                    targetEntityId: record.id,
                    isRead: false,
                    createdAt: nowIso(),
                  },
                  ...prev.notifications,
                ]
              : prev.notifications,
          activities: [
            makeActivity({
              agentId: 'NADIA',
              eventType: evaluation.tier === 'CEO_CRITICAL' ? 'approval.requested' : 'approval.resolved',
              message:
                evaluation.tier === 'CEO_CRITICAL'
                  ? `Conditional Layer → NADIA mengantrekan keputusan krusial (${record.riskAssessment}) ke CEO: "${title}".`
                  : `Conditional Layer → NADIA menangani mandiri keputusan non-krusial (${record.riskAssessment}): "${title}".`,
              severity: evaluation.tier === 'CEO_CRITICAL' ? 'warning' : 'success',
              relatedEntityId: record.id,
            }),
            ...prev.activities,
          ].slice(0, 80),
          auditLogs: [
            {
              id: uid('AUD'),
              timestamp: nowIso(),
              actor:
                evaluation.tier === 'CEO_CRITICAL'
                  ? `NADIA (COO) ← ${sourceAgent}`
                  : 'NADIA (TAB-AI-001)',
              action:
                evaluation.tier === 'CEO_CRITICAL'
                  ? `ESCALATE_${evaluation.riskAssessment}_DECISION`
                  : `AUTONOMOUS_DECISION_${evaluation.riskAssessment}`,
              target: record.id,
              severity: evaluation.riskAssessment,
              details: `${evaluation.resolutionSummary} Aturan aktif: ${evaluation.matchedRules.join('; ')}`,
              verifiedBySentinel: true,
            },
            ...prev.auditLogs,
          ],
        }));

        return { tier: evaluation.tier, record };
      },

      createTask: ({ title, description, assignedAgent, priority, deadline, projectId, expectedOutput }) =>
        set((state) => {
          const taskId = uid('TSK');
          const newTask: TaskItem = {
            id: taskId,
            projectId: projectId ?? state.projects[0]?.id ?? 'PRJ-001',
            title,
            description,
            objective: description,
            assignedAgent,
            createdBy: 'CEO-000',
            priority,
            status: 'IN_PROGRESS',
            createdAt: nowIso(),
            startedAt: nowIso(),
            deadline,
            dependencies: [],
            inputDocuments: [],
            expectedOutput: expectedOutput || 'Laporan & Deliverables Terstruktur',
            acceptanceCriteria: ['Memenuhi standar kualitas SENTINEL'],
            progress: 5,
            reviewStatus: 'PENDING',
            approvalStatus: 'NOT_REQUIRED',
            estimatedCostUsd: 0.6,
            actualCostUsd: 0,
            activityLogs: [{ timestamp: nowIso(), actor: 'CEO-000', note: `Tugas dibuat dan diberikan kepada ${assignedAgent}.` }],
          };

          return {
            tasks: [newTask, ...state.tasks],
            agentStates: {
              ...state.agentStates,
              [assignedAgent]: {
                ...state.agentStates[assignedAgent],
                status: priority === 'URGENT' || priority === 'CRITICAL' ? 'URGENT' : 'WORKING',
                currentTaskId: taskId,
                progress: 5,
              },
            },
            activities: [
              makeActivity({
                agentId: assignedAgent,
                eventType: 'task.assigned',
                message: `Tugas baru "${title}" (${priority}) diberikan kepada ${assignedAgent}.`,
                severity: priority === 'CRITICAL' || priority === 'URGENT' ? 'warning' : 'info',
                relatedEntityId: taskId,
              }),
              ...state.activities,
            ].slice(0, 80),
          };
        }),

      updateTaskStatus: (taskId, status) =>
        set((state) => {
          const target = state.tasks.find((t) => t.id === taskId);
          if (!target) return state;

          const nextProgress = status === 'COMPLETED' ? 100 : status === 'CREATED' ? 0 : target.progress;
          const updatedTasks = state.tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  status,
                  progress: nextProgress,
                  completedAt: status === 'COMPLETED' ? nowIso() : t.completedAt,
                  activityLogs: [
                    ...t.activityLogs,
                    { timestamp: nowIso(), actor: 'CEO-000', note: `Status tugas diubah menjadi ${status}.` },
                  ],
                }
              : t
          );

          const agentId = target.assignedAgent;
          const agentStatus = mapTaskToAgentStatus(status);
          const prevAgent = state.agentStates[agentId];

          return {
            tasks: updatedTasks,
            agentStates: {
              ...state.agentStates,
              [agentId]: {
                ...prevAgent,
                status: agentStatus,
                progress: nextProgress,
                metrics:
                  status === 'COMPLETED' && target.status !== 'COMPLETED'
                    ? { ...prevAgent.metrics, tasksCompleted: prevAgent.metrics.tasksCompleted + 1 }
                    : prevAgent.metrics,
              },
            },
            activities: [
              makeActivity({
                agentId,
                eventType: status === 'COMPLETED' ? 'task.completed' : 'task.progress.updated',
                message: `Tugas "${target.title}" (${agentId}) diperbarui ke status ${status}.`,
                severity: status === 'FAILED' ? 'critical' : status === 'COMPLETED' ? 'success' : 'info',
                relatedEntityId: taskId,
              }),
              ...state.activities,
            ].slice(0, 80),
          };
        }),

      retryTask: (taskId) =>
        set((state) => {
          const target = state.tasks.find((t) => t.id === taskId);
          if (!target) return state;
          const agentId = target.assignedAgent;
          return {
            tasks: state.tasks.map((t) =>
              t.id === taskId
                ? {
                    ...t,
                    status: 'IN_PROGRESS',
                    errorDetails: undefined,
                    activityLogs: [
                      ...t.activityLogs,
                      { timestamp: nowIso(), actor: 'CEO-000', note: 'Eksekusi ulang (Retry) dijalankan.' },
                    ],
                  }
                : t
            ),
            agentStates: {
              ...state.agentStates,
              [agentId]: {
                ...state.agentStates[agentId],
                status: 'WORKING',
                errorMessage: undefined,
              },
            },
            activities: [
              makeActivity({
                agentId,
                eventType: 'task.started',
                message: `Retry dijalankan untuk tugas "${target.title}" oleh ${agentId}.`,
                severity: 'info',
                relatedEntityId: taskId,
              }),
              ...state.activities,
            ].slice(0, 80),
          };
        }),

      resolveApproval: (approvalId, decision, ceoNote) =>
        set((state) => {
          const item = state.approvals.find((a) => a.id === approvalId);
          if (!item) return state;

          const specialistId = item.escalatedFrom ?? item.requestingAgent;
          const nextAgentStatus: AgentStatus =
            decision === 'APPROVED'
              ? 'COMPLETED'
              : decision === 'REVISION_REQUESTED'
                ? 'WORKING'
                : decision === 'REJECTED'
                  ? 'IDLE'
                  : 'THINKING';

          return {
            approvals: state.approvals.map((a) =>
              a.id === approvalId
                ? { ...a, status: decision, handledBy: 'CEO', decidedAt: nowIso(), ceoNote: ceoNote || undefined }
                : a
            ),
            tasks: state.tasks.map((t) =>
              t.id === item.relatedTaskId
                ? {
                    ...t,
                    approvalStatus: decision === 'APPROVED' ? 'APPROVED' : decision === 'REJECTED' ? 'REJECTED' : 'PENDING',
                    status:
                      decision === 'APPROVED'
                        ? 'COMPLETED'
                        : decision === 'REVISION_REQUESTED'
                          ? 'REVISION_REQUIRED'
                          : t.status,
                    progress: decision === 'APPROVED' ? 100 : t.progress,
                  }
                : t
            ),
            agentStates: {
              ...state.agentStates,
              [specialistId]: {
                ...state.agentStates[specialistId],
                status: nextAgentStatus,
                progress: decision === 'APPROVED' ? 100 : state.agentStates[specialistId].progress,
              },
              ...(specialistId !== 'NADIA'
                ? {
                    NADIA: {
                      ...state.agentStates.NADIA,
                      status: decision === 'APPROVED' ? 'COMPLETED' : 'WORKING',
                    },
                  }
                : {}),
            },
            notifications: state.notifications.map((n) =>
              n.targetEntityId === approvalId ? { ...n, isRead: true } : n
            ),
            activities: [
              makeActivity({
                agentId: 'CEO-000',
                eventType: 'approval.resolved',
                message: `CEO memutuskan "${decision}" untuk eskalasi NADIA: ${item.title}${item.escalatedFrom ? ` (asal divisi: ${item.escalatedFrom})` : ''}.`,
                severity: decision === 'APPROVED' ? 'success' : 'warning',
                relatedEntityId: approvalId,
              }),
              ...state.activities,
            ].slice(0, 80),
            auditLogs: [
              {
                id: uid('AUD'),
                timestamp: nowIso(),
                actor: 'CEO-000 (Bayu Rizki Maulana)',
                action: `APPROVAL_${decision}`,
                target: approvalId,
                severity: item.riskAssessment,
                details: ceoNote ? `Catatan CEO: ${ceoNote}` : `Keputusan ${decision} dicatat permanen melalui jalur NADIA.`,
                verifiedBySentinel: true,
              },
              ...state.auditLogs,
            ],
          };
        }),

      markReportRead: (reportId) =>
        set((state) => ({
          reports: state.reports.map((r) => (r.id === reportId ? { ...r, isRead: true } : r)),
        })),

      addReportComment: (reportId, comment) =>
        set((state) => ({
          reports: state.reports.map((r) =>
            r.id === reportId
              ? { ...r, ceoComments: [...r.ceoComments, { timestamp: nowIso(), comment }] }
              : r
          ),
        })),

      updateReportReviewStatus: (reportId, reviewStatus) =>
        set((state) => {
          const rpt = state.reports.find((r) => r.id === reportId);
          const nextAgentStates = { ...state.agentStates };
          if (rpt && (reviewStatus === 'CEO_APPROVED' || reviewStatus === 'REVISION_REQUESTED')) {
            const targetStatus: AgentStatus = reviewStatus === 'CEO_APPROVED' ? 'COMPLETED' : 'WORKING';
            const affected: AgentId[] = Array.from(new Set([rpt.author, ...(rpt.compiledFrom ?? [])]));
            for (const agId of affected) {
              if (nextAgentStates[agId]) {
                nextAgentStates[agId] = { ...nextAgentStates[agId], status: targetStatus };
              }
            }
          }
          return {
            reports: state.reports.map((r) =>
              r.id === reportId ? { ...r, reviewStatus, isRead: true } : r
            ),
            agentStates: nextAgentStates,
            auditLogs: [
              {
                id: uid('AUD'),
                timestamp: nowIso(),
                actor: 'CEO-000 (Bayu Rizki Maulana)',
                action: `REPORT_${reviewStatus}`,
                target: reportId,
                severity: 'LOW',
                details: `Status tinjauan laporan terpadu NADIA diperbarui menjadi ${reviewStatus}.`,
                verifiedBySentinel: true,
              },
              ...state.auditLogs,
            ],
          };
        }),

      clearConversationError: (conversationId) =>
        set((state) => ({
          conversationErrors: { ...state.conversationErrors, [conversationId]: null },
        })),

      checkServerAiStatus: async () => {
        try {
          const status = await fetchAiStatus();
          set((state) => {
            const shouldAutoEnableLive = status.geminiConfigured && state.geminiConfigured === null;
            return {
              geminiConfigured: status.geminiConfigured,
              defaultGeminiModel: status.defaultModel || 'gemini-4-hydrogen',
              ...(shouldAutoEnableLive
                ? {
                    settings: { ...state.settings, mode: 'LIVE' },
                  }
                : {}),
            };
          });
        } catch {
          set({ geminiConfigured: false });
        }
      },

      sendConversationMessage: async (conversationId, content, attachmentName) => {
        const currentState = get();
        const conv = currentState.conversations.find((c) => c.id === conversationId);
        if (!conv) return;

        if (conv.type === 'GROUP' && conv.currentRound >= conv.maxRounds) {
          return;
        }

        const ceoMsg = {
          id: uid('MSG'),
          senderId: 'CEO-000',
          senderName: 'Bayu Rizki Maulana (CEO)',
          content,
          timestamp: nowIso(),
          isSimulated: false,
          attachments: attachmentName ? [attachmentName] : undefined,
        };

        let responders: AgentId[];
        if (conv.type === 'DIRECT') {
          responders = conv.participants.slice(0, 1);
        } else {
          const mentioned = conv.participants.filter((p) => new RegExp(`\\b${p}\\b`, 'i').test(content));
          responders = mentioned.length > 0 ? mentioned.slice(0, 2) : conv.participants.slice(0, 2);
        }

        // Demo Mode: deterministic local simulator
        if (currentState.settings.mode === 'DEMO') {
          const aiReplies = responders.map((agentId) => {
            const profile = AGENT_PROFILES[agentId];
            const activeTask = currentState.tasks.find((t) => t.id === currentState.agentStates[agentId].currentTaskId);
            return {
              id: uid('MSG'),
              senderId: agentId,
              senderName: `${profile.name} (${profile.shortTitle})`,
              content: generateSimulatedAgentReply(
                agentId,
                content,
                activeTask ? `Tugas aktif: ${activeTask.title} (${activeTask.progress}%)` : undefined
              ),
              timestamp: nowIso(),
              isSimulated: true,
            };
          });

          set((state) => ({
            conversationErrors: { ...state.conversationErrors, [conversationId]: null },
            conversations: state.conversations.map((c) =>
              c.id === conversationId
                ? {
                    ...c,
                    currentRound: c.currentRound + 1,
                    updatedAt: nowIso(),
                    messages: [...c.messages, ceoMsg, ...aiReplies],
                  }
                : c
            ),
            activities: [
              makeActivity({
                agentId: responders[0] ?? 'NADIA',
                eventType: 'agent.status.changed',
                message: `CEO berdiskusi (Demo) dengan ${responders.join(', ')} pada "${conv.title}".`,
                severity: 'info',
              }),
              ...state.activities,
            ].slice(0, 80),
          }));
          return;
        }

        // LIVE Mode: server-side Gemini API (/api/ai/chat)
        const previousStatuses: Partial<Record<AgentId, AgentStatus>> = {};
        for (const id of responders) {
          previousStatuses[id] = currentState.agentStates[id].status;
        }

        set((state) => {
          const nextAgentStates = { ...state.agentStates };
          for (const id of responders) {
            nextAgentStates[id] = { ...nextAgentStates[id], status: 'THINKING' };
          }
          return {
            conversationErrors: { ...state.conversationErrors, [conversationId]: null },
            pendingConversationIds: { ...state.pendingConversationIds, [conversationId]: responders },
            agentStates: nextAgentStates,
            conversations: state.conversations.map((c) =>
              c.id === conversationId
                ? {
                    ...c,
                    currentRound: c.currentRound + 1,
                    updatedAt: nowIso(),
                    messages: [...c.messages, ceoMsg],
                  }
                : c
            ),
          };
        });

        const baseHistory = conv.messages.slice(-10).map((m) => ({
          role: m.senderId === 'CEO-000' ? ('user' as const) : ('model' as const),
          text:
            m.senderId === 'CEO-000'
              ? m.content
              : conv.type === 'GROUP'
                ? `[${m.senderId}]: ${m.content}`
                : m.content,
        }));

        const generatedReplies: Array<{ agentId: AgentId; text: string }> = [];

        try {
          for (const agentId of responders) {
            const latestState = get();
            const agentState = latestState.agentStates[agentId];
            const profile = AGENT_PROFILES[agentId];
            const activeTask = latestState.tasks.find((t) => t.id === agentState.currentTaskId);

            const selectedModel =
              agentState.provider === 'google-gemini' &&
              (agentState.model === 'gemini-4-hydrogen' || agentState.model === 'gemini-3.1-flash-lite')
                ? agentState.model
                : latestState.defaultGeminiModel;

            const turnHistory = [
              ...baseHistory,
              ...generatedReplies.map((r) => ({
                role: 'model' as const,
                text: `[${r.agentId}]: ${r.text}`,
              })),
            ];

            const promptForAgent =
              generatedReplies.length > 0
                ? `${content}\n\n[Catatan rapat: Rekan Anda ${generatedReplies.map((r) => r.agentId).join(', ')} baru saja merespons. Berikan perspektif dari departemen ${profile.department} tanpa mengulang.]`
                : content;

            const result = await sendLiveAgentChat({
              agentId,
              message: promptForAgent,
              model: selectedModel,
              history: turnHistory,
              conversationType: conv.type,
              conversationTitle: conv.title,
              participants: conv.participants,
              taskContext: activeTask
                ? `Tugas aktif: ${activeTask.title} (${activeTask.status}, progres ${activeTask.progress}%)`
                : undefined,
              attachmentName,
            });

            generatedReplies.push({ agentId, text: result.reply });

            const replyMsg = {
              id: uid('MSG'),
              senderId: agentId,
              senderName: `${profile.name} (${profile.shortTitle})`,
              content: result.reply,
              timestamp: nowIso(),
              isSimulated: false,
            };

            const addedTokens = result.usage?.totalTokens ?? 0;
            const addedCost =
              (result.usage?.inputTokens ?? 0) * 0.0000001 +
              (result.usage?.outputTokens ?? 0) * 0.0000004;

            set((state) => {
              const prevSt = state.agentStates[agentId];
              return {
                conversations: state.conversations.map((c) =>
                  c.id === conversationId
                    ? { ...c, updatedAt: nowIso(), messages: [...c.messages, replyMsg] }
                    : c
                ),
                agentStates: {
                  ...state.agentStates,
                  [agentId]: {
                    ...prevSt,
                    status: previousStatuses[agentId] && previousStatuses[agentId] !== 'OFFLINE'
                      ? previousStatuses[agentId]!
                      : 'WORKING',
                    metrics: {
                      ...prevSt.metrics,
                      tokensUsed: prevSt.metrics.tokensUsed + addedTokens,
                      estimatedCostUsd: Number((prevSt.metrics.estimatedCostUsd + addedCost).toFixed(4)),
                    },
                  },
                },
              };
            });
          }

          set((state) => ({
            activities: [
              makeActivity({
                agentId: responders[0] ?? 'NADIA',
                eventType: 'agent.status.changed',
                message: `CEO berdiskusi (Live Gemini AI) dengan ${responders.join(', ')} pada "${conv.title}".`,
                severity: 'success',
              }),
              ...state.activities,
            ].slice(0, 80),
          }));
        } catch (err) {
          const errorMessage =
            err instanceof Error
              ? err.message
              : 'Gagal menghubungi backend Gemini API (/api/ai/chat).';

          set((state) => {
            const restored = { ...state.agentStates };
            for (const id of responders) {
              const prevSt = previousStatuses[id];
              if (prevSt) {
                restored[id] = { ...restored[id], status: prevSt };
              }
            }
            return {
              agentStates: restored,
              conversationErrors: { ...state.conversationErrors, [conversationId]: errorMessage },
              activities: [
                makeActivity({
                  agentId: responders[0] ?? 'SYSTEM',
                  eventType: 'agent.error',
                  message: `Error Live Chat (${responders.join(', ')}): ${errorMessage}`,
                  severity: 'critical',
                }),
                ...state.activities,
              ].slice(0, 80),
            };
          });
        } finally {
          set((state) => {
            const nextPending = { ...state.pendingConversationIds };
            delete nextPending[conversationId];
            return { pendingConversationIds: nextPending };
          });
        }
      },

      createGroupConversation: (title, participants, moderator = 'NADIA') => {
        const id = uid('CONV-GRP');
        const state = get();
        const newConv: ConversationThread = {
          id,
          title,
          type: 'GROUP',
          participants,
          moderator,
          maxRounds: 6,
          currentRound: 0,
          updatedAt: nowIso(),
          messages: [
            {
              id: uid('MSG'),
              senderId: moderator,
              senderName: `${moderator} (Moderator)`,
              content: `Ruang diskusi kelompok **"${title}"** dibuka dengan peserta: ${participants.join(', ')}. Maksimum 6 putaran diskusi diterapkan untuk kendali biaya token.`,
              timestamp: nowIso(),
              isSimulated: state.settings.mode === 'DEMO',
            },
          ],
        };
        set({ conversations: [newConv, ...state.conversations], activeConversationId: id });
        return id;
      },

      addKnowledgeEntry: (entry) =>
        set((state) => ({
          knowledgeBase: [
            { ...entry, id: uid('KB'), updatedAt: nowIso() },
            ...state.knowledgeBase,
          ],
        })),

      deleteKnowledgeEntry: (id) =>
        set((state) => ({
          knowledgeBase: state.knowledgeBase.filter((k) => k.id !== id),
        })),

      markNotificationRead: (id) =>
        set((state) => ({
          notifications: state.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
        })),

      markAllNotificationsRead: () =>
        set((state) => ({
          notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
        })),

      updateSettings: (partial) =>
        set((state) => ({
          settings: { ...state.settings, ...partial },
        })),
    }),
    {
      name: 'tab-command-center-v2',
      merge: (persistedState, currentState) => {
        const persisted = (persistedState || {}) as Partial<CommandStoreState>;
        const normalizedReports = (persisted.reports || currentState.reports).map((r) =>
          r.author !== 'NADIA'
            ? {
                ...r,
                compiledFrom: r.compiledFrom ?? [r.author],
                author: 'NADIA' as AgentId,
              }
            : r
        );
        const persistedApprovals = persisted.approvals || currentState.approvals;
        const normalizedApprovals = persistedApprovals.map((a) => {
          const isLowMed = a.riskAssessment === 'LOW' || a.riskAssessment === 'MEDIUM';
          const nextTier: 'AUTONOMOUS_NADIA' | 'CEO_CRITICAL' =
            a.escalationTier ?? (isLowMed ? 'AUTONOMOUS_NADIA' : 'CEO_CRITICAL');
          const nextStatus = a.status === 'PENDING' && isLowMed ? ('NADIA_HANDLED' as const) : a.status;
          return {
            ...a,
            escalatedFrom: a.escalatedFrom ?? (a.requestingAgent !== 'NADIA' ? a.requestingAgent : undefined),
            requestingAgent: 'NADIA' as AgentId,
            escalationTier: nextTier,
            handledBy: a.handledBy ?? (nextStatus === 'NADIA_HANDLED' ? ('NADIA' as const) : ('CEO' as const)),
            status: nextStatus,
            ceoNote:
              nextStatus === 'NADIA_HANDLED' && !a.ceoNote
                ? 'Ditangani mandiri oleh COO NADIA (Keputusan Non-Krusial).'
                : a.ceoNote,
          };
        });
        const existingIds = new Set(normalizedApprovals.map((a) => a.id));
        const mergedApprovals = [
          ...normalizedApprovals,
          ...INITIAL_APPROVALS.filter((seedItem) => seedItem.status === 'NADIA_HANDLED' && !existingIds.has(seedItem.id)),
        ];
        const normalizedNotifications = (persisted.notifications || currentState.notifications).map((n) =>
          n.agentId !== 'NADIA' ? { ...n, agentId: 'NADIA' as AgentId } : n
        );
        return {
          ...currentState,
          ...persisted,
          reports: normalizedReports,
          approvals: mergedApprovals,
          notifications: normalizedNotifications,
          agentCustomizations: persisted.agentCustomizations || {},
          agentDiscussions:
            persisted.agentDiscussions && persisted.agentDiscussions.length > 0
              ? persisted.agentDiscussions
              : INITIAL_AGENT_DISCUSSIONS,
          settings: {
            ...INITIAL_SETTINGS,
            ...(persisted.settings || {}),
          },
        };
      },
      partialize: (state) => ({
        settings: state.settings,
        agentStates: state.agentStates,
        agentCustomizations: state.agentCustomizations,
        projects: state.projects,
        tasks: state.tasks,
        reports: state.reports,
        approvals: state.approvals,
        conversations: state.conversations,
        agentDiscussions: state.agentDiscussions,
        activities: state.activities,
        notifications: state.notifications,
        knowledgeBase: state.knowledgeBase,
        auditLogs: state.auditLogs,
      }),
    }
  )
);
