export type AgentId =
  | 'NADIA'
  | 'ATLAS'
  | 'ORION'
  | 'LEXA'
  | 'SAGE'
  | 'ARIA'
  | 'NEXUS'
  | 'SENTINEL';

export type RoomId =
  | 'room-01-executive'
  | 'room-02-technology'
  | 'room-03-finance-legal'
  | 'room-04-creative-qc'
  | 'room-05-meeting'
  | 'room-06-lobby-coffee';

export type SocialActivityType =
  | 'DESK'
  | 'COFFEE'
  | 'MISSION_BOARD'
  | 'SOFA_CHAT'
  | 'MEETING'
  | 'CORRIDOR_CHAT';

export type AgentStatus =
  | 'IDLE'
  | 'WORKING'
  | 'THINKING'
  | 'RESEARCHING'
  | 'COLLABORATING'
  | 'REPORT_READY'
  | 'WAITING_APPROVAL'
  | 'URGENT'
  | 'REVIEWING'
  | 'COMPLETED'
  | 'ERROR'
  | 'OFFLINE';

export type TaskPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT' | 'CRITICAL';

export type TaskLifecycleStatus =
  | 'CREATED'
  | 'PLANNING'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'BLOCKED'
  | 'UNDER_REVIEW'
  | 'REVISION_REQUIRED'
  | 'WAITING_APPROVAL'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED';

export type ReportCategory =
  | 'Executive Report'
  | 'Financial Report'
  | 'Technical Report'
  | 'Legal Report'
  | 'Research Report'
  | 'Creative Report'
  | 'Marketing Report'
  | 'Audit Report';

export type ApprovalDecisionType =
  | 'APPROVED'
  | 'REJECTED'
  | 'REVISION_REQUESTED'
  | 'EXPLANATION_REQUESTED'
  | 'DELEGATED'
  | 'POSTPONED';

export type GraphicsQuality = 'LOW' | 'MEDIUM' | 'HIGH' | 'ULTRA';

export type AIProviderType =
  | 'demo-simulator'
  | 'google-gemini'
  | 'openai'
  | 'anthropic-claude'
  | 'openrouter'
  | 'ollama-local'
  | 'custom-api';

export type NavSection =
  | 'command-center'
  | 'virtual-office'
  | 'ai-employees'
  | 'task-management'
  | 'projects'
  | 'conversations'
  | 'reports'
  | 'approvals'
  | 'knowledge-base'
  | 'analytics'
  | 'audit-risk'
  | 'integrations'
  | 'settings';

export type CameraPreset =
  | 'full-office'
  | 'top-down'
  | 'room-01-executive'
  | 'room-02-technology'
  | 'room-03-finance-legal'
  | 'room-04-creative-qc'
  | 'room-05-meeting'
  | 'room-06-lobby-coffee';

export type HairStyle =
  | 'long-sleek'
  | 'short-tech'
  | 'formal-side'
  | 'bob-elegant'
  | 'intellectual-glasses'
  | 'modern-creative'
  | 'executive-sweep'
  | 'dark-crop'
  | 'high-bun'
  | 'wavy-part';

export type GlassesStyle = 'none' | 'classic' | 'visor';

export interface CharacterAppearance {
  skinTone: string;
  hairColor: string;
  hairStyle: HairStyle;
  outfitPrimary: string;
  outfitSecondary: string;
  pantsColor: string;
  glassesStyle: GlassesStyle;
  hasHeadset: boolean;
}

export interface AgentProfile {
  id: AgentId;
  employeeCode: string;
  name: string;
  title: string;
  shortTitle: string;
  genderPersona: 'Female' | 'Male';
  department: string;
  roomId: RoomId;
  roomName: string;
  accentColor: string;
  personality: string;
  skills: string[];
  responsibilities: string[];
  behaviorRule: string;
  reportsTo: string;
  deskPosition: [number, number, number];
  deskRotationY: number;
  appearance: CharacterAppearance;
}

export interface AgentRuntimeState {
  agentId: AgentId;
  status: AgentStatus;
  socialActivity: SocialActivityType;
  isPaused: boolean;
  isAvailable: boolean;
  provider: AIProviderType;
  model: string;
  currentTaskId: string | null;
  progress: number;
  errorMessage?: string;
  metrics: {
    tasksCompleted: number;
    avgQualityScore: number;
    tokensUsed: number;
    estimatedCostUsd: number;
  };
}

export interface RoomDefinition {
  id: RoomId;
  code: string;
  name: string;
  theme: string;
  occupants: AgentId[];
  center: [number, number, number];
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  accentColor: string;
  dominantColors: string;
  description: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  description: string;
  leadAgent: AgentId;
  involvedAgents: AgentId[];
  status: 'PLANNING' | 'ACTIVE' | 'REVIEW' | 'COMPLETED';
  priority: TaskPriority;
  progress: number;
  budgetUsd: number;
  spentUsd: number;
  createdAt: string;
  deadline: string;
}

export interface TaskItem {
  id: string;
  projectId: string;
  title: string;
  description: string;
  objective: string;
  assignedAgent: AgentId;
  createdBy: string;
  priority: TaskPriority;
  status: TaskLifecycleStatus;
  createdAt: string;
  startedAt?: string;
  deadline: string;
  completedAt?: string;
  dependencies: string[];
  inputDocuments: string[];
  expectedOutput: string;
  acceptanceCriteria: string[];
  progress: number;
  reviewStatus: 'PENDING' | 'PASSED' | 'REVISION_REQUIRED';
  approvalStatus: 'NOT_REQUIRED' | 'PENDING' | 'APPROVED' | 'REJECTED';
  estimatedCostUsd: number;
  actualCostUsd: number;
  errorDetails?: string;
  activityLogs: { timestamp: string; actor: string; note: string }[];
}

export interface ReportItem {
  id: string;
  title: string;
  category: ReportCategory;
  author: AgentId;
  compiledFrom?: AgentId[];
  relatedTaskId: string;
  executiveSummary: string;
  findings: string[];
  supportingEvidence: string[];
  recommendations: string[];
  risks: string[];
  limitations: string;
  reviewStatus: 'DRAFT' | 'SENTINEL_VERIFIED' | 'CEO_APPROVED' | 'REVISION_REQUESTED';
  isRead: boolean;
  createdAt: string;
  version: string;
  ceoComments: { timestamp: string; comment: string }[];
}

export interface ApprovalRequestItem {
  id: string;
  requestingAgent: AgentId;
  escalatedFrom?: AgentId;
  handledBy?: 'CEO' | 'NADIA';
  escalationTier?: 'AUTONOMOUS_NADIA' | 'CEO_CRITICAL';
  relatedTaskId: string;
  title: string;
  decisionRequired: string;
  background: string;
  availableOptions: string[];
  recommendedOption: string;
  supportingReasons: string[];
  estimatedImpact: string;
  riskAssessment: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  budgetImpactUsd?: number;
  policyRulesMatched?: string[];
  deadline: string;
  status: 'PENDING' | 'NADIA_HANDLED' | ApprovalDecisionType;
  decidedAt?: string;
  ceoNote?: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  senderId: string; // 'CEO-000' or AgentId
  senderName: string;
  content: string;
  timestamp: string;
  isSimulated: boolean;
  attachments?: string[];
}

export interface ConversationThread {
  id: string;
  title: string;
  type: 'DIRECT' | 'GROUP';
  participants: AgentId[];
  moderator?: AgentId;
  maxRounds: number;
  currentRound: number;
  messages: ChatMessage[];
  updatedAt: string;
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  agentId: AgentId | 'CEO-000' | 'SYSTEM';
  eventType:
    | 'agent.status.changed'
    | 'task.created'
    | 'task.assigned'
    | 'task.started'
    | 'task.progress.updated'
    | 'task.blocked'
    | 'task.completed'
    | 'report.created'
    | 'approval.requested'
    | 'approval.resolved'
    | 'risk.detected'
    | 'agent.error'
    | 'command.issued';
  message: string;
  severity: 'info' | 'success' | 'warning' | 'critical';
  relatedEntityId?: string;
}

export interface AgentDiscussionMessage {
  id: string;
  agentId: AgentId;
  text: string;
  timestamp: string;
}

export interface AgentDiscussionEntry {
  id: string;
  timestamp: string;
  participants: AgentId[];
  topic: string;
  location: string;
  mode: 'AUTO' | 'LIVE_AI' | 'DEMO';
  messages: AgentDiscussionMessage[];
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  agentId: AgentId;
  type: 'REPORT' | 'APPROVAL' | 'URGENT' | 'ERROR' | 'INFO';
  targetSection: NavSection;
  targetEntityId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface KnowledgeEntry {
  id: string;
  tier: 'AGENT_MEMORY' | 'PROJECT_MEMORY' | 'COMPANY_KB' | 'EXECUTIVE_PREFERENCES';
  category: string;
  title: string;
  content: string;
  isFactVerified: boolean;
  source: string;
  ownerAgent: AgentId | 'CEO-000';
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  details: string;
  verifiedBySentinel: boolean;
}

export interface ProviderAdapterConfig {
  id: AIProviderType;
  name: string;
  description: string;
  endpointPlaceholder: string;
  defaultModel: string;
  supportedModels: string[];
  configuredServerSide: boolean;
  statusLabel: string;
}

export type LightingMode = 'AUTO_SYSTEM_TIME' | 'MANUAL_TIME';

export interface AppSettings {
  mode: 'DEMO' | 'LIVE';
  graphicsQuality: GraphicsQuality;
  reducedMotion: boolean;
  disableUrgentBlinking: boolean;
  autoSimulationTick: boolean;
  showNameplates3D: boolean;
  costLimitUsd: number;
  nadiaAutonomousBudgetUsd: number;
  lightingMode: LightingMode;
  manualHour: number;
}
