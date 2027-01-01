import type { BowelLog, ClinicalStatus, DailyCheckin } from '../types/uc.ts';

export interface DailySccaiSummary {
  daytimeCount: number;
  nocturnalCount: number;
  totalBowelCount: number;
  bloodLogCount: number;
  daytimeScore: 0 | 1 | 2 | 3;
  nocturnalScore: 0 | 1 | 2;
  urgencyScore: 0 | 1 | 2 | 3;
  bloodScore: 0 | 1 | 2 | 3;
  wellbeingScore: 0 | 1 | 2 | 3 | 4;
  extraIntestinalScore: number;
  totalScore: number;
  status: ClinicalStatus;
  hasCheckin: boolean;
}

export function scoreDaytimeFrequency(count: number): 0 | 1 | 2 | 3 {
  if (count <= 3) return 0;
  if (count <= 6) return 1;
  if (count <= 9) return 2;
  return 3;
}

export function scoreNocturnalFrequency(count: number): 0 | 1 | 2 {
  if (count <= 0) return 0;
  if (count <= 3) return 1;
  return 2;
}

export function classifySccaiStatus(totalScore: number): ClinicalStatus {
  if (totalScore <= 2) return 'remission';
  if (totalScore <= 4) return 'watch';
  return 'flare';
}

export const CLINICAL_STATUS_LABELS: Record<ClinicalStatus, string> = {
  remission: '缓解期',
  watch: '波动预警',
  flare: '活动/发作期',
};

/**
 * Pure SCCAI calculator for a single day's bowel logs and optional daily check-in.
 */
export function calculateDailySccai(
  bowelLogs: readonly BowelLog[],
  checkin?: DailyCheckin | null,
): DailySccaiSummary {
  let daytimeCount = 0;
  let nocturnalCount = 0;
  let bloodLogCount = 0;
  let maxUrgency: 0 | 1 | 2 | 3 = 0;
  let maxBlood: 0 | 1 | 2 | 3 = 0;

  for (const log of bowelLogs) {
    if (log.isNocturnal) {
      nocturnalCount += 1;
    } else {
      daytimeCount += 1;
    }
    if (log.blood > 0) {
      bloodLogCount += 1;
    }
    if (log.urgency > maxUrgency) {
      maxUrgency = log.urgency;
    }
    if (log.blood > maxBlood) {
      maxBlood = log.blood;
    }
  }

  const daytimeScore = scoreDaytimeFrequency(daytimeCount);
  const nocturnalScore = scoreNocturnalFrequency(nocturnalCount);
  const urgencyScore = maxUrgency;
  const bloodScore = maxBlood;
  const hasCheckin = Boolean(checkin);
  const wellbeingScore = checkin?.wellbeing ?? 0;
  const extraIntestinalScore = checkin?.extraIntestinal.length ?? 0;

  const totalScore =
    daytimeScore +
    nocturnalScore +
    urgencyScore +
    bloodScore +
    wellbeingScore +
    extraIntestinalScore;

  return {
    daytimeCount,
    nocturnalCount,
    totalBowelCount: daytimeCount + nocturnalCount,
    bloodLogCount,
    daytimeScore,
    nocturnalScore,
    urgencyScore,
    bloodScore,
    wellbeingScore,
    extraIntestinalScore,
    totalScore,
    status: classifySccaiStatus(totalScore),
    hasCheckin,
  };
}
