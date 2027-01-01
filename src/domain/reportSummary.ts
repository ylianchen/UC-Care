import type {
  BowelLog,
  ClinicalMilestone,
  DailyCheckin,
} from '../types/uc.ts';
import { getRecentDateKeys } from '../utils/date.ts';
import { calculateDailySccai } from './sccai.ts';

export interface DailyTrendPoint {
  dateKey: string;
  sccai: number;
  totalStools: number;
  nocturnalCount: number;
  hasBlood: boolean;
  hasAnyRecord: boolean;
}

export interface DoctorReportSummary {
  startDateKey: string;
  endDateKey: string;
  daysCount: number;
  recordedDaysCount: number;
  totalBowelCount: number;
  avgDailyBowels: number;
  nocturnalDays: number;
  nocturnalTotalCount: number;
  bloodDays: number;
  bloodDaysPercent: number;
  avgSccai: number;
  peakSccai: number;
  latestCalprotectin: ClinicalMilestone | null;
  latestCrp: ClinicalMilestone | null;
  medsSummary: Array<{ name: string; days: number }>;
  recentChanges: ClinicalMilestone[];
  trendPoints: DailyTrendPoint[];
}

export function buildDoctorReportSummary(
  daysCount: number,
  endDateKey: string,
  bowelLogs: readonly BowelLog[],
  dailyCheckins: readonly DailyCheckin[],
  allMilestones: readonly ClinicalMilestone[],
): DoctorReportSummary {
  const dateKeys = getRecentDateKeys(daysCount, endDateKey);
  const startDateKey = dateKeys[0];

  const logsByDay = new Map<string, BowelLog[]>();
  for (const log of bowelLogs) {
    const arr = logsByDay.get(log.dateKey) ?? [];
    arr.push(log);
    logsByDay.set(log.dateKey, arr);
  }

  const checkinsByDay = new Map<string, DailyCheckin>();
  for (const c of dailyCheckins) {
    checkinsByDay.set(c.dateKey, c);
  }

  let totalBowelCount = 0;
  let nocturnalDays = 0;
  let nocturnalTotalCount = 0;
  let bloodDays = 0;
  let recordedDaysCount = 0;
  let sccaiSum = 0;
  let peakSccai = 0;
  const medDaysMap = new Map<string, number>();

  const trendPoints: DailyTrendPoint[] = dateKeys.map((dk) => {
    const dayLogs = logsByDay.get(dk) ?? [];
    const dayCheckin = checkinsByDay.get(dk);
    const hasAnyRecord = dayLogs.length > 0 || Boolean(dayCheckin);
    const sccaiSummary = calculateDailySccai(dayLogs, dayCheckin);

    if (hasAnyRecord) {
      recordedDaysCount += 1;
      sccaiSum += sccaiSummary.totalScore;
      if (sccaiSummary.totalScore > peakSccai) {
        peakSccai = sccaiSummary.totalScore;
      }
    }

    totalBowelCount += sccaiSummary.totalBowelCount;
    if (sccaiSummary.nocturnalCount > 0) {
      nocturnalDays += 1;
      nocturnalTotalCount += sccaiSummary.nocturnalCount;
    }
    const hasBlood = sccaiSummary.bloodLogCount > 0;
    if (hasBlood) {
      bloodDays += 1;
    }

    if (dayCheckin) {
      for (const med of dayCheckin.medsTaken) {
        medDaysMap.set(med, (medDaysMap.get(med) ?? 0) + 1);
      }
    }

    return {
      dateKey: dk,
      sccai: sccaiSummary.totalScore,
      totalStools: sccaiSummary.totalBowelCount,
      nocturnalCount: sccaiSummary.nocturnalCount,
      hasBlood,
      hasAnyRecord,
    };
  });

  const denomForAverage = recordedDaysCount > 0 ? recordedDaysCount : daysCount;
  const avgDailyBowels = Number((totalBowelCount / denomForAverage).toFixed(1));
  const avgSccai = recordedDaysCount > 0 ? Number((sccaiSum / recordedDaysCount).toFixed(1)) : 0;
  const bloodDaysPercent = Number(((bloodDays / denomForAverage) * 100).toFixed(1));

  const sortedMilestonesDesc = [...allMilestones].sort((a, b) =>
    b.dateKey.localeCompare(a.dateKey),
  );
  const latestCalprotectin =
    sortedMilestonesDesc.find((m) => m.type === 'lab_calprotectin') ?? null;
  const latestCrp = sortedMilestonesDesc.find((m) => m.type === 'lab_crp') ?? null;
  const recentChanges = sortedMilestonesDesc.filter(
    (m) =>
      m.dateKey >= startDateKey &&
      m.dateKey <= endDateKey &&
      (m.type === 'med_change' || m.type === 'endoscopy'),
  );

  const medsSummary = Array.from(medDaysMap.entries())
    .map(([name, days]) => ({ name, days }))
    .sort((a, b) => b.days - a.days);

  return {
    startDateKey,
    endDateKey,
    daysCount,
    recordedDaysCount,
    totalBowelCount,
    avgDailyBowels,
    nocturnalDays,
    nocturnalTotalCount,
    bloodDays,
    bloodDaysPercent,
    avgSccai,
    peakSccai,
    latestCalprotectin,
    latestCrp,
    medsSummary,
    recentChanges,
    trendPoints,
  };
}
