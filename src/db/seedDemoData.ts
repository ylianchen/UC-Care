import { getBundle } from '../i18n/useI18n.ts';
import type { AppLocale } from '../i18n/types.ts';
import type {
  BloodSeverity,
  BowelLog,
  BristolScale,
  ClinicalMilestone,
  DailyCheckin,
  MealLog,
  MucusSeverity,
  PainSeverity,
  UrgencySeverity,
  WellbeingScore,
} from '../types/uc.ts';
import { formatDateKey, parseDateKey, shiftDateKey } from '../utils/date.ts';
import { db } from './database.ts';

function atLocalHour(dateKey: string, hour: number, minute = 0): number {
  const d = parseDateKey(dateKey);
  d.setHours(hour, minute, 0, 0);
  return d.getTime();
}

interface DayBlueprint {
  offsetDays: number;
  daytimeStools: Array<{
    hour: number;
    min: number;
    bristol: BristolScale;
    blood: BloodSeverity;
    mucus: MucusSeverity;
    urgency: UrgencySeverity;
    pain?: PainSeverity;
  }>;
  nocturnalStools: Array<{
    hour: number;
    min: number;
    bristol: BristolScale;
    blood: BloodSeverity;
    mucus: MucusSeverity;
    urgency: UrgencySeverity;
  }>;
  wellbeing: WellbeingScore;
  extraIntestinal: string[];
  triggers: string[];
  useBothMeds: boolean;
  meals: Array<{
    mealType: MealLog['mealType'];
    hour: number;
    tags: string[];
    mealIdx: number;
  }>;
}

const BLUEPRINTS: DayBlueprint[] = [
  {
    offsetDays: -13,
    daytimeStools: [
      { hour: 7, min: 40, bristol: 6, blood: 2, mucus: 2, urgency: 2, pain: 2 },
      { hour: 9, min: 30, bristol: 6, blood: 2, mucus: 1, urgency: 2, pain: 2 },
      { hour: 12, min: 15, bristol: 7, blood: 2, mucus: 2, urgency: 2, pain: 1 },
      { hour: 15, min: 20, bristol: 6, blood: 1, mucus: 1, urgency: 1 },
      { hour: 19, min: 10, bristol: 6, blood: 1, mucus: 1, urgency: 2 },
    ],
    nocturnalStools: [
      { hour: 2, min: 15, bristol: 6, blood: 2, mucus: 2, urgency: 2 },
      { hour: 4, min: 50, bristol: 7, blood: 1, mucus: 1, urgency: 1 },
    ],
    wellbeing: 3,
    extraIntestinal: ['fatigue'],
    triggers: ['poor_sleep', 'stress'],
    useBothMeds: false,
    meals: [
      { mealType: 'breakfast', hour: 8, tags: ['low_residue'], mealIdx: 0 },
      { mealType: 'lunch', hour: 12, tags: ['low_residue'], mealIdx: 1 },
      { mealType: 'dinner', hour: 18, tags: ['low_residue'], mealIdx: 2 },
    ],
  },
  {
    offsetDays: -12,
    daytimeStools: [
      { hour: 8, min: 10, bristol: 6, blood: 2, mucus: 2, urgency: 2, pain: 2 },
      { hour: 10, min: 45, bristol: 6, blood: 2, mucus: 1, urgency: 2 },
      { hour: 14, min: 5, bristol: 6, blood: 1, mucus: 1, urgency: 1 },
      { hour: 17, min: 35, bristol: 5, blood: 1, mucus: 1, urgency: 1 },
      { hour: 20, min: 20, bristol: 6, blood: 1, mucus: 1, urgency: 1 },
    ],
    nocturnalStools: [{ hour: 3, min: 10, bristol: 6, blood: 1, mucus: 1, urgency: 2 }],
    wellbeing: 2,
    extraIntestinal: ['fatigue'],
    triggers: ['stress'],
    useBothMeds: false,
    meals: [
      { mealType: 'breakfast', hour: 8, tags: ['low_residue'], mealIdx: 3 },
      { mealType: 'lunch', hour: 12, tags: ['greasy'], mealIdx: 4 },
      { mealType: 'dinner', hour: 18, tags: ['low_residue'], mealIdx: 5 },
    ],
  },
  {
    offsetDays: -11,
    daytimeStools: [
      { hour: 7, min: 50, bristol: 6, blood: 2, mucus: 1, urgency: 2, pain: 1 },
      { hour: 11, min: 10, bristol: 6, blood: 1, mucus: 1, urgency: 2 },
      { hour: 14, min: 40, bristol: 5, blood: 1, mucus: 1, urgency: 1 },
      { hour: 18, min: 30, bristol: 6, blood: 1, mucus: 1, urgency: 1 },
    ],
    nocturnalStools: [{ hour: 2, min: 45, bristol: 6, blood: 1, mucus: 1, urgency: 1 }],
    wellbeing: 2,
    extraIntestinal: [],
    triggers: [],
    useBothMeds: true,
    meals: [
      { mealType: 'breakfast', hour: 8, tags: ['low_residue'], mealIdx: 0 },
      { mealType: 'lunch', hour: 12, tags: ['low_residue'], mealIdx: 6 },
    ],
  },
  {
    offsetDays: -10,
    daytimeStools: [
      { hour: 8, min: 20, bristol: 5, blood: 1, mucus: 1, urgency: 1 },
      { hour: 12, min: 50, bristol: 6, blood: 1, mucus: 1, urgency: 2 },
      { hour: 16, min: 15, bristol: 5, blood: 1, mucus: 1, urgency: 1 },
      { hour: 20, min: 5, bristol: 5, blood: 1, mucus: 0, urgency: 1 },
    ],
    nocturnalStools: [{ hour: 1, min: 40, bristol: 5, blood: 1, mucus: 1, urgency: 1 }],
    wellbeing: 2,
    extraIntestinal: [],
    triggers: [],
    useBothMeds: true,
    meals: [
      { mealType: 'breakfast', hour: 8, tags: ['low_residue'], mealIdx: 5 },
      { mealType: 'dinner', hour: 19, tags: ['low_residue'], mealIdx: 7 },
    ],
  },
  {
    offsetDays: -9,
    daytimeStools: [
      { hour: 7, min: 35, bristol: 5, blood: 1, mucus: 1, urgency: 1 },
      { hour: 13, min: 10, bristol: 5, blood: 1, mucus: 1, urgency: 1 },
      { hour: 17, min: 45, bristol: 5, blood: 1, mucus: 0, urgency: 1 },
    ],
    nocturnalStools: [{ hour: 4, min: 10, bristol: 5, blood: 1, mucus: 1, urgency: 1 }],
    wellbeing: 1,
    extraIntestinal: [],
    triggers: [],
    useBothMeds: true,
    meals: [{ mealType: 'lunch', hour: 12, tags: ['low_residue'], mealIdx: 8 }],
  },
  {
    offsetDays: -8,
    daytimeStools: [
      { hour: 8, min: 5, bristol: 5, blood: 1, mucus: 1, urgency: 1 },
      { hour: 14, min: 20, bristol: 5, blood: 0, mucus: 1, urgency: 1 },
      { hour: 19, min: 40, bristol: 5, blood: 1, mucus: 0, urgency: 1 },
    ],
    nocturnalStools: [],
    wellbeing: 1,
    extraIntestinal: [],
    triggers: [],
    useBothMeds: true,
    meals: [{ mealType: 'breakfast', hour: 8, tags: ['low_residue'], mealIdx: 0 }],
  },
  {
    offsetDays: -7,
    daytimeStools: [
      { hour: 8, min: 0, bristol: 5, blood: 1, mucus: 0, urgency: 1 },
      { hour: 13, min: 45, bristol: 4, blood: 0, mucus: 0, urgency: 1 },
      { hour: 18, min: 55, bristol: 5, blood: 0, mucus: 1, urgency: 0 },
    ],
    nocturnalStools: [],
    wellbeing: 1,
    extraIntestinal: [],
    triggers: [],
    useBothMeds: true,
    meals: [{ mealType: 'lunch', hour: 12, tags: ['low_residue'], mealIdx: 9 }],
  },
  {
    offsetDays: -6,
    daytimeStools: [
      { hour: 7, min: 50, bristol: 5, blood: 1, mucus: 0, urgency: 1 },
      { hour: 15, min: 30, bristol: 4, blood: 0, mucus: 0, urgency: 0 },
    ],
    nocturnalStools: [],
    wellbeing: 1,
    extraIntestinal: [],
    triggers: ['poor_sleep'],
    useBothMeds: true,
    meals: [{ mealType: 'snack', hour: 16, tags: ['high_sugar'], mealIdx: 10 }],
  },
  {
    offsetDays: -5,
    daytimeStools: [
      { hour: 8, min: 15, bristol: 5, blood: 1, mucus: 0, urgency: 1 },
      { hour: 16, min: 10, bristol: 4, blood: 0, mucus: 0, urgency: 1 },
    ],
    nocturnalStools: [],
    wellbeing: 1,
    extraIntestinal: [],
    triggers: [],
    useBothMeds: true,
    meals: [{ mealType: 'dinner', hour: 18, tags: ['low_residue'], mealIdx: 11 }],
  },
  {
    offsetDays: -4,
    daytimeStools: [
      { hour: 7, min: 40, bristol: 4, blood: 0, mucus: 0, urgency: 1 },
      { hour: 17, min: 20, bristol: 4, blood: 0, mucus: 0, urgency: 0 },
    ],
    nocturnalStools: [],
    wellbeing: 1,
    extraIntestinal: [],
    triggers: [],
    useBothMeds: true,
    meals: [{ mealType: 'lunch', hour: 12, tags: ['low_residue'], mealIdx: 1 }],
  },
  {
    offsetDays: -3,
    daytimeStools: [
      { hour: 8, min: 10, bristol: 4, blood: 0, mucus: 0, urgency: 0 },
      { hour: 18, min: 25, bristol: 4, blood: 0, mucus: 0, urgency: 0 },
    ],
    nocturnalStools: [],
    wellbeing: 0,
    extraIntestinal: [],
    triggers: [],
    useBothMeds: true,
    meals: [{ mealType: 'breakfast', hour: 8, tags: ['low_residue'], mealIdx: 0 }],
  },
  {
    offsetDays: -2,
    daytimeStools: [{ hour: 8, min: 5, bristol: 4, blood: 0, mucus: 0, urgency: 0 }],
    nocturnalStools: [],
    wellbeing: 0,
    extraIntestinal: [],
    triggers: [],
    useBothMeds: true,
    meals: [{ mealType: 'lunch', hour: 12, tags: ['low_residue'], mealIdx: 6 }],
  },
  {
    offsetDays: -1,
    daytimeStools: [
      { hour: 7, min: 55, bristol: 4, blood: 0, mucus: 0, urgency: 0 },
      { hour: 19, min: 15, bristol: 4, blood: 0, mucus: 0, urgency: 0 },
    ],
    nocturnalStools: [],
    wellbeing: 0,
    extraIntestinal: [],
    triggers: [],
    useBothMeds: true,
    meals: [{ mealType: 'dinner', hour: 18, tags: ['low_residue'], mealIdx: 12 }],
  },
  {
    offsetDays: 0,
    daytimeStools: [{ hour: 8, min: 20, bristol: 4, blood: 0, mucus: 0, urgency: 0 }],
    nocturnalStools: [],
    wellbeing: 0,
    extraIntestinal: [],
    triggers: [],
    useBothMeds: false,
    meals: [{ mealType: 'breakfast', hour: 8, tags: ['low_residue'], mealIdx: 0 }],
  },
];

export async function seed14DayDemoData(locale: AppLocale = 'en'): Promise<void> {
  const todayKey = formatDateKey();
  const bundle = getBundle(locale);
  const copy = bundle.demo;
  const meds = bundle.defaults.medications;

  const bowelLogs: BowelLog[] = [];
  const mealLogs: MealLog[] = [];
  const dailyCheckins: DailyCheckin[] = [];

  for (const day of BLUEPRINTS) {
    const dateKey = shiftDateKey(todayKey, day.offsetDays);

    for (const s of day.daytimeStools) {
      bowelLogs.push({
        id: crypto.randomUUID(),
        dateKey,
        timestamp: atLocalHour(dateKey, s.hour, s.min),
        bristol: s.bristol,
        blood: s.blood,
        mucus: s.mucus,
        urgency: s.urgency,
        isNocturnal: false,
        pain: s.pain,
      });
    }

    for (const s of day.nocturnalStools) {
      bowelLogs.push({
        id: crypto.randomUUID(),
        dateKey,
        timestamp: atLocalHour(dateKey, s.hour, s.min),
        bristol: s.bristol,
        blood: s.blood,
        mucus: s.mucus,
        urgency: s.urgency,
        isNocturnal: true,
      });
    }

    for (const m of day.meals) {
      mealLogs.push({
        id: crypto.randomUUID(),
        dateKey,
        timestamp: atLocalHour(dateKey, m.hour, 30),
        mealType: m.mealType,
        tags: m.tags,
        note: copy.meals[m.mealIdx] ?? copy.meals[0],
      });
    }

    dailyCheckins.push({
      dateKey,
      wellbeing: day.wellbeing,
      extraIntestinal: day.extraIntestinal,
      triggers: day.triggers,
      medsTaken: day.useBothMeds ? [meds[0], meds[1]] : [meds[0]],
    });
  }

  const milestones: ClinicalMilestone[] = [
    {
      id: crypto.randomUUID(),
      dateKey: shiftDateKey(todayKey, -12),
      type: 'lab_calprotectin',
      title: copy.milestones.calprotectinTitle,
      numericValue: 420,
      unit: 'μg/g',
      note: copy.milestones.calprotectinNote,
    },
    {
      id: crypto.randomUUID(),
      dateKey: shiftDateKey(todayKey, -11),
      type: 'med_change',
      title: copy.milestones.medChangeTitle,
      note: copy.milestones.medChangeNote,
    },
    {
      id: crypto.randomUUID(),
      dateKey: shiftDateKey(todayKey, -2),
      type: 'lab_crp',
      title: copy.milestones.crpTitle,
      numericValue: 3.2,
      unit: 'mg/L',
      note: copy.milestones.crpNote,
    },
  ];

  await db.transaction(
    'rw',
    [db.bowelLogs, db.mealLogs, db.dailyCheckins, db.clinicalMilestones],
    async () => {
      await db.bowelLogs.clear();
      await db.mealLogs.clear();
      await db.dailyCheckins.clear();
      await db.clinicalMilestones.clear();

      await db.bowelLogs.bulkPut(bowelLogs);
      await db.mealLogs.bulkPut(mealLogs);
      await db.dailyCheckins.bulkPut(dailyCheckins);
      await db.clinicalMilestones.bulkPut(milestones);
    },
  );
}
