import { useLiveQuery } from 'dexie-react-hooks';
import { DEFAULT_MEDICATIONS, DEFAULT_SAFE_FOODS, db } from './database.ts';
import type {
  BowelLog,
  ClinicalMilestone,
  DailyCheckin,
  MealLog,
} from '../types/uc.ts';

export interface DayRecordsResult {
  bowelLogs: BowelLog[];
  mealLogs: MealLog[];
  checkin: DailyCheckin | undefined;
  milestones: ClinicalMilestone[];
  loading: boolean;
}

export function useDayRecords(dateKey: string): DayRecordsResult {
  const data = useLiveQuery(async () => {
    const [bowelLogs, mealLogs, checkin, milestones] = await Promise.all([
      db.bowelLogs.where('dateKey').equals(dateKey).toArray(),
      db.mealLogs.where('dateKey').equals(dateKey).toArray(),
      db.dailyCheckins.get(dateKey),
      db.clinicalMilestones.where('dateKey').equals(dateKey).toArray(),
    ]);
    return { bowelLogs, mealLogs, checkin, milestones };
  }, [dateKey]);

  return {
    bowelLogs: data?.bowelLogs ?? [],
    mealLogs: data?.mealLogs ?? [],
    checkin: data?.checkin,
    milestones: data?.milestones ?? [],
    loading: data === undefined,
  };
}

export interface RangeRecordsResult {
  bowelLogs: BowelLog[];
  mealLogs: MealLog[];
  dailyCheckins: DailyCheckin[];
  milestones: ClinicalMilestone[];
  loading: boolean;
}

export function useRangeRecords(startDateKey: string, endDateKey: string): RangeRecordsResult {
  const data = useLiveQuery(async () => {
    const [bowelLogs, mealLogs, dailyCheckins, milestones] = await Promise.all([
      db.bowelLogs.where('dateKey').between(startDateKey, endDateKey, true, true).toArray(),
      db.mealLogs.where('dateKey').between(startDateKey, endDateKey, true, true).toArray(),
      db.dailyCheckins.where('dateKey').between(startDateKey, endDateKey, true, true).toArray(),
      db.clinicalMilestones.where('dateKey').between(startDateKey, endDateKey, true, true).toArray(),
    ]);
    return { bowelLogs, mealLogs, dailyCheckins, milestones };
  }, [startDateKey, endDateKey]);

  return {
    bowelLogs: data?.bowelLogs ?? [],
    mealLogs: data?.mealLogs ?? [],
    dailyCheckins: data?.dailyCheckins ?? [],
    milestones: data?.milestones ?? [],
    loading: data === undefined,
  };
}

export function useAllMilestones(): ClinicalMilestone[] {
  return (
    useLiveQuery(() => db.clinicalMilestones.orderBy('dateKey').reverse().toArray(), []) ?? []
  );
}

export function useMedications(defaultList: string[] = DEFAULT_MEDICATIONS): string[] {
  const record = useLiveQuery(() => db.appSettings.get('medications'), []);
  return record?.value ?? defaultList;
}

export function useSafeFoods(defaultList: string[] = DEFAULT_SAFE_FOODS): string[] {
  const record = useLiveQuery(() => db.appSettings.get('safeFoods'), []);
  return record?.value ?? defaultList;
}
