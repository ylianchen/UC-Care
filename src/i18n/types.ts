import type {
  BloodSeverity,
  BristolScale,
  ClinicalStatus,
  MealType,
  MilestoneType,
  MucusSeverity,
  PainSeverity,
  UrgencySeverity,
  WellbeingScore,
} from '../types/uc.ts';

export type AppLocale = 'en' | 'zh' | 'ja' | 'de';

export interface LanguageOption {
  code: AppLocale;
  shortLabel: string;
  nativeName: string;
  htmlLang: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', shortLabel: 'EN', nativeName: 'English', htmlLang: 'en' },
  { code: 'zh', shortLabel: '中', nativeName: '简体中文', htmlLang: 'zh-CN' },
  { code: 'ja', shortLabel: '日', nativeName: '日本語', htmlLang: 'ja' },
  { code: 'de', shortLabel: 'DE', nativeName: 'Deutsch', htmlLang: 'de' },
];

export const DIET_TAG_KEYS = [
  'low_residue',
  'spicy',
  'greasy',
  'dairy',
  'high_fiber',
  'raw_cold',
  'caffeine',
  'alcohol',
  'high_sugar',
] as const;

export type DietTagKey = (typeof DIET_TAG_KEYS)[number];

export const EXTRA_INTESTINAL_KEYS = [
  'joint_pain',
  'fatigue',
  'mouth_ulcers',
  'skin_rash',
  'eye_discomfort',
] as const;

export type ExtraIntestinalKey = (typeof EXTRA_INTESTINAL_KEYS)[number];

export const TRIGGER_KEYS = ['stress', 'poor_sleep', 'cold_flu'] as const;

export type TriggerKey = (typeof TRIGGER_KEYS)[number];

export interface TranslationBundle {
  locale: AppLocale;
  intlLocale: string;
  docTitle: string;
  langMenuAria: string;
  tabs: {
    log: string;
    timeline: string;
    trends: string;
    report: string;
  };
  tabHeaders: {
    log: string;
    timeline: string;
    trends: string;
    report: string;
  };
  clinicalStatus: Record<ClinicalStatus, string>;
  bristol: Record<BristolScale, { shortLabel: string; detail: string }>;
  blood: Record<BloodSeverity, string>;
  mucus: Record<MucusSeverity, string>;
  urgency: Record<UrgencySeverity, string>;
  pain: Record<PainSeverity, string>;
  mealTypes: Record<MealType, string>;
  dietTags: Record<DietTagKey, string>;
  wellbeing: Record<WellbeingScore, string>;
  extraIntestinal: Record<ExtraIntestinalKey, string>;
  triggers: Record<TriggerKey, string>;
  milestoneTypes: Record<MilestoneType, string>;
  defaults: {
    medications: string[];
    safeFoods: string[];
  };
  demo: {
    meals: string[];
    milestones: {
      calprotectinTitle: string;
      calprotectinNote: string;
      medChangeTitle: string;
      medChangeNote: string;
      crpTitle: string;
      crpNote: string;
    };
  };
  common: {
    save: string;
    cancel: string;
    delete: string;
    edit: string;
    add: string;
    undo: string;
    optional: string;
    today: string;
    yesterday: string;
    backToToday: string;
    time: string;
    date: string;
    note: string;
    pts: string;
    times: string;
    days: string;
    noneRecorded: string;
    loadingRecords: string;
  };
  log: {
    todayBadgeUnit: string;
    todayBowels: (total: number, nocturnal: number) => string;
    sccaiLine: (score: number, hasCheckin: boolean) => string;
    modeSwitcherAria: string;
    modeBowel: string;
    modeMeal: string;
    modeCheckin: string;
    bristolTitle: string;
    bristolSelected: (type: BristolScale, detail: string) => string;
    bloodTitle: string;
    bloodHint: string;
    mucusTitle: string;
    urgencyTitle: string;
    nocturnalTitle: string;
    nocturnalHint: string;
    nocturnalSwitchAria: string;
    detailsHeader: string;
    detailsFilled: string;
    detailsCollapsedHint: string;
    painTitle: string;
    logDateLabel: string;
    logTimeLabel: string;
    bowelNoteLabel: string;
    bowelNotePlaceholder: string;
    saveBowelBtn: string;
    savedBowelToast: (bristol: BristolScale) => string;
    undoneBowelToast: string;
    mealTypeTitle: string;
    dietTagsTitle: string;
    dietTagsHint: string;
    mealNoteLabel: string;
    mealNotePlaceholder: string;
    safeFoodsHint: string;
    saveMealBtn: string;
    mealEmptyWarn: string;
    savedMealToast: (mealLabel: string) => string;
    undoneMealToast: string;
    wellbeingTitle: string;
    checkinDoneHint: string;
    checkinQuickHint: string;
    extraIntestinalTitle: string;
    triggersTitle: string;
    medsTitle: string;
    medsHint: string;
    medsEmpty: string;
    checkinNoteLabel: string;
    checkinNotePlaceholder: string;
    saveCheckinBtn: string;
    updateCheckinBtn: string;
    savedCheckinToast: string;
    updatedCheckinToast: string;
  };
  timeline: {
    prevDayAria: string;
    nextDayAria: string;
    sccaiTitle: string;
    metricDaytime: string;
    metricNocturnal: string;
    metricBlood: string;
    metricWellbeing: string;
    noCheckinBanner: string;
    dailyStatusPrefix: string;
    medsTakenPrefix: string;
    noMedsTaken: string;
    extraTagPrefix: string;
    triggerTagPrefix: string;
    mixedTimelineTitle: string;
    entryCountHint: (count: number) => string;
    emptyTitle: string;
    emptyHint: string;
    bristolEntryTitle: (bristol: BristolScale, shortLabel: string) => string;
    nocturnalBadge: string;
    mucusTagPrefix: string;
    urgencyTagPrefix: string;
    painTagPrefix: string;
    editBowelHeadline: string;
    deleteBowelConfirmTitle: string;
    deleteBowelConfirmDesc: string;
    updatedBowelToast: string;
    deletedBowelToast: string;
    editMealHeadline: string;
    deleteMealConfirmTitle: string;
    updatedMealToast: string;
    deletedMealToast: string;
    editCheckinHeadline: string;
    deleteCheckinConfirmTitle: string;
    updatedCheckinToast: string;
    deletedCheckinToast: string;
    mucusPrefixShort: string;
  };
  trends: {
    rangeAria: string;
    days7: string;
    days30: string;
    days90: string;
    sccaiChartTitle: string;
    sccaiChartHint: string;
    bowelChartTitle: string;
    bowelChartHint: string;
    legendDaytime: string;
    legendNocturnal: string;
    legendBlood: string;
    tooltipDaytime: string;
    tooltipNocturnal: string;
    tooltipWithBlood: string;
    milestonesTitle: string;
    milestonesHint: string;
    addMilestoneBtn: string;
    milestonesEmpty: string;
    addMilestoneHeadline: string;
    editMilestoneHeadline: string;
    deleteMilestoneConfirm: string;
    milestoneDateLabel: string;
    milestoneTitleLabel: string;
    milestoneValueLabel: string;
    milestoneValuePlaceholder: string;
    milestoneUnitLabel: string;
    milestoneUnitPlaceholder: string;
    milestoneNoteLabel: string;
    milestoneNotePlaceholder: string;
    milestoneTitleRequired: string;
    milestoneAddedToast: string;
    milestoneUpdatedToast: string;
    milestoneDeletedToast: string;
    defaultMilestoneTitles: Record<MilestoneType, string>;
  };
  report: {
    periodAria: string;
    days14: string;
    days30: string;
    days90: string;
    sheetTitle: string;
    sheetRange: (start: string, end: string, days: number, recorded: number) => string;
    printBtn: string;
    kpiAvgBowels: string;
    kpiPerDayUnit: string;
    kpiTotalBowels: (total: number) => string;
    kpiNocturnal: string;
    kpiNocturnalTotal: (total: number) => string;
    kpiBloodRate: string;
    kpiBloodDays: (days: number) => string;
    kpiSccai: string;
    kpiSccaiHint: string;
    sparklineTitle: string;
    sparklineAria: string;
    latestLabsTitle: string;
    calprotectinLabel: string;
    crpLabel: string;
    medsChangesTitle: string;
    noMedsInRange: string;
    printDisclaimer: string;
    themeTitle: string;
    themeHint: string;
    themeAria: string;
    themeAuto: string;
    themeLight: string;
    themeDark: string;
    presetsMedsTitle: string;
    addMedLabel: string;
    addMedPlaceholder: string;
    medDuplicateToast: string;
    presetsFoodsTitle: string;
    addFoodLabel: string;
    addFoodPlaceholder: string;
    foodDuplicateToast: string;
    dataTitle: string;
    dataHint: string;
    exportBtn: string;
    importBtn: string;
    exportedToast: (filename: string) => string;
    parseErrorToast: string;
    loadDemoBtn: string;
    clearAllBtn: string;
    loadDemoConfirmTitle: string;
    loadDemoConfirmDesc: string;
    loadDemoConfirmBtn: string;
    loadedDemoToast: string;
    clearConfirmTitle: string;
    clearConfirmDesc: string;
    clearConfirmBtn: string;
    clearedToast: string;
    disclaimer: string;
    importDialogHeadline: string;
    importExportedAt: string;
    importBowelCount: (n: number) => string;
    importMealCount: (n: number) => string;
    importCheckinCount: (n: number) => string;
    importMilestoneCount: (n: number) => string;
    importMergeBtn: string;
    importReplaceBtn: string;
    importedReplaceToast: string;
    importedMergeToast: string;
  };
}
