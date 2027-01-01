import { createContext, useContext } from 'react';
import { deBundle } from './locales/de.ts';
import { enBundle } from './locales/en.ts';
import { jaBundle } from './locales/ja.ts';
import { zhBundle } from './locales/zh.ts';
import {
  DIET_TAG_KEYS,
  EXTRA_INTESTINAL_KEYS,
  TRIGGER_KEYS,
  type AppLocale,
  type DietTagKey,
  type ExtraIntestinalKey,
  type TranslationBundle,
  type TriggerKey,
} from './types.ts';

export const LANG_STORAGE_KEY = 'uc-care-lang';

const BUNDLES: Record<AppLocale, TranslationBundle> = {
  en: enBundle,
  zh: zhBundle,
  ja: jaBundle,
  de: deBundle,
};

export function getSavedLocale(): AppLocale {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'zh' || saved === 'ja' || saved === 'de') {
      return saved;
    }
  } catch {
    // Ignore restricted storage errors.
  }
  return 'en';
}

export function getBundle(locale: AppLocale): TranslationBundle {
  return BUNDLES[locale] ?? enBundle;
}

const LEGACY_DIET_MAP = new Map<string, DietTagKey>();
const LEGACY_EXTRA_MAP = new Map<string, ExtraIntestinalKey>();
const LEGACY_TRIGGER_MAP = new Map<string, TriggerKey>();
const LEGACY_MED_INDEX_MAP = new Map<string, number>();
const LEGACY_DEMO_MEAL_INDEX_MAP = new Map<string, number>();
const LEGACY_SAFE_FOOD_INDEX_MAP = new Map<string, number>();
const LEGACY_MILESTONE_FIELD_MAP = new Map<
  string,
  keyof TranslationBundle['demo']['milestones']
>();

for (const bundle of Object.values(BUNDLES)) {
  for (const key of DIET_TAG_KEYS) {
    LEGACY_DIET_MAP.set(key, key);
    LEGACY_DIET_MAP.set(bundle.dietTags[key], key);
  }
  for (const key of EXTRA_INTESTINAL_KEYS) {
    LEGACY_EXTRA_MAP.set(key, key);
    LEGACY_EXTRA_MAP.set(bundle.extraIntestinal[key], key);
  }
  for (const key of TRIGGER_KEYS) {
    LEGACY_TRIGGER_MAP.set(key, key);
    LEGACY_TRIGGER_MAP.set(bundle.triggers[key], key);
  }
  bundle.defaults.medications.forEach((med, idx) => {
    LEGACY_MED_INDEX_MAP.set(med, idx);
  });
  bundle.demo.meals.forEach((meal, idx) => {
    LEGACY_DEMO_MEAL_INDEX_MAP.set(meal, idx);
  });
  bundle.defaults.safeFoods.forEach((food, idx) => {
    LEGACY_SAFE_FOOD_INDEX_MAP.set(food, idx);
  });
  for (const field of Object.keys(bundle.demo.milestones) as Array<
    keyof TranslationBundle['demo']['milestones']
  >) {
    LEGACY_MILESTONE_FIELD_MAP.set(bundle.demo.milestones[field], field);
  }
}

// Legacy pre-refactor medication strings from earlier builds
for (const [legacyMed, idx] of [
  ['美沙拉嗪肠溶片（口服）', 0],
  ['美沙拉嗪栓剂 / 灌肠液', 1],
  ['メサラジン（内服）', 0],
  ['メサラジン坐剤 / 注腸', 1],
] as const) {
  LEGACY_MED_INDEX_MAP.set(legacyMed, idx);
}

// Legacy demo meal & safe food strings from earlier builds so existing IndexedDB records translate seamlessly
for (const [legacyMeal, idx] of [
  ['小米粥蒸水蛋', 0],
  ['白粥 + 蒸蛋', 0],
  ['软面条 + 嫩豆腐', 1],
  ['蒸山药 + 清蒸鱼', 6],
  ['香蕉 + 苏打饼干', 3],
  ['少量饼干 + 温水', 10],
  ['Rice porridge + steamed egg', 0],
  ['Soft noodles + silken tofu', 1],
  ['White porridge + steamed yam', 2],
  ['Porridge + plain crackers', 3],
  ['Takeout chicken soup noodles (oily)', 4],
  ['Steamed egg custard + soft rice', 5],
  ['Steamed fish + soft rice', 6],
  ['Chicken rice congee', 7],
  ['Noodle soup + tender greens', 8],
  ['Soft rice + steamed chicken breast', 9],
  ['Crackers + warm water', 10],
  ['Clear yam soup (low-fat)', 11],
  ['Soft rice + tofu soup', 12],
  ['Rice porridge + Egg', 0],
  ['Soft noodles + Tofu', 1],
  ['Steamed fish + Yam', 6],
  ['Banana + Crackers', 3],
  ['おかゆ + 茶碗蒸し', 0],
  ['白がゆ + 蒸し山芋', 2],
  ['おかゆ + クラッカー', 3],
  ['外食ラーメン（脂多め）', 4],
  ['白身魚の蒸し物 + 軟飯', 6],
  ['煮麺 + やわらか青菜', 8],
  ['軟飯 + 蒸し鶏ささみ', 9],
  ['ビスケット + 白湯', 10],
  ['山芋スープ（脂抜き）', 11],
  ['軟飯 + 豆腐スープ', 12],
  ['Reisbrei + gedämpftes Ei', 0],
  ['Weiche Nudeln + Seidentofu', 1],
  ['Schonkost-Porridge + Süßkartoffel', 2],
  ['Reisbrei + Zwieback', 3],
  ['Lieferdienst-Nudelsuppe (fettig)', 4],
  ['Eierstich + weicher Reis', 5],
  ['Gedünsteter Fisch + Reis', 6],
  ['Hühner-Reis-Suppe', 7],
  ['Nudelsuppe + zartes Gemüse', 8],
  ['Weicher Reis + Hähnchenbrust', 9],
  ['Kekse + warmes Wasser', 10],
  ['Klare Kartoffelsuppe (fettarm)', 11],
  ['Weicher Reis + Tofusuppe', 12],
  ['Reisbrei + Ei', 0],
  ['Weiche Nudeln + Tofu', 1],
  ['Gedünsteter Fisch', 6],
  ['Banane + Zwieback', 3],
] as const) {
  LEGACY_DEMO_MEAL_INDEX_MAP.set(legacyMeal, idx);
}

export function translateDietTag(raw: string, t: TranslationBundle): string {
  const key = LEGACY_DIET_MAP.get(raw);
  return key ? t.dietTags[key] : raw;
}

export function translateExtraIntestinal(raw: string, t: TranslationBundle): string {
  const key = LEGACY_EXTRA_MAP.get(raw);
  return key ? t.extraIntestinal[key] : raw;
}

export function translateTrigger(raw: string, t: TranslationBundle): string {
  const key = LEGACY_TRIGGER_MAP.get(raw);
  return key ? t.triggers[key] : raw;
}

export function translateMedication(raw: string, t: TranslationBundle): string {
  const idx = LEGACY_MED_INDEX_MAP.get(raw);
  return idx !== undefined ? (t.defaults.medications[idx] ?? raw) : raw;
}

export function translateMealNote(raw: string, t: TranslationBundle): string {
  const trimmed = raw.trim();
  const demoIdx = LEGACY_DEMO_MEAL_INDEX_MAP.get(trimmed);
  if (demoIdx !== undefined) {
    return t.demo.meals[demoIdx] ?? raw;
  }
  const safeIdx = LEGACY_SAFE_FOOD_INDEX_MAP.get(trimmed);
  if (safeIdx !== undefined) {
    return t.defaults.safeFoods[safeIdx] ?? raw;
  }
  return raw;
}

export function translateMilestoneText(raw: string, t: TranslationBundle): string {
  const field = LEGACY_MILESTONE_FIELD_MAP.get(raw);
  return field ? t.demo.milestones[field] : raw;
}

export function normalizeDietTagKey(raw: string): string {
  return LEGACY_DIET_MAP.get(raw) ?? raw;
}

export function normalizeExtraKey(raw: string): string {
  return LEGACY_EXTRA_MAP.get(raw) ?? raw;
}

export function normalizeTriggerKey(raw: string): string {
  return LEGACY_TRIGGER_MAP.get(raw) ?? raw;
}

export interface I18nContextValue {
  locale: AppLocale;
  setLocale: (next: AppLocale) => void;
  t: TranslationBundle;
}

export const I18nContext = createContext<I18nContextValue>({
  locale: 'en',
  setLocale: () => {},
  t: enBundle,
});

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
