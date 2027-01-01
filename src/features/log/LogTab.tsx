import { useMemo, useState } from 'react';
import { SegmentedGroup } from '../../components/MduiControls.tsx';
import { useDayRecords } from '../../db/hooks.ts';
import { calculateDailySccai } from '../../domain/sccai.ts';
import { useI18n } from '../../i18n/useI18n.ts';
import { formatDateKey } from '../../utils/date.ts';
import { BowelLogForm } from './BowelLogForm.tsx';
import { DailyCheckinForm } from './DailyCheckinForm.tsx';
import { MealLogForm } from './MealLogForm.tsx';

type LogMode = 'bowel' | 'meal' | 'checkin';

export function LogTab() {
  const { t } = useI18n();
  const [mode, setMode] = useState<LogMode>('bowel');
  const todayKey = formatDateKey();
  const { bowelLogs, checkin } = useDayRecords(todayKey);

  const summary = useMemo(
    () => calculateDailySccai(bowelLogs, checkin),
    [bowelLogs, checkin],
  );

  return (
    <div className="uc-section-stack">
      {/* Expressive Hero Today Status Banner */}
      <div className={`uc-hero-strip is-${summary.status}`}>
        <div className="uc-hero-strip-left">
          <div className="uc-hero-count-badge">
            <span className="uc-hero-count-num">{summary.totalBowelCount}</span>
            <span className="uc-hero-count-lbl">{t.log.todayBadgeUnit}</span>
          </div>
          <div className="uc-today-strip-left">
            <span className="uc-today-strip-metric">
              {t.log.todayBowels(summary.totalBowelCount, summary.nocturnalCount)}
            </span>
            <span className="uc-today-strip-sub">
              {t.log.sccaiLine(summary.totalScore, summary.hasCheckin)}
            </span>
          </div>
        </div>
        <span className={`uc-status-badge uc-status-${summary.status}`}>
          <span className="uc-status-dot" aria-hidden="true"></span>
          {t.clinicalStatus[summary.status]}
        </span>
      </div>

      {/* Mode Switcher */}
      <SegmentedGroup value={mode} onChange={setMode} sliding ariaLabel={t.log.modeSwitcherAria}>
        <mdui-segmented-button value="bowel">{t.log.modeBowel}</mdui-segmented-button>
        <mdui-segmented-button value="meal">{t.log.modeMeal}</mdui-segmented-button>
        <mdui-segmented-button value="checkin">{t.log.modeCheckin}</mdui-segmented-button>
      </SegmentedGroup>

      {/* Active Form */}
      {mode === 'bowel' && <BowelLogForm />}
      {mode === 'meal' && <MealLogForm />}
      {mode === 'checkin' && <DailyCheckinForm />}
    </div>
  );
}
