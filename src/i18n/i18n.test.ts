import { describe, expect, it } from 'vitest';
import {
  getBundle,
  translateMealNote,
  translateMedication,
  translateMilestoneText,
} from './useI18n.ts';

describe('Multi-locale demo meals, safe foods, and medications', () => {
  it('provides culturally adapted meals, safe foods, and localized medications for all 4 locales', () => {
    const en = getBundle('en');
    const zh = getBundle('zh');
    const ja = getBundle('ja');
    const de = getBundle('de');

    expect(en.defaults.safeFoods.some((f) => f.toLowerCase().includes('white bread'))).toBe(true);
    expect(de.defaults.safeFoods.some((f) => f.includes('Weißbrot'))).toBe(true);
    expect(ja.defaults.safeFoods.some((f) => f.includes('うどん') || f.includes('おかゆ') || f.includes('白がゆ'))).toBe(true);
    expect(zh.defaults.safeFoods.some((f) => f.includes('小米粥'))).toBe(true);

    for (const bundle of [en, zh, ja, de]) {
      expect(bundle.defaults.medications.length).toBeGreaterThanOrEqual(3);
      expect(bundle.demo.meals.length).toBe(13);
    }

    expect(en.defaults.medications[0]).not.toBe(zh.defaults.medications[0]);
    expect(ja.defaults.medications[0]).not.toBe(zh.defaults.medications[0]);
    expect(de.defaults.medications[0]).not.toBe(en.defaults.medications[0]);
  });

  it('dynamically translates legacy Chinese demo meal notes, medications, and milestones into EN/JA/DE', () => {
    const en = getBundle('en');
    const ja = getBundle('ja');
    const de = getBundle('de');

    // Legacy Chinese demo meal strings translate to each locale's culturally adapted dish
    expect(translateMealNote('小米粥 + 蒸水蛋', en)).toBe('White bread + scrambled eggs');
    expect(translateMealNote('小米粥蒸水蛋', en)).toBe('White bread + scrambled eggs');
    expect(translateMealNote('小米粥 + 蒸水蛋', ja)).toBe('白がゆ + 半熟卵');
    expect(translateMealNote('小米粥 + 蒸水蛋', de)).toBe('Weißbrot + weiches Rührei');

    // Custom user-entered meal notes remain untouched
    expect(translateMealNote('Homemade sourdough', en)).toBe('Homemade sourdough');

    // Stored Chinese medication presets translate cleanly across all languages
    expect(translateMedication('美沙拉嗪肠溶片（口服）', en)).toBe('Mesalamine (Oral)');
    expect(translateMedication('美沙拉嗪肠溶片（口服）', ja)).toBe('メサラジン錠（経口）');
    expect(translateMedication('美沙拉嗪肠溶片（口服）', de)).toBe('Mesalazin (Oral)');
    expect(translateMedication('美沙拉嗪栓剂 / 灌肠液', en)).toBe('Mesalamine Suppository / Enema');
    expect(translateMedication('Custom Biologic', en)).toBe('Custom Biologic');

    // Stored milestone titles/notes translate across languages
    expect(translateMilestoneText('粪便钙卫蛋白检测', en)).toBe('Fecal Calprotectin');
    expect(translateMilestoneText('发作初期门诊复查偏高', de)).toBe('Erhöht zu Beginn des Schubs');
  });
});
