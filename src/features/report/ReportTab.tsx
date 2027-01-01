import { useMemo, useRef, useState } from 'react';
import { confirm } from 'mdui/functions/confirm.js';
import { snackbar } from 'mdui/functions/snackbar.js';
import {
  MduiDeletableChip,
  MduiDialogControl,
  MduiTextFieldControl,
  SegmentedGroup,
} from '../../components/MduiControls.tsx';
import {
  clearAllHealthData,
  exportBackupPayload,
  getBackupFilename,
  importBackupPayload,
  saveSettingList,
  validateBackupPayload,
} from '../../db/database.ts';
import {
  useAllMilestones,
  useMedications,
  useRangeRecords,
  useSafeFoods,
} from '../../db/hooks.ts';
import { seed14DayDemoData } from '../../db/seedDemoData.ts';
import { buildDoctorReportSummary } from '../../domain/reportSummary.ts';
import {
  translateMealNote,
  translateMedication,
  translateMilestoneText,
  useI18n,
} from '../../i18n/useI18n.ts';
import {
  applyThemePreference,
  getSavedThemePreference,
  type ThemePreference,
} from '../../theme/theme.ts';
import type { UcBackupPayload } from '../../types/uc.ts';
import { formatDateKey, formatShortMonthDay, getRecentDateKeys } from '../../utils/date.ts';
import { triggerHaptic } from '../../utils/haptics.ts';

type ReportPeriod = '14' | '30' | '90';

export function ReportTab() {
  const { locale, t } = useI18n();
  const [period, setPeriod] = useState<ReportPeriod>('14');
  const [themePref, setThemePref] = useState<ThemePreference>(() => getSavedThemePreference());

  const [newMed, setNewMed] = useState('');
  const [newSafeFood, setNewSafeFood] = useState('');
  const [pendingImport, setPendingImport] = useState<UcBackupPayload | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const daysNum = Number(period);
  const todayKey = formatDateKey();
  const startKey = getRecentDateKeys(daysNum, todayKey)[0];

  const { bowelLogs, dailyCheckins } = useRangeRecords(startKey, todayKey);
  const allMilestones = useAllMilestones();
  const medications = useMedications(t.defaults.medications);
  const safeFoods = useSafeFoods(t.defaults.safeFoods);

  const summary = useMemo(
    () =>
      buildDoctorReportSummary(
        daysNum,
        todayKey,
        bowelLogs,
        dailyCheckins,
        allMilestones,
      ),
    [daysNum, todayKey, bowelLogs, dailyCheckins, allMilestones],
  );

  const localizedMedsSummary = useMemo(() => {
    const merged = new Map<string, number>();
    for (const item of summary.medsSummary) {
      const name = translateMedication(item.name, t);
      merged.set(name, (merged.get(name) ?? 0) + item.days);
    }
    return Array.from(merged.entries())
      .map(([name, days]) => ({ name, days }))
      .sort((a, b) => b.days - a.days);
  }, [summary.medsSummary, t]);
  const sparkline = useMemo(() => {
    const pts = summary.trendPoints;
    const width = 560;
    const height = 100;
    const padX = 12;
    const padY = 12;
    const maxScore = Math.max(6, summary.peakSccai, ...pts.map((p) => p.sccai));
    const innerW = width - padX * 2;
    const innerH = height - padY * 2;

    const toY = (score: number) => padY + innerH - (score / maxScore) * innerH;
    const coords = pts.map((p, idx) => {
      const x = pts.length <= 1 ? width / 2 : padX + (idx / (pts.length - 1)) * innerW;
      const y = toY(p.sccai);
      return { x, y, point: p };
    });

    const polyline = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    return {
      width,
      height,
      padX,
      yRemission: toY(2),
      yFlare: toY(5),
      polyline,
      coords,
    };
  }, [summary]);

  const handleThemeChange = (next: ThemePreference) => {
    setThemePref(next);
    applyThemePreference(next);
    triggerHaptic(8);
  };

  const handleAddMed = async () => {
    const trimmed = newMed.trim();
    if (!trimmed) return;
    if (medications.includes(trimmed)) {
      snackbar({ message: t.report.medDuplicateToast, autoCloseDelay: 2000 });
      return;
    }
    await saveSettingList('medications', [...medications, trimmed]);
    setNewMed('');
    triggerHaptic(10);
  };

  const handleRemoveMed = async (target: string) => {
    await saveSettingList(
      'medications',
      medications.filter((m) => m !== target),
    );
  };

  const handleAddSafeFood = async () => {
    const trimmed = newSafeFood.trim();
    if (!trimmed) return;
    if (safeFoods.includes(trimmed)) {
      snackbar({ message: t.report.foodDuplicateToast, autoCloseDelay: 2000 });
      return;
    }
    await saveSettingList('safeFoods', [...safeFoods, trimmed]);
    setNewSafeFood('');
    triggerHaptic(10);
  };

  const handleRemoveSafeFood = async (target: string) => {
    await saveSettingList(
      'safeFoods',
      safeFoods.filter((f) => f !== target),
    );
  };

  const handleExportJson = async () => {
    const payload = await exportBackupPayload(t.defaults.medications, t.defaults.safeFoods);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = getBackupFilename();
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    triggerHaptic(15);
    snackbar({ message: t.report.exportedToast(a.download), autoCloseDelay: 2800 });
  };

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const validated = validateBackupPayload(parsed);
      setPendingImport(validated);
    } catch {
      snackbar({ message: t.report.parseErrorToast, autoCloseDelay: 3500 });
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleConfirmImport = async (mode: 'replace' | 'merge') => {
    if (!pendingImport) return;
    await importBackupPayload(pendingImport, mode);
    setPendingImport(null);
    triggerHaptic(18);
    snackbar({
      message: mode === 'replace' ? t.report.importedReplaceToast : t.report.importedMergeToast,
      autoCloseDelay: 2800,
    });
  };

  const handleSeedDemo = () => {
    confirm({
      headline: t.report.loadDemoConfirmTitle,
      description: t.report.loadDemoConfirmDesc,
      confirmText: t.report.loadDemoConfirmBtn,
      cancelText: t.common.cancel,
      onConfirm: async () => {
        await seed14DayDemoData(locale);
        triggerHaptic(18);
        snackbar({ message: t.report.loadedDemoToast, autoCloseDelay: 2800 });
      },
    });
  };

  const handleClearAll = () => {
    confirm({
      headline: t.report.clearConfirmTitle,
      description: t.report.clearConfirmDesc,
      confirmText: t.report.clearConfirmBtn,
      cancelText: t.common.cancel,
      onConfirm: async () => {
        await clearAllHealthData();
        triggerHaptic(18);
        snackbar({ message: t.report.clearedToast, autoCloseDelay: 2500 });
      },
    });
  };

  return (
    <div className="uc-section-stack">
      {/* Period selector & Print CTA (screen only) */}
      <div className="uc-no-print uc-section-stack" style={{ gap: '12px' }}>
        <SegmentedGroup value={period} onChange={setPeriod} ariaLabel={t.report.periodAria}>
          <mdui-segmented-button value="14">{t.report.days14}</mdui-segmented-button>
          <mdui-segmented-button value="30">{t.report.days30}</mdui-segmented-button>
          <mdui-segmented-button value="90">{t.report.days90}</mdui-segmented-button>
        </SegmentedGroup>
      </div>

      {/* Doctor-Friendly Summary Card (Printable A4 Single-Page Target) */}
      <div className="uc-print-sheet">
        <div className="uc-print-header">
          <div>
            <h2 className="uc-print-title">{t.report.sheetTitle}</h2>
            <div className="uc-field-hint">
              {t.report.sheetRange(
                summary.startDateKey,
                summary.endDateKey,
                summary.daysCount,
                summary.recordedDaysCount,
              )}
            </div>
          </div>
          <mdui-button
            variant="tonal"
            className="uc-no-print"
            onClick={() => {
              triggerHaptic(12);
              window.print();
            }}
          >
            <mdui-icon-print slot="icon"></mdui-icon-print>
            {t.report.printBtn}
          </mdui-button>
        </div>

        {/* Core Clinical KPI Grid */}
        <div className="uc-report-kpi-grid">
          <div className="uc-report-kpi-box">
            <span className="uc-field-hint">{t.report.kpiAvgBowels}</span>
            <strong className="uc-report-kpi-val">
              {summary.avgDailyBowels}
              {t.report.kpiPerDayUnit}
            </strong>
            <span className="uc-field-hint">{t.report.kpiTotalBowels(summary.totalBowelCount)}</span>
          </div>
          <div className="uc-report-kpi-box">
            <span className="uc-field-hint">{t.report.kpiNocturnal}</span>
            <strong className="uc-report-kpi-val">
              {summary.nocturnalDays} {t.common.days}
            </strong>
            <span className="uc-field-hint">
              {t.report.kpiNocturnalTotal(summary.nocturnalTotalCount)}
            </span>
          </div>
          <div className="uc-report-kpi-box">
            <span className="uc-field-hint">{t.report.kpiBloodRate}</span>
            <strong className="uc-report-kpi-val">{summary.bloodDaysPercent}%</strong>
            <span className="uc-field-hint">{t.report.kpiBloodDays(summary.bloodDays)}</span>
          </div>
          <div className="uc-report-kpi-box">
            <span className="uc-field-hint">{t.report.kpiSccai}</span>
            <strong className="uc-report-kpi-val">
              {summary.avgSccai} / {summary.peakSccai}
            </strong>
            <span className="uc-field-hint">{t.report.kpiSccaiHint}</span>
          </div>
        </div>

        {/* SCCAI Sparkline for Doctor Quick Scan & Print */}
        <div className="uc-report-block">
          <div className="uc-field-header" style={{ marginBottom: '4px' }}>
            <span className="uc-field-title">{t.report.sparklineTitle}</span>
            <span className="uc-field-hint">
              {formatShortMonthDay(summary.startDateKey)} — {formatShortMonthDay(summary.endDateKey)}
            </span>
          </div>
          <svg
            viewBox={`0 0 ${sparkline.width} ${sparkline.height}`}
            className="uc-print-sparkline"
            role="img"
            aria-label={t.report.sparklineAria}
          >
            <line
              x1={sparkline.padX}
              y1={sparkline.yRemission}
              x2={sparkline.width - sparkline.padX}
              y2={sparkline.yRemission}
              stroke="currentColor"
              strokeOpacity="0.35"
              strokeDasharray="4 4"
            />
            <line
              x1={sparkline.padX}
              y1={sparkline.yFlare}
              x2={sparkline.width - sparkline.padX}
              y2={sparkline.yFlare}
              stroke="currentColor"
              strokeOpacity="0.45"
              strokeDasharray="2 3"
            />
            {sparkline.coords.length > 1 && (
              <polyline
                fill="none"
                stroke="rgb(var(--mdui-color-primary))"
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={sparkline.polyline}
              />
            )}
            {sparkline.coords.map((c) =>
              c.point.hasAnyRecord ? (
                <circle
                  key={c.point.dateKey}
                  cx={c.x}
                  cy={c.y}
                  r={c.point.hasBlood ? 3.5 : 2.2}
                  fill={
                    c.point.hasBlood
                      ? 'rgb(var(--mdui-color-flare))'
                      : 'rgb(var(--mdui-color-primary))'
                  }
                />
              ) : null,
            )}
          </svg>
        </div>

        {/* Labs & Medication Changes */}
        <div className="uc-report-two-col">
          <div className="uc-report-block">
            <div className="uc-field-title" style={{ marginBottom: '6px' }}>
              {t.report.latestLabsTitle}
            </div>
            <div className="uc-report-list">
              <div>
                {t.report.calprotectinLabel}
                <strong>
                  {summary.latestCalprotectin
                    ? `${summary.latestCalprotectin.numericValue ?? '—'} ${
                        summary.latestCalprotectin.unit ?? ''
                      } (${summary.latestCalprotectin.dateKey})`
                    : t.common.noneRecorded}
                </strong>
              </div>
              <div>
                {t.report.crpLabel}
                <strong>
                  {summary.latestCrp
                    ? `${summary.latestCrp.numericValue ?? '—'} ${
                        summary.latestCrp.unit ?? ''
                      } (${summary.latestCrp.dateKey})`
                    : t.common.noneRecorded}
                </strong>
              </div>
            </div>
          </div>

          <div className="uc-report-block">
            <div className="uc-field-title" style={{ marginBottom: '6px' }}>
              {t.report.medsChangesTitle}
            </div>
            <div className="uc-report-list">
              {localizedMedsSummary.length === 0 ? (
                <div>{t.report.noMedsInRange}</div>
              ) : (
                localizedMedsSummary.map((m) => (
                  <div key={m.name}>
                    {m.name}:{' '}
                    <strong>
                      {m.days} {t.common.days}
                    </strong>
                  </div>
                ))
              )}
              {summary.recentChanges.map((ch) => (
                <div key={ch.id}>
                  [{ch.dateKey}] {t.milestoneTypes[ch.type]}: {translateMilestoneText(ch.title, t)}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="uc-print-footer-note">{t.report.printDisclaimer}</div>
      </div>

      {/* Theme Appearance */}
      <div className="uc-tonal-card uc-form-card-stack uc-no-print">
        <div className="uc-field-header" style={{ marginBottom: 0 }}>
          <div>
            <div className="uc-field-title">{t.report.themeTitle}</div>
            <div className="uc-field-hint">{t.report.themeHint}</div>
          </div>
        </div>
        <SegmentedGroup value={themePref} onChange={handleThemeChange} ariaLabel={t.report.themeAria}>
          <mdui-segmented-button value="auto">{t.report.themeAuto}</mdui-segmented-button>
          <mdui-segmented-button value="light">{t.report.themeLight}</mdui-segmented-button>
          <mdui-segmented-button value="dark">{t.report.themeDark}</mdui-segmented-button>
        </SegmentedGroup>
      </div>

      {/* Medication & Safe Foods Presets */}
      <div className="uc-tonal-card uc-form-card-stack uc-no-print">
        <div>
          <div className="uc-field-title" style={{ marginBottom: '8px' }}>
            {t.report.presetsMedsTitle}
          </div>
          <div className="uc-chip-wrap" style={{ marginBottom: '10px' }}>
            {medications.map((med) => (
              <MduiDeletableChip key={med} onDelete={() => void handleRemoveMed(med)}>
                {translateMedication(med, t)}
              </MduiDeletableChip>
            ))}
          </div>
          <div className="uc-inline-add-row">
            <div style={{ flex: 1, minWidth: 0 }}>
              <MduiTextFieldControl
                label={t.report.addMedLabel}
                placeholder={t.report.addMedPlaceholder}
                value={newMed}
                onChange={setNewMed}
              />
            </div>
            <mdui-button variant="tonal" className="uc-touch-target" onClick={handleAddMed}>
              {t.common.add}
            </mdui-button>
          </div>
        </div>

        <div>
          <div className="uc-field-title" style={{ marginBottom: '8px' }}>
            {t.report.presetsFoodsTitle}
          </div>
          <div className="uc-chip-wrap" style={{ marginBottom: '10px' }}>
            {safeFoods.map((food) => (
              <MduiDeletableChip key={food} onDelete={() => void handleRemoveSafeFood(food)}>
                {translateMealNote(food, t)}
              </MduiDeletableChip>
            ))}
          </div>
          <div className="uc-inline-add-row">
            <div style={{ flex: 1, minWidth: 0 }}>
              <MduiTextFieldControl
                label={t.report.addFoodLabel}
                placeholder={t.report.addFoodPlaceholder}
                value={newSafeFood}
                onChange={setNewSafeFood}
              />
            </div>
            <mdui-button variant="tonal" className="uc-touch-target" onClick={handleAddSafeFood}>
              {t.common.add}
            </mdui-button>
          </div>
        </div>
      </div>

      {/* Data Sovereignty: JSON Export/Import & Demo/Clear */}
      <div className="uc-tonal-card uc-form-card-stack uc-no-print">
        <div>
          <div className="uc-field-title">{t.report.dataTitle}</div>
          <div className="uc-field-hint">{t.report.dataHint}</div>
        </div>

        <div className="uc-action-grid-2">
          <mdui-button variant="filled" className="uc-touch-target" onClick={handleExportJson}>
            <mdui-icon-download slot="icon"></mdui-icon-download>
            {t.report.exportBtn}
          </mdui-button>
          <mdui-button
            variant="outlined"
            className="uc-touch-target"
            onClick={() => fileInputRef.current?.click()}
          >
            <mdui-icon-upload slot="icon"></mdui-icon-upload>
            {t.report.importBtn}
          </mdui-button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          style={{ display: 'none' }}
          onChange={(e) => void handleFileSelected(e.target.files?.[0])}
        />

        <div className="uc-action-grid-2">
          <mdui-button variant="tonal" className="uc-touch-target" onClick={handleSeedDemo}>
            {t.report.loadDemoBtn}
          </mdui-button>
          <mdui-button
            variant="text"
            className="uc-touch-target"
            style={{ color: 'rgb(var(--mdui-color-error))' }}
            onClick={handleClearAll}
          >
            <mdui-icon-delete slot="icon"></mdui-icon-delete>
            {t.report.clearAllBtn}
          </mdui-button>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="uc-disclaimer-box uc-no-print">{t.report.disclaimer}</div>

      {/* JSON Import Confirmation Dialog */}
      <MduiDialogControl
        open={Boolean(pendingImport)}
        onClose={() => setPendingImport(null)}
        headline={t.report.importDialogHeadline}
        actions={
          pendingImport ? (
            <>
              <mdui-button slot="action" variant="text" onClick={() => setPendingImport(null)}>
                {t.common.cancel}
              </mdui-button>
              <mdui-button
                slot="action"
                variant="tonal"
                onClick={() => void handleConfirmImport('merge')}
              >
                {t.report.importMergeBtn}
              </mdui-button>
              <mdui-button
                slot="action"
                variant="filled"
                onClick={() => void handleConfirmImport('replace')}
              >
                {t.report.importReplaceBtn}
              </mdui-button>
            </>
          ) : undefined
        }
      >
        {pendingImport && (
          <div className="uc-dialog-form">
            <div className="uc-field-hint">
              {t.report.importExportedAt}
              {new Date(pendingImport.exportedAt).toLocaleString(t.intlLocale)}
            </div>
            <div className="uc-report-list">
              <div>{t.report.importBowelCount(pendingImport.data.bowelLogs.length)}</div>
              <div>{t.report.importMealCount(pendingImport.data.mealLogs.length)}</div>
              <div>{t.report.importCheckinCount(pendingImport.data.dailyCheckins.length)}</div>
              <div>{t.report.importMilestoneCount(pendingImport.data.clinicalMilestones.length)}</div>
            </div>
          </div>
        )}
      </MduiDialogControl>
    </div>
  );
}
