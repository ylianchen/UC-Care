import { useEffect, useMemo, useState } from 'react';
import { confirm } from 'mdui/functions/confirm.js';
import { snackbar } from 'mdui/functions/snackbar.js';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  MduiDialogControl,
  MduiTextFieldControl,
  SegmentedGroup,
} from '../../components/MduiControls.tsx';
import {
  addClinicalMilestone,
  deleteClinicalMilestone,
  updateClinicalMilestone,
} from '../../db/database.ts';
import { useAllMilestones, useRangeRecords } from '../../db/hooks.ts';
import { calculateDailySccai } from '../../domain/sccai.ts';
import { translateMilestoneText, useI18n } from '../../i18n/useI18n.ts';
import { readCssRgbVar, subscribeThemeChange } from '../../theme/theme.ts';
import type {
  BowelLog,
  ClinicalMilestone,
  DailyCheckin,
  MilestoneType,
} from '../../types/uc.ts';
import { formatDateKey, formatShortMonthDay, getRecentDateKeys } from '../../utils/date.ts';

type RangeDays = '7' | '30' | '90';

interface ChartDayPoint {
  dateKey: string;
  label: string;
  sccai: number;
  daytime: number;
  nocturnal: number;
  totalStools: number;
  hasBlood: boolean;
  bloodMarkerY: number | null;
}

interface ThemeColors {
  primary: string;
  tertiary: string;
  onSurface: string;
  onSurfaceVariant: string;
  outlineVariant: string;
  surfaceContainerHigh: string;
  remission: string;
  watch: string;
  flare: string;
}

function readThemeChartColors(): ThemeColors {
  return {
    primary: readCssRgbVar('--mdui-color-primary', '#2A6B62'),
    tertiary: readCssRgbVar('--mdui-color-tertiary', '#4A6277'),
    onSurface: readCssRgbVar('--mdui-color-on-surface', '#191C1B'),
    onSurfaceVariant: readCssRgbVar('--mdui-color-on-surface-variant', '#404946'),
    outlineVariant: readCssRgbVar('--mdui-color-outline-variant', '#BFC9C5'),
    surfaceContainerHigh: readCssRgbVar('--mdui-color-surface-container-high', '#E4EAE7'),
    remission: readCssRgbVar('--mdui-color-remission', '#2E7D32'),
    watch: readCssRgbVar('--mdui-color-watch', '#ED6C02'),
    flare: readCssRgbVar('--mdui-color-flare', '#C62828'),
  };
}

interface BarTopShapeProps {
  x?: number;
  y?: number;
  width?: number;
  payload?: ChartDayPoint;
  flareColor: string;
}

function BloodDotTopLabel(props: BarTopShapeProps) {
  const { x = 0, y = 0, width = 0, payload, flareColor } = props;
  if (!payload?.hasBlood) return null;
  const cx = x + width / 2;
  const cy = Math.max(8, y - 7);
  return <circle cx={cx} cy={cy} r={4} fill={flareColor} stroke="#fff" strokeWidth={1.2} />;
}

export function TrendsTab() {
  const { t } = useI18n();
  const [range, setRange] = useState<RangeDays>('30');
  const [colors, setColors] = useState<ThemeColors>(() => readThemeChartColors());

  // Milestone dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [msType, setMsType] = useState<MilestoneType>('lab_calprotectin');
  const [msDateKey, setMsDateKey] = useState(() => formatDateKey());
  const [msTitle, setMsTitle] = useState('');
  const [msNumeric, setMsNumeric] = useState('');
  const [msUnit, setMsUnit] = useState('μg/g');
  const [msNote, setMsNote] = useState('');

  useEffect(() => {
    const refresh = () => {
      // Wait a microtask/frame for MDUI CSS vars to settle on theme switch
      requestAnimationFrame(() => setColors(readThemeChartColors()));
    };
    const unsub = subscribeThemeChange(refresh);
    const observer = new MutationObserver(refresh);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style'],
    });
    return () => {
      unsub();
      observer.disconnect();
    };
  }, []);

  const daysNum = Number(range);
  const todayKey = formatDateKey();
  const dateKeys = useMemo(() => getRecentDateKeys(daysNum, todayKey), [daysNum, todayKey]);
  const startKey = dateKeys[0];

  const { bowelLogs, dailyCheckins, milestones } = useRangeRecords(startKey, todayKey);
  const allMilestones = useAllMilestones();

  const chartData = useMemo<ChartDayPoint[]>(() => {
    const logsByDay = new Map<string, BowelLog[]>();
    for (const log of bowelLogs) {
      const list = logsByDay.get(log.dateKey) ?? [];
      list.push(log);
      logsByDay.set(log.dateKey, list);
    }

    const checkinsByDay = new Map<string, DailyCheckin>();
    for (const c of dailyCheckins) {
      checkinsByDay.set(c.dateKey, c);
    }

    return dateKeys.map((dk) => {
      const logs = logsByDay.get(dk) ?? [];
      const checkin = checkinsByDay.get(dk);
      const sccaiSummary = calculateDailySccai(logs, checkin);
      const hasBlood = sccaiSummary.bloodLogCount > 0;
      return {
        dateKey: dk,
        label: formatShortMonthDay(dk),
        sccai: sccaiSummary.totalScore,
        daytime: sccaiSummary.daytimeCount,
        nocturnal: sccaiSummary.nocturnalCount,
        totalStools: sccaiSummary.totalBowelCount,
        hasBlood,
        bloodMarkerY: hasBlood ? sccaiSummary.totalBowelCount : null,
      };
    });
  }, [bowelLogs, dailyCheckins, dateKeys]);

  const milestonesInRange = useMemo(() => {
    const byDate = new Map<string, ClinicalMilestone[]>();
    for (const m of milestones) {
      const arr = byDate.get(m.dateKey) ?? [];
      arr.push(m);
      byDate.set(m.dateKey, arr);
    }
    return Array.from(byDate.entries()).map(([dk, items]) => ({
      dateKey: dk,
      label: formatShortMonthDay(dk),
      tag: items.map((i) => t.milestoneTypes[i.type]).join('/'),
    }));
  }, [milestones, t]);

  const openNewMilestone = () => {
    setEditingId(null);
    setMsType('lab_calprotectin');
    setMsDateKey(formatDateKey());
    setMsTitle(t.trends.defaultMilestoneTitles.lab_calprotectin);
    setMsNumeric('');
    setMsUnit('μg/g');
    setMsNote('');
    setDialogOpen(true);
  };

  const openEditMilestone = (ms: ClinicalMilestone) => {
    setEditingId(ms.id);
    setMsType(ms.type);
    setMsDateKey(ms.dateKey);
    setMsTitle(translateMilestoneText(ms.title, t));
    setMsNumeric(ms.numericValue !== undefined ? String(ms.numericValue) : '');
    setMsUnit(ms.unit ?? '');
    setMsNote(ms.note ? translateMilestoneText(ms.note, t) : '');
    setDialogOpen(true);
  };

  const handleSelectMilestoneType = (nextType: MilestoneType) => {
    setMsType(nextType);
    if (!editingId) {
      setMsTitle(t.trends.defaultMilestoneTitles[nextType]);
      if (nextType === 'lab_calprotectin') {
        setMsUnit('μg/g');
      } else if (nextType === 'lab_crp') {
        setMsUnit('mg/L');
      } else {
        setMsUnit('');
      }
    }
  };

  const handleSaveMilestone = async () => {
    if (!msTitle.trim()) {
      snackbar({ message: t.trends.milestoneTitleRequired, autoCloseDelay: 2000 });
      return;
    }
    const parsedNum = msNumeric.trim() ? Number(msNumeric.trim()) : undefined;
    const payload: ClinicalMilestone = {
      id: editingId ?? crypto.randomUUID(),
      dateKey: msDateKey,
      type: msType,
      title: msTitle.trim(),
      ...(parsedNum !== undefined && Number.isFinite(parsedNum)
        ? { numericValue: parsedNum, unit: msUnit.trim() || undefined }
        : {}),
      ...(msNote.trim() ? { note: msNote.trim() } : {}),
    };

    if (editingId) {
      await updateClinicalMilestone(editingId, payload);
      snackbar({ message: t.trends.milestoneUpdatedToast, autoCloseDelay: 2200 });
    } else {
      await addClinicalMilestone(payload);
      snackbar({ message: t.trends.milestoneAddedToast, autoCloseDelay: 2200 });
    }
    setDialogOpen(false);
  };

  const handleDeleteMilestone = (id: string) => {
    confirm({
      headline: t.trends.deleteMilestoneConfirm,
      confirmText: t.common.delete,
      cancelText: t.common.cancel,
      onConfirm: async () => {
        await deleteClinicalMilestone(id);
        setDialogOpen(false);
        snackbar({ message: t.trends.milestoneDeletedToast, autoCloseDelay: 2000 });
      },
    });
  };

  const tickInterval = daysNum === 7 ? 0 : daysNum === 30 ? 4 : 13;

  return (
    <div className="uc-section-stack">
      <SegmentedGroup value={range} onChange={setRange} ariaLabel={t.trends.rangeAria}>
        <mdui-segmented-button value="7">{t.trends.days7}</mdui-segmented-button>
        <mdui-segmented-button value="30">{t.trends.days30}</mdui-segmented-button>
        <mdui-segmented-button value="90">{t.trends.days90}</mdui-segmented-button>
      </SegmentedGroup>

      {/* Chart 1: SCCAI Trend AreaChart */}
      <div className="uc-tonal-card">
        <div className="uc-field-header">
          <span className="uc-field-title">{t.trends.sccaiChartTitle}</span>
          <span className="uc-field-hint">{t.trends.sccaiChartHint}</span>
        </div>

        <div className="uc-chart-box">
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData} margin={{ top: 14, right: 12, left: -20, bottom: 4 }}>
              <defs>
                <linearGradient id="ucSccaiFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={colors.primary} stopOpacity={0.32} />
                  <stop offset="95%" stopColor={colors.primary} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={colors.outlineVariant} strokeDasharray="3 3" opacity={0.4} />
              <XAxis
                dataKey="label"
                interval={tickInterval}
                tick={{ fontSize: 11, fill: colors.onSurfaceVariant }}
                axisLine={{ stroke: colors.outlineVariant }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                domain={[0, (max: number) => Math.max(6, max + 1)]}
                tick={{ fontSize: 11, fill: colors.onSurfaceVariant }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: colors.surfaceContainerHigh,
                  border: 'none',
                  borderRadius: '16px',
                  color: colors.onSurface,
                  fontSize: '12px',
                }}
                formatter={(val) => [`${String(val ?? 0)} ${t.common.pts}`, 'SCCAI']}
                labelFormatter={(_lbl, items) => {
                  const first = items?.[0]?.payload as ChartDayPoint | undefined;
                  return first ? `${first.dateKey}` : '';
                }}
              />
              <ReferenceLine
                y={2}
                stroke={colors.remission}
                strokeDasharray="4 4"
                strokeWidth={1.5}
              />
              <ReferenceLine
                y={5}
                stroke={colors.flare}
                strokeDasharray="4 4"
                strokeWidth={1.5}
              />
              {milestonesInRange.map((m, idx) => (
                <ReferenceLine
                  key={m.dateKey}
                  x={m.label}
                  stroke={colors.tertiary}
                  strokeWidth={1.5}
                  strokeDasharray="2 2"
                  label={({ viewBox }) => {
                    const vb = viewBox as { x?: number; y?: number } | undefined;
                    const lx = (vb?.x ?? 0) + 3;
                    const ly = (vb?.y ?? 14) + 12 + (idx % 2) * 14;
                    return (
                      <text
                        x={lx}
                        y={ly}
                        fill={colors.tertiary}
                        fontSize={10}
                        fontWeight={600}
                        textAnchor="start"
                      >
                        {m.tag}
                      </text>
                    );
                  }}
                />
              ))}
              <Area
                type="monotone"
                dataKey="sccai"
                stroke={colors.primary}
                strokeWidth={2.5}
                fill="url(#ucSccaiFill)"
                isAnimationActive={false}
                dot={daysNum <= 30 ? { r: 3, fill: colors.primary } : false}
                activeDot={{ r: 5 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 2: Daily Bowel Frequency Stacked Bar Chart */}
      <div className="uc-tonal-card">
        <div className="uc-field-header">
          <span className="uc-field-title">{t.trends.bowelChartTitle}</span>
          <span className="uc-field-hint">{t.trends.bowelChartHint}</span>
        </div>

        <div className="uc-chart-box">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData} margin={{ top: 18, right: 12, left: -20, bottom: 4 }}>
              <CartesianGrid stroke={colors.outlineVariant} strokeDasharray="3 3" opacity={0.4} />
              <XAxis
                dataKey="label"
                interval={tickInterval}
                tick={{ fontSize: 11, fill: colors.onSurfaceVariant }}
                axisLine={{ stroke: colors.outlineVariant }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                domain={[0, (max: number) => Math.max(4, max + 1)]}
                tick={{ fontSize: 11, fill: colors.onSurfaceVariant }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: colors.surfaceContainerHigh,
                  border: 'none',
                  borderRadius: '16px',
                  color: colors.onSurface,
                  fontSize: '12px',
                }}
                formatter={(val, name) => [
                  `${String(val ?? 0)}${t.common.times ? ` ${t.common.times}` : ''}`,
                  name === 'daytime' ? t.trends.tooltipDaytime : t.trends.tooltipNocturnal,
                ]}
                labelFormatter={(_lbl, items) => {
                  const first = items?.[0]?.payload as ChartDayPoint | undefined;
                  if (!first) return '';
                  return `${first.dateKey}${first.hasBlood ? t.trends.tooltipWithBlood : ''}`;
                }}
              />
              <Bar
                dataKey="daytime"
                stackId="stools"
                fill={colors.primary}
                radius={[4, 4, 0, 0]}
                isAnimationActive={false}
              />
              <Bar
                dataKey="nocturnal"
                stackId="stools"
                fill={colors.watch}
                radius={[6, 6, 0, 0]}
                isAnimationActive={false}
                label={(barProps) => (
                  <BloodDotTopLabel
                    x={Number(barProps.x ?? 0)}
                    y={Number(barProps.y ?? 0)}
                    width={Number(barProps.width ?? 0)}
                    payload={chartData[barProps.index ?? 0]}
                    flareColor={colors.flare}
                  />
                )}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="uc-chart-legend">
          <span className="uc-legend-item">
            <span className="uc-legend-dot" style={{ backgroundColor: colors.primary }}></span>
            {t.trends.legendDaytime}
          </span>
          <span className="uc-legend-item">
            <span className="uc-legend-dot" style={{ backgroundColor: colors.watch }}></span>
            {t.trends.legendNocturnal}
          </span>
          <span className="uc-legend-item">
            <span className="uc-legend-dot" style={{ backgroundColor: colors.flare }}></span>
            {t.trends.legendBlood}
          </span>
        </div>
      </div>

      {/* Clinical Milestones Management */}
      <div className="uc-tonal-card uc-form-card-stack">
        <div className="uc-field-header" style={{ marginBottom: 0 }}>
          <div>
            <div className="uc-field-title">{t.trends.milestonesTitle}</div>
            <div className="uc-field-hint">{t.trends.milestonesHint}</div>
          </div>
          <mdui-button variant="tonal" onClick={openNewMilestone}>
            <mdui-icon-add slot="icon"></mdui-icon-add>
            {t.trends.addMilestoneBtn}
          </mdui-button>
        </div>

        {allMilestones.length === 0 ? (
          <div className="uc-field-hint">{t.trends.milestonesEmpty}</div>
        ) : (
          <div className="uc-section-stack" style={{ gap: '8px' }}>
            {allMilestones.map((ms) => {
              const titleText = translateMilestoneText(ms.title, t);
              const noteText = ms.note ? translateMilestoneText(ms.note, t) : undefined;
              return (
                <mdui-card
                  key={ms.id}
                  variant="filled"
                  clickable
                  className="uc-milestone-row"
                  style={{ backgroundColor: 'rgb(var(--mdui-color-surface-container))' }}
                  onClick={() => openEditMilestone(ms)}
                >
                  <div className="uc-timeline-icon uc-icon-checkin">
                    <mdui-icon-science></mdui-icon-science>
                  </div>
                  <div className="uc-timeline-content">
                    <div className="uc-timeline-head">
                      <span className="uc-timeline-title">
                        {titleText}
                        {ms.numericValue !== undefined
                          ? ` · ${ms.numericValue} ${ms.unit ?? ''}`
                          : ''}
                      </span>
                      <span className="uc-timeline-time">{ms.dateKey}</span>
                    </div>
                    <div className="uc-field-hint">
                      {t.milestoneTypes[ms.type]}
                      {noteText ? ` · ${noteText}` : ''}
                    </div>
                  </div>
                </mdui-card>
              );
            })}
          </div>
        )}
      </div>

      {/* Milestone Add / Edit Dialog */}
      <MduiDialogControl
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        headline={editingId ? t.trends.editMilestoneHeadline : t.trends.addMilestoneHeadline}
        actions={
          <>
            {editingId && (
              <mdui-button
                slot="action"
                variant="text"
                style={{ color: 'rgb(var(--mdui-color-error))' }}
                onClick={() => handleDeleteMilestone(editingId)}
              >
                {t.common.delete}
              </mdui-button>
            )}
            <mdui-button slot="action" variant="text" onClick={() => setDialogOpen(false)}>
              {t.common.cancel}
            </mdui-button>
            <mdui-button slot="action" variant="filled" onClick={handleSaveMilestone}>
              {t.common.save}
            </mdui-button>
          </>
        }
      >
        <div className="uc-dialog-form">
          <div className="uc-pill-grid-4">
            {(['lab_calprotectin', 'lab_crp', 'med_change', 'endoscopy'] as MilestoneType[]).map(
              (typeKey) => (
                <button
                  key={typeKey}
                  type="button"
                  className={`uc-pill-option ${msType === typeKey ? 'is-selected' : ''}`}
                  onClick={() => handleSelectMilestoneType(typeKey)}
                >
                  {t.milestoneTypes[typeKey]}
                </button>
              ),
            )}
          </div>

          <label className="uc-native-input-box">
            <span className="uc-native-input-label">{t.trends.milestoneDateLabel}</span>
            <input
              type="date"
              className="uc-native-input"
              value={msDateKey}
              max={formatDateKey()}
              onChange={(e) => {
                if (e.target.value) setMsDateKey(e.target.value);
              }}
            />
          </label>

          <MduiTextFieldControl label={t.trends.milestoneTitleLabel} value={msTitle} onChange={setMsTitle} />

          {(msType === 'lab_calprotectin' || msType === 'lab_crp') && (
            <div className="uc-datetime-row">
              <MduiTextFieldControl
                label={t.trends.milestoneValueLabel}
                type="number"
                value={msNumeric}
                onChange={setMsNumeric}
                placeholder={t.trends.milestoneValuePlaceholder}
              />
              <MduiTextFieldControl
                label={t.trends.milestoneUnitLabel}
                value={msUnit}
                onChange={setMsUnit}
                placeholder={t.trends.milestoneUnitPlaceholder}
              />
            </div>
          )}

          <MduiTextFieldControl
            label={t.trends.milestoneNoteLabel}
            value={msNote}
            onChange={setMsNote}
            placeholder={t.trends.milestoneNotePlaceholder}
          />
        </div>
      </MduiDialogControl>
    </div>
  );
}
