import { AGENT_PROFILES } from '../../data/employees';
import { AgentId, TaskPriority } from '../../types/domain';

export interface DecisionEvaluationInput {
  sourceAgent: AgentId;
  title: string;
  description: string;
  priority?: TaskPriority;
  budgetImpactUsd?: number;
  autonomousBudgetLimitUsd: number;
  touchesExternalCommitment?: boolean;
  touchesSecurityOrPrivacy?: boolean;
  isIrreversible?: boolean;
}

export interface DecisionEvaluationResult {
  tier: 'AUTONOMOUS_NADIA' | 'CEO_CRITICAL';
  riskAssessment: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  handledBy: 'NADIA' | 'CEO';
  status: 'NADIA_HANDLED' | 'PENDING';
  matchedRules: string[];
  resolutionSummary: string;
}

const SECURITY_OR_PRIVACY_REGEX =
  /(ekspor\s*massal|hapus\s*data|delete\s*all|hak\s*akses|rbac|kredensial|secret|api\s*key|uu\s*pdp|retensi\s*data|produksi|deploy|kebocoran|approval\s*gate)/i;

const STRATEGIC_EXTERNAL_REGEX =
  /(mou\b|kontrak|perjanjian|kemitraan|ekspansi|strategi\s*utama|b2g|akuisisi|investasi|modal\s*awal|pemda|otorisasi\s*resmi|eksternal)/i;

const TACTICAL_ROUTINE_REGEX =
  /(cache|palet|warna|jadwal|sinkronisasi|token\s*harian|format|wireframe|ui\/ux|refactor|dokumentasi|lint|optimasi|rutin|sumbu\s*y|spacing|index)/i;

/**
 * Conditional logic layer governing NADIA's autonomous triage vs CEO strategic escalation.
 * - Non-critical operational/tactical choices (LOW/MEDIUM, within NADIA budget authority,
 *   internal scope) are resolved autonomously by NADIA without interrupting the CEO.
 * - High-impact strategic choices (security/privacy gates, external/legal commitments,
 *   budget above NADIA's threshold, or URGENT/CRITICAL risk) are queued for CEO approval.
 */
export function evaluateOperationalDecision(input: DecisionEvaluationInput): DecisionEvaluationResult {
  const combinedText = `${input.title} ${input.description}`.trim();
  const budgetUsd = Math.max(0, Number(input.budgetImpactUsd ?? 0));
  const limitUsd = Math.max(1, Number(input.autonomousBudgetLimitUsd || 25));
  const priority = input.priority ?? 'NORMAL';

  const matchedRules: string[] = [];
  let requiresCeo = false;
  let riskScore = 1; // 1 = LOW, 2 = MEDIUM, 3 = HIGH, 4 = CRITICAL

  const hasSecuritySignal = Boolean(input.touchesSecurityOrPrivacy || SECURITY_OR_PRIVACY_REGEX.test(combinedText));
  const hasIrreversibleSignal = Boolean(input.isIrreversible);
  const hasExternalStrategicSignal = Boolean(input.touchesExternalCommitment || STRATEGIC_EXTERNAL_REGEX.test(combinedText));
  const exceedsBudgetAuthority = budgetUsd > limitUsd;
  const hasTacticalRoutineSignal = TACTICAL_ROUTINE_REGEX.test(combinedText);

  if (hasSecuritySignal || hasIrreversibleSignal) {
    requiresCeo = true;
    riskScore = Math.max(riskScore, /(ekspor|hapus|secret|kredensial|rbac|approval\s*gate)/i.test(combinedText) || hasIrreversibleSignal ? 4 : 3);
    matchedRules.push('Gerbang Keamanan/Privasi Data (UU PDP & Human Approval Gate)');
  }

  if (hasExternalStrategicSignal) {
    requiresCeo = true;
    riskScore = Math.max(riskScore, 3);
    matchedRules.push('Komitmen Eksternal / Kontraktual / Strategis Perusahaan');
  }

  if (exceedsBudgetAuthority) {
    requiresCeo = true;
    riskScore = Math.max(riskScore, budgetUsd > limitUsd * 4 ? 4 : 3);
    matchedRules.push(`Dampak Finansial ($${budgetUsd.toFixed(2)}) melampaui batas otonomi NADIA ($${limitUsd.toFixed(2)})`);
  }

  if (priority === 'CRITICAL') {
    requiresCeo = true;
    riskScore = 4;
    matchedRules.push('Prioritas Eksplisit CRITICAL');
  } else if (priority === 'URGENT') {
    requiresCeo = true;
    riskScore = Math.max(riskScore, 3);
    matchedRules.push('Prioritas Eksplisit URGENT');
  } else if (priority === 'HIGH' && (input.sourceAgent === 'LEXA' || input.sourceAgent === 'SENTINEL') && !hasTacticalRoutineSignal) {
    requiresCeo = true;
    riskScore = Math.max(riskScore, 3);
    matchedRules.push(`Eskalasi Kepatuhan/Risiko Tinggi dari ${input.sourceAgent}`);
  }

  if (!requiresCeo) {
    if (budgetUsd > 0) {
      matchedRules.push(`Dampak Finansial ($${budgetUsd.toFixed(2)}) berada dalam batas otonomi NADIA (<= $${limitUsd.toFixed(2)})`);
    } else {
      matchedRules.push('Tanpa dampak pengeluaran eksternal ($0)');
    }
    matchedRules.push(
      hasTacticalRoutineSignal
        ? 'Operasional Taktis Internal (Penyesuaian Teknis / Koordinasi Tim)'
        : `Lingkup Operasional Internal (${AGENT_PROFILES[input.sourceAgent].department})`
    );

    const riskAssessment: 'LOW' | 'MEDIUM' =
      priority === 'HIGH' || budgetUsd > limitUsd * 0.4 ? 'MEDIUM' : 'LOW';

    return {
      tier: 'AUTONOMOUS_NADIA',
      riskAssessment,
      handledBy: 'NADIA',
      status: 'NADIA_HANDLED',
      matchedRules,
      resolutionSummary: `Ditangani mandiri oleh COO NADIA (Risiko ${riskAssessment}) tanpa mengganggu antrean keputusan CEO.`,
    };
  }

  const riskAssessment: 'HIGH' | 'CRITICAL' = riskScore >= 4 ? 'CRITICAL' : 'HIGH';
  return {
    tier: 'CEO_CRITICAL',
    riskAssessment,
    handledBy: 'CEO',
    status: 'PENDING',
    matchedRules,
    resolutionSummary: `Dieskalasi oleh COO NADIA ke antrean persetujuan CEO (Risiko ${riskAssessment}).`,
  };
}
