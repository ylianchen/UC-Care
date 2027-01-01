import Dexie, { type Table } from 'dexie';
import type {
  AppSettingRecord,
  BowelLog,
  ClinicalMilestone,
  DailyCheckin,
  MealLog,
  UcBackupPayload,
} from '../types/uc.ts';
import { formatDateKey } from '../utils/date.ts';

export const DEFAULT_MEDICATIONS = [
  '美沙拉嗪肠溶片（口服）',
  '美沙拉嗪栓剂 / 灌肠液',
];

export const DEFAULT_SAFE_FOODS = [
  '白粥 + 蒸蛋',
  '软面条 + 嫩豆腐',
  '蒸山药 + 清蒸鱼',
  '香蕉 + 苏打饼干',
];

class UcCareDatabase extends Dexie {
  bowelLogs!: Table<BowelLog, string>;
  mealLogs!: Table<MealLog, string>;
  dailyCheckins!: Table<DailyCheckin, string>;
  clinicalMilestones!: Table<ClinicalMilestone, string>;
  appSettings!: Table<AppSettingRecord, string>;

  constructor() {
    super('uc-care-db');
    this.version(1).stores({
      bowelLogs: 'id, timestamp, dateKey',
      mealLogs: 'id, timestamp, dateKey',
      dailyCheckins: 'dateKey',
      clinicalMilestones: 'id, dateKey, type',
      appSettings: 'key',
    });
  }
}

export const db = new UcCareDatabase();

export async function addBowelLog(log: BowelLog): Promise<string> {
  return db.bowelLogs.add(log);
}

export async function updateBowelLog(id: string, changes: Partial<BowelLog>): Promise<number> {
  return db.bowelLogs.update(id, changes);
}

export async function deleteBowelLog(id: string): Promise<void> {
  await db.bowelLogs.delete(id);
}

export async function addMealLog(log: MealLog): Promise<string> {
  return db.mealLogs.add(log);
}

export async function updateMealLog(id: string, changes: Partial<MealLog>): Promise<number> {
  return db.mealLogs.update(id, changes);
}

export async function deleteMealLog(id: string): Promise<void> {
  await db.mealLogs.delete(id);
}

export async function upsertDailyCheckin(checkin: DailyCheckin): Promise<string> {
  return db.dailyCheckins.put(checkin);
}

export async function deleteDailyCheckin(dateKey: string): Promise<void> {
  await db.dailyCheckins.delete(dateKey);
}

export async function addClinicalMilestone(milestone: ClinicalMilestone): Promise<string> {
  return db.clinicalMilestones.add(milestone);
}

export async function updateClinicalMilestone(
  id: string,
  changes: Partial<ClinicalMilestone>,
): Promise<number> {
  return db.clinicalMilestones.update(id, changes);
}

export async function deleteClinicalMilestone(id: string): Promise<void> {
  await db.clinicalMilestones.delete(id);
}

export async function saveSettingList(
  key: AppSettingRecord['key'],
  list: string[],
): Promise<void> {
  await db.appSettings.put({ key, value: list });
}

export async function clearAllHealthData(): Promise<void> {
  await db.transaction(
    'rw',
    [db.bowelLogs, db.mealLogs, db.dailyCheckins, db.clinicalMilestones],
    async () => {
      await db.bowelLogs.clear();
      await db.mealLogs.clear();
      await db.dailyCheckins.clear();
      await db.clinicalMilestones.clear();
    },
  );
}

export async function exportBackupPayload(
  fallbackMedications: string[] = DEFAULT_MEDICATIONS,
  fallbackSafeFoods: string[] = DEFAULT_SAFE_FOODS,
): Promise<UcBackupPayload> {
  const [bowelLogs, mealLogs, dailyCheckins, clinicalMilestones, medsRecord, foodsRecord] =
    await Promise.all([
      db.bowelLogs.toArray(),
      db.mealLogs.toArray(),
      db.dailyCheckins.toArray(),
      db.clinicalMilestones.toArray(),
      db.appSettings.get('medications'),
      db.appSettings.get('safeFoods'),
    ]);

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    app: 'uc-care',
    data: {
      bowelLogs,
      mealLogs,
      dailyCheckins,
      clinicalMilestones,
      medications: medsRecord?.value ?? fallbackMedications,
      safeFoods: foodsRecord?.value ?? fallbackSafeFoods,
    },
  };
}

export function getBackupFilename(): string {
  const compactDate = formatDateKey().replaceAll('-', '');
  return `uc-care-backup-${compactDate}.json`;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function validateBackupPayload(raw: unknown): UcBackupPayload {
  if (!isObject(raw)) {
    throw new Error('备份文件格式无效：根节点必须是 JSON 对象');
  }
  if (raw.app !== 'uc-care' || raw.version !== 1 || !isObject(raw.data)) {
    throw new Error('备份文件不兼容：缺少 UC-Care v1 标识或 data 字段');
  }

  const { data } = raw;
  if (
    !Array.isArray(data.bowelLogs) ||
    !Array.isArray(data.mealLogs) ||
    !Array.isArray(data.dailyCheckins) ||
    !Array.isArray(data.clinicalMilestones)
  ) {
    throw new Error('备份数据不完整：记录列表格式错误');
  }

  for (const item of data.bowelLogs) {
    if (!isObject(item) || typeof item.id !== 'string' || typeof item.dateKey !== 'string') {
      throw new Error('排便记录中存在损坏条目');
    }
  }
  for (const item of data.mealLogs) {
    if (!isObject(item) || typeof item.id !== 'string' || typeof item.dateKey !== 'string') {
      throw new Error('饮食记录中存在损坏条目');
    }
  }
  for (const item of data.dailyCheckins) {
    if (!isObject(item) || typeof item.dateKey !== 'string') {
      throw new Error('每日状态记录中存在损坏条目');
    }
  }
  for (const item of data.clinicalMilestones) {
    if (!isObject(item) || typeof item.id !== 'string' || typeof item.dateKey !== 'string') {
      throw new Error('临床里程碑记录中存在损坏条目');
    }
  }

  return raw as unknown as UcBackupPayload;
}

export async function importBackupPayload(
  payload: UcBackupPayload,
  mode: 'replace' | 'merge',
): Promise<void> {
  await db.transaction(
    'rw',
    [db.bowelLogs, db.mealLogs, db.dailyCheckins, db.clinicalMilestones, db.appSettings],
    async () => {
      if (mode === 'replace') {
        await db.bowelLogs.clear();
        await db.mealLogs.clear();
        await db.dailyCheckins.clear();
        await db.clinicalMilestones.clear();
      }

      if (payload.data.bowelLogs.length > 0) {
        await db.bowelLogs.bulkPut(payload.data.bowelLogs);
      }
      if (payload.data.mealLogs.length > 0) {
        await db.mealLogs.bulkPut(payload.data.mealLogs);
      }
      if (payload.data.dailyCheckins.length > 0) {
        await db.dailyCheckins.bulkPut(payload.data.dailyCheckins);
      }
      if (payload.data.clinicalMilestones.length > 0) {
        await db.clinicalMilestones.bulkPut(payload.data.clinicalMilestones);
      }
      if (Array.isArray(payload.data.medications) && payload.data.medications.length > 0) {
        if (mode === 'replace') {
          await db.appSettings.put({ key: 'medications', value: payload.data.medications });
        } else {
          const current = await db.appSettings.get('medications');
          const merged = Array.from(
            new Set([...(current?.value ?? DEFAULT_MEDICATIONS), ...payload.data.medications]),
          );
          await db.appSettings.put({ key: 'medications', value: merged });
        }
      }
      if (Array.isArray(payload.data.safeFoods) && payload.data.safeFoods.length > 0) {
        if (mode === 'replace') {
          await db.appSettings.put({ key: 'safeFoods', value: payload.data.safeFoods });
        } else {
          const current = await db.appSettings.get('safeFoods');
          const merged = Array.from(
            new Set([...(current?.value ?? DEFAULT_SAFE_FOODS), ...payload.data.safeFoods]),
          );
          await db.appSettings.put({ key: 'safeFoods', value: merged });
        }
      }
    },
  );
}
