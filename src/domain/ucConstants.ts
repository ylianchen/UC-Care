import type {
  BloodSeverity,
  BristolScale,
  MealType,
  MilestoneType,
  MucusSeverity,
  PainSeverity,
  UrgencySeverity,
  WellbeingScore,
} from '../types/uc.ts';

export interface BristolOption {
  value: BristolScale;
  shortLabel: string;
  detail: string;
}

export const BRISTOL_OPTIONS: BristolOption[] = [
  { value: 1, shortLabel: '硬球', detail: '干硬颗粒' },
  { value: 2, shortLabel: '块状', detail: '结块香肠' },
  { value: 3, shortLabel: '裂纹', detail: '表面裂纹' },
  { value: 4, shortLabel: '正常', detail: '光滑成形' },
  { value: 5, shortLabel: '软团', detail: '软块易排' },
  { value: 6, shortLabel: '糊状', detail: '松散糊状' },
  { value: 7, shortLabel: '水样', detail: '全水无块' },
];

export const BLOOD_OPTIONS: Array<{ value: BloodSeverity; label: string; isAlert: boolean }> = [
  { value: 0, label: '无血', isAlert: false },
  { value: 1, label: '纸巾见血', isAlert: true },
  { value: 2, label: '明显混血', isAlert: true },
  { value: 3, label: '几乎纯血', isAlert: true },
];

export const MUCUS_OPTIONS: Array<{ value: MucusSeverity; label: string }> = [
  { value: 0, label: '无' },
  { value: 1, label: '少量' },
  { value: 2, label: '较多' },
];

export const URGENCY_OPTIONS: Array<{ value: UrgencySeverity; label: string }> = [
  { value: 0, label: '无' },
  { value: 1, label: '需尽快' },
  { value: 2, label: '非常急迫' },
  { value: 3, label: '失禁' },
];

export const PAIN_OPTIONS: Array<{ value: PainSeverity; label: string }> = [
  { value: 0, label: '无痛' },
  { value: 1, label: '轻度' },
  { value: 2, label: '中度' },
  { value: 3, label: '重度' },
];

export const MEAL_TYPE_OPTIONS: Array<{ value: MealType; label: string }> = [
  { value: 'breakfast', label: '早餐' },
  { value: 'lunch', label: '午餐' },
  { value: 'dinner', label: '晚餐' },
  { value: 'snack', label: '加餐' },
];

export const DIET_TRIGGER_TAGS = [
  '清淡低渣（安全）',
  '辛辣',
  '油腻/外卖',
  '乳制品',
  '高纤维/粗粮',
  '生冷',
  '咖啡因',
  '酒精',
  '高糖/甜食',
] as const;

export const WELLBEING_OPTIONS: Array<{ value: WellbeingScore; label: string }> = [
  { value: 0, label: '很好 (0)' },
  { value: 1, label: '略差 (1)' },
  { value: 2, label: '较差 (2)' },
  { value: 3, label: '很差 (3)' },
  { value: 4, label: '极差 (4)' },
];

export const EXTRA_INTESTINAL_OPTIONS = [
  '关节痛',
  '极度疲劳',
  '口腔溃疡',
  '皮疹/红斑',
  '眼部不适',
] as const;

export const TRIGGER_OPTIONS = ['压力大', '熬夜/睡眠差', '受凉/感冒'] as const;

export const MILESTONE_TYPE_LABELS: Record<MilestoneType, string> = {
  lab_calprotectin: '钙卫蛋白',
  lab_crp: 'CRP',
  med_change: '用药调整',
  endoscopy: '肠镜结论',
};
