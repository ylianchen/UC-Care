export type BristolScale = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type BloodSeverity = 0 | 1 | 2 | 3;
export type MucusSeverity = 0 | 1 | 2;
export type UrgencySeverity = 0 | 1 | 2 | 3;
export type PainSeverity = 0 | 1 | 2 | 3;
export type WellbeingScore = 0 | 1 | 2 | 3 | 4;
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type MilestoneType = 'lab_calprotectin' | 'lab_crp' | 'med_change' | 'endoscopy';
export type ClinicalStatus = 'remission' | 'watch' | 'flare';

export interface BowelLog {
  id: string;
  timestamp: number;
  dateKey: string;
  bristol: BristolScale;
  blood: BloodSeverity;
  mucus: MucusSeverity;
  urgency: UrgencySeverity;
  isNocturnal: boolean;
  pain?: PainSeverity;
  note?: string;
}

export interface MealLog {
  id: string;
  timestamp: number;
  dateKey: string;
  mealType: MealType;
  tags: string[];
  note: string;
}

export interface DailyCheckin {
  dateKey: string;
  wellbeing: WellbeingScore;
  extraIntestinal: string[];
  triggers: string[];
  medsTaken: string[];
  note?: string;
}

export interface ClinicalMilestone {
  id: string;
  dateKey: string;
  type: MilestoneType;
  title: string;
  numericValue?: number;
  unit?: string;
  note?: string;
}

export interface AppSettingRecord {
  key: 'medications' | 'safeFoods';
  value: string[];
}

export interface UcBackupPayload {
  version: 1;
  exportedAt: string;
  app: 'uc-care';
  data: {
    bowelLogs: BowelLog[];
    mealLogs: MealLog[];
    dailyCheckins: DailyCheckin[];
    clinicalMilestones: ClinicalMilestone[];
    medications?: string[];
    safeFoods?: string[];
  };
}
