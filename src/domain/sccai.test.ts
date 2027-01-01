import { describe, expect, it } from 'vitest';
import type { BowelLog, DailyCheckin } from '../types/uc.ts';
import {
  calculateDailySccai,
  classifySccaiStatus,
  scoreDaytimeFrequency,
  scoreNocturnalFrequency,
} from './sccai.ts';

function makeBowelLog(overrides: Partial<BowelLog> = {}): BowelLog {
  return {
    id: crypto.randomUUID(),
    timestamp: Date.now(),
    dateKey: '2026-11-22',
    bristol: 4,
    blood: 0,
    mucus: 0,
    urgency: 0,
    isNocturnal: false,
    ...overrides,
  };
}

describe('SCCAI scoring engine', () => {
  it('scores daytime bowel frequency according to SCCAI thresholds', () => {
    expect(scoreDaytimeFrequency(0)).toBe(0);
    expect(scoreDaytimeFrequency(3)).toBe(0);
    expect(scoreDaytimeFrequency(4)).toBe(1);
    expect(scoreDaytimeFrequency(6)).toBe(1);
    expect(scoreDaytimeFrequency(7)).toBe(2);
    expect(scoreDaytimeFrequency(9)).toBe(2);
    expect(scoreDaytimeFrequency(10)).toBe(3);
    expect(scoreDaytimeFrequency(15)).toBe(3);
  });

  it('scores nocturnal bowel frequency according to SCCAI thresholds', () => {
    expect(scoreNocturnalFrequency(0)).toBe(0);
    expect(scoreNocturnalFrequency(1)).toBe(1);
    expect(scoreNocturnalFrequency(3)).toBe(1);
    expect(scoreNocturnalFrequency(4)).toBe(2);
    expect(scoreNocturnalFrequency(6)).toBe(2);
  });

  it('classifies clinical status thresholds accurately', () => {
    expect(classifySccaiStatus(0)).toBe('remission');
    expect(classifySccaiStatus(2)).toBe('remission');
    expect(classifySccaiStatus(3)).toBe('watch');
    expect(classifySccaiStatus(4)).toBe('watch');
    expect(classifySccaiStatus(5)).toBe('flare');
    expect(classifySccaiStatus(12)).toBe('flare');
  });

  it('returns 0 remission when day has no logs and no checkin', () => {
    const summary = calculateDailySccai([]);
    expect(summary.totalScore).toBe(0);
    expect(summary.status).toBe('remission');
    expect(summary.hasCheckin).toBe(false);
    expect(summary.daytimeCount).toBe(0);
    expect(summary.nocturnalCount).toBe(0);
  });

  it('uses maximum blood and urgency across all bowel logs and adds wellbeing + extraIntestinal', () => {
    const logs: BowelLog[] = [
      makeBowelLog({ isNocturnal: false, blood: 0, urgency: 1 }),
      makeBowelLog({ isNocturnal: false, blood: 2, urgency: 0 }),
      makeBowelLog({ isNocturnal: false, blood: 1, urgency: 2 }),
      makeBowelLog({ isNocturnal: false, blood: 0, urgency: 0 }), // 4 daytime -> 1
      makeBowelLog({ isNocturnal: true, blood: 1, urgency: 1 }),  // 1 nocturnal -> 1
    ];
    const checkin: DailyCheckin = {
      dateKey: '2026-11-22',
      wellbeing: 2,
      extraIntestinal: ['关节痛', '极度疲劳'],
      triggers: ['压力大'],
      medsTaken: ['美沙拉嗪肠溶片（口服）'],
    };

    const summary = calculateDailySccai(logs, checkin);
    expect(summary.daytimeCount).toBe(4);
    expect(summary.nocturnalCount).toBe(1);
    expect(summary.bloodLogCount).toBe(3);
    expect(summary.daytimeScore).toBe(1);
    expect(summary.nocturnalScore).toBe(1);
    expect(summary.urgencyScore).toBe(2);
    expect(summary.bloodScore).toBe(2);
    expect(summary.wellbeingScore).toBe(2);
    expect(summary.extraIntestinalScore).toBe(2);
    expect(summary.totalScore).toBe(10);
    expect(summary.status).toBe('flare');
    expect(summary.hasCheckin).toBe(true);
  });

  it('computes watch status cleanly at score 3-4', () => {
    const logs: BowelLog[] = [
      makeBowelLog({ isNocturnal: false, blood: 1, urgency: 1 }),
      makeBowelLog({ isNocturnal: false, blood: 0, urgency: 0 }),
    ];
    const checkin: DailyCheckin = {
      dateKey: '2026-11-22',
      wellbeing: 1,
      extraIntestinal: [],
      triggers: [],
      medsTaken: [],
    };
    const summary = calculateDailySccai(logs, checkin);
    // 0 (daytime=2) + 0 (nocturnal=0) + 1 (urgency) + 1 (blood) + 1 (wellbeing) + 0 = 3
    expect(summary.totalScore).toBe(3);
    expect(summary.status).toBe('watch');
  });
});
