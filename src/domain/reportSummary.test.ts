import { describe, expect, it } from 'vitest';
import type { BowelLog, ClinicalMilestone, DailyCheckin } from '../types/uc.ts';
import { buildDoctorReportSummary } from './reportSummary.ts';

describe('Doctor report summary calculator', () => {
  it('computes averages, nocturnal counts, blood percentage, and latest labs accurately', () => {
    const endDateKey = '2026-11-22';
    const bowelLogs: BowelLog[] = [
      {
        id: '1',
        dateKey: '2026-11-21',
        timestamp: 1000,
        bristol: 6,
        blood: 2,
        mucus: 1,
        urgency: 2,
        isNocturnal: false,
      },
      {
        id: '2',
        dateKey: '2026-11-21',
        timestamp: 2000,
        bristol: 6,
        blood: 0,
        mucus: 0,
        urgency: 1,
        isNocturnal: true,
      },
      {
        id: '3',
        dateKey: '2026-11-22',
        timestamp: 3000,
        bristol: 4,
        blood: 0,
        mucus: 0,
        urgency: 0,
        isNocturnal: false,
      },
    ];

    const checkins: DailyCheckin[] = [
      {
        dateKey: '2026-11-21',
        wellbeing: 2,
        extraIntestinal: [],
        triggers: [],
        medsTaken: ['美沙拉嗪肠溶片（口服）'],
      },
      {
        dateKey: '2026-11-22',
        wellbeing: 0,
        extraIntestinal: [],
        triggers: [],
        medsTaken: ['美沙拉嗪肠溶片（口服）'],
      },
    ];

    const milestones: ClinicalMilestone[] = [
      {
        id: 'm1',
        dateKey: '2026-11-10',
        type: 'lab_calprotectin',
        title: '钙卫蛋白',
        numericValue: 420,
        unit: 'μg/g',
      },
      {
        id: 'm2',
        dateKey: '2026-11-20',
        type: 'lab_calprotectin',
        title: '钙卫蛋白复查',
        numericValue: 110,
        unit: 'μg/g',
      },
      {
        id: 'm3',
        dateKey: '2026-11-15',
        type: 'med_change',
        title: '加用栓剂',
      },
    ];

    const report = buildDoctorReportSummary(14, endDateKey, bowelLogs, checkins, milestones);

    expect(report.recordedDaysCount).toBe(2);
    expect(report.totalBowelCount).toBe(3);
    expect(report.avgDailyBowels).toBe(1.5);
    expect(report.nocturnalDays).toBe(1);
    expect(report.nocturnalTotalCount).toBe(1);
    expect(report.bloodDays).toBe(1);
    expect(report.bloodDaysPercent).toBe(50);
    // Day 21 SCCAI: daytime(1)->0 + nocturnal(1)->1 + urgency(2) + blood(2) + wellbeing(2) = 7
    // Day 22 SCCAI: 0
    expect(report.peakSccai).toBe(7);
    expect(report.avgSccai).toBe(3.5);
    expect(report.latestCalprotectin?.numericValue).toBe(110);
    expect(report.medsSummary).toEqual([{ name: '美沙拉嗪肠溶片（口服）', days: 2 }]);
    expect(report.recentChanges.length).toBe(1);
  });
});
