import { useMemo, useState } from 'react';
import { confirm } from 'mdui/functions/confirm.js';
import { snackbar } from 'mdui/functions/snackbar.js';
import { BristolGlyph } from '../../components/BristolGlyph.tsx';
import {
  MduiDialogControl,
  MduiSelectableChip,
  MduiSwitchControl,
  MduiTextFieldControl,
} from '../../components/MduiControls.tsx';
import {
  deleteBowelLog,
  deleteDailyCheckin,
  deleteMealLog,
  updateBowelLog,
  updateMealLog,
  upsertDailyCheckin,
} from '../../db/database.ts';
import { useDayRecords, useMedications } from '../../db/hooks.ts';
import { calculateDailySccai } from '../../domain/sccai.ts';
import {
  BLOOD_OPTIONS,
  BRISTOL_OPTIONS,
  MEAL_TYPE_OPTIONS,
  MUCUS_OPTIONS,
  PAIN_OPTIONS,
  URGENCY_OPTIONS,
  WELLBEING_OPTIONS,
} from '../../domain/ucConstants.ts';
import {
  normalizeDietTagKey,
  normalizeExtraKey,
  normalizeTriggerKey,
  translateDietTag,
  translateExtraIntestinal,
  translateMealNote,
  translateMedication,
  translateMilestoneText,
  translateTrigger,
  useI18n,
} from '../../i18n/useI18n.ts';
import {
  DIET_TAG_KEYS,
  EXTRA_INTESTINAL_KEYS,
  TRIGGER_KEYS,
} from '../../i18n/types.ts';
import type {
  BloodSeverity,
  BowelLog,
  BristolScale,
  DailyCheckin,
  MealLog,
  MealType,
  MucusSeverity,
  PainSeverity,
  UrgencySeverity,
  WellbeingScore,
} from '../../types/uc.ts';
import {
  buildTimestampFromDateAndTime,
  formatDateKey,
  formatDateLabel,
  formatTimeHM,
  shiftDateKey,
} from '../../utils/date.ts';
import { triggerHaptic } from '../../utils/haptics.ts';

type TimelineEntry =
  | { kind: 'bowel'; timestamp: number; item: BowelLog }
  | { kind: 'meal'; timestamp: number; item: MealLog };

export function TimelineTab() {
  const { locale, t } = useI18n();
  const todayKey = formatDateKey();
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);
  const { bowelLogs, mealLogs, checkin, milestones, loading } = useDayRecords(selectedDateKey);
  const medications = useMedications(t.defaults.medications);
  const listSep = locale === 'zh' || locale === 'ja' ? '、' : ', ';

  // Edit bowel dialog state
  const [editingBowel, setEditingBowel] = useState<BowelLog | null>(null);
  const [bowelTimeHM, setBowelTimeHM] = useState('08:00');
  const [bowelBristol, setBowelBristol] = useState<BristolScale>(4);
  const [bowelBlood, setBowelBlood] = useState<BloodSeverity>(0);
  const [bowelMucus, setBowelMucus] = useState<MucusSeverity>(0);
  const [bowelUrgency, setBowelUrgency] = useState<UrgencySeverity>(0);
  const [bowelNocturnal, setBowelNocturnal] = useState(false);
  const [bowelPain, setBowelPain] = useState<PainSeverity>(0);
  const [bowelNote, setBowelNote] = useState('');

  // Edit meal dialog state
  const [editingMeal, setEditingMeal] = useState<MealLog | null>(null);
  const [mealTimeHM, setMealTimeHM] = useState('12:00');
  const [mealType, setMealType] = useState<MealType>('lunch');
  const [mealTags, setMealTags] = useState<string[]>([]);
  const [mealNote, setMealNote] = useState('');

  // Edit daily checkin dialog state
  const [editingCheckin, setEditingCheckin] = useState<DailyCheckin | null>(null);
  const [checkinWellbeing, setCheckinWellbeing] = useState<WellbeingScore>(0);
  const [checkinExtra, setCheckinExtra] = useState<string[]>([]);
  const [checkinTriggers, setCheckinTriggers] = useState<string[]>([]);
  const [checkinMeds, setCheckinMeds] = useState<string[]>([]);
  const [checkinNote, setCheckinNote] = useState('');

  const summary = useMemo(
    () => calculateDailySccai(bowelLogs, checkin),
    [bowelLogs, checkin],
  );

  const timelineEntries = useMemo<TimelineEntry[]>(() => {
    const combined: TimelineEntry[] = [
      ...bowelLogs.map((item) => ({ kind: 'bowel' as const, timestamp: item.timestamp, item })),
      ...mealLogs.map((item) => ({ kind: 'meal' as const, timestamp: item.timestamp, item })),
    ];
    return combined.sort((a, b) => b.timestamp - a.timestamp);
  }, [bowelLogs, mealLogs]);

  const openBowelEditor = (log: BowelLog) => {
    setEditingBowel(log);
    setBowelTimeHM(formatTimeHM(log.timestamp));
    setBowelBristol(log.bristol);
    setBowelBlood(log.blood);
    setBowelMucus(log.mucus);
    setBowelUrgency(log.urgency);
    setBowelNocturnal(log.isNocturnal);
    setBowelPain(log.pain ?? 0);
    setBowelNote(log.note ?? '');
  };

  const openMealEditor = (log: MealLog) => {
    setEditingMeal(log);
    setMealTimeHM(formatTimeHM(log.timestamp));
    setMealType(log.mealType);
    setMealTags(Array.from(new Set(log.tags.map(normalizeDietTagKey))));
    setMealNote(translateMealNote(log.note, t));
  };

  const openCheckinEditor = (target: DailyCheckin) => {
    setEditingCheckin(target);
    setCheckinWellbeing(target.wellbeing);
    setCheckinExtra(Array.from(new Set(target.extraIntestinal.map(normalizeExtraKey))));
    setCheckinTriggers(Array.from(new Set(target.triggers.map(normalizeTriggerKey))));
    setCheckinMeds(Array.from(new Set(target.medsTaken.map((m) => translateMedication(m, t)))));
    setCheckinNote(target.note ?? '');
  };

  const handleSaveBowelEdit = async () => {
    if (!editingBowel) return;
    await updateBowelLog(editingBowel.id, {
      timestamp: buildTimestampFromDateAndTime(editingBowel.dateKey, bowelTimeHM),
      bristol: bowelBristol,
      blood: bowelBlood,
      mucus: bowelMucus,
      urgency: bowelUrgency,
      isNocturnal: bowelNocturnal,
      pain: bowelPain > 0 ? bowelPain : undefined,
      note: bowelNote.trim() || undefined,
    });
    setEditingBowel(null);
    snackbar({ message: t.timeline.updatedBowelToast, autoCloseDelay: 2200 });
  };

  const handleDeleteBowel = (id: string) => {
    confirm({
      headline: t.timeline.deleteBowelConfirmTitle,
      description: t.timeline.deleteBowelConfirmDesc,
      confirmText: t.common.delete,
      cancelText: t.common.cancel,
      onConfirm: async () => {
        await deleteBowelLog(id);
        setEditingBowel(null);
        snackbar({ message: t.timeline.deletedBowelToast, autoCloseDelay: 2200 });
      },
    });
  };

  const handleSaveMealEdit = async () => {
    if (!editingMeal) return;
    const fallbackNote = mealTags.map((k) => translateDietTag(k, t)).join(listSep);
    await updateMealLog(editingMeal.id, {
      timestamp: buildTimestampFromDateAndTime(editingMeal.dateKey, mealTimeHM),
      mealType,
      tags: mealTags,
      note: mealNote.trim() || fallbackNote,
    });
    setEditingMeal(null);
    snackbar({ message: t.timeline.updatedMealToast, autoCloseDelay: 2200 });
  };

  const handleDeleteMeal = (id: string) => {
    confirm({
      headline: t.timeline.deleteMealConfirmTitle,
      confirmText: t.common.delete,
      cancelText: t.common.cancel,
      onConfirm: async () => {
        await deleteMealLog(id);
        setEditingMeal(null);
        snackbar({ message: t.timeline.deletedMealToast, autoCloseDelay: 2200 });
      },
    });
  };

  const handleSaveCheckinEdit = async () => {
    if (!editingCheckin) return;
    await upsertDailyCheckin({
      dateKey: editingCheckin.dateKey,
      wellbeing: checkinWellbeing,
      extraIntestinal: checkinExtra,
      triggers: checkinTriggers,
      medsTaken: checkinMeds,
      note: checkinNote.trim() || undefined,
    });
    setEditingCheckin(null);
    snackbar({ message: t.timeline.updatedCheckinToast, autoCloseDelay: 2200 });
  };

  const handleDeleteCheckin = (dateKey: string) => {
    confirm({
      headline: t.timeline.deleteCheckinConfirmTitle,
      confirmText: t.common.delete,
      cancelText: t.common.cancel,
      onConfirm: async () => {
        await deleteDailyCheckin(dateKey);
        setEditingCheckin(null);
        snackbar({ message: t.timeline.deletedCheckinToast, autoCloseDelay: 2200 });
      },
    });
  };

  const isToday = selectedDateKey === todayKey;

  return (
    <div className="uc-section-stack">
      {/* Date Switcher */}
      <div className="uc-date-bar">
        <mdui-button-icon
          aria-label={t.timeline.prevDayAria}
          onClick={() => {
            triggerHaptic(8);
            setSelectedDateKey((d) => shiftDateKey(d, -1));
          }}
        >
          <mdui-icon-chevron-left></mdui-icon-chevron-left>
        </mdui-button-icon>

        <div className="uc-date-bar-center">
          <span className="uc-date-bar-title">
            {formatDateLabel(selectedDateKey, t.intlLocale, t.common.today, t.common.yesterday)}
          </span>
          {!isToday && (
            <mdui-button
              variant="text"
              className="uc-back-today-btn"
              onClick={() => {
                triggerHaptic(8);
                setSelectedDateKey(todayKey);
              }}
            >
              {t.common.backToToday}
            </mdui-button>
          )}
        </div>

        <mdui-button-icon
          aria-label={t.timeline.nextDayAria}
          disabled={isToday || undefined}
          onClick={() => {
            if (!isToday) {
              triggerHaptic(8);
              setSelectedDateKey((d) => shiftDateKey(d, 1));
            }
          }}
        >
          <mdui-icon-chevron-right></mdui-icon-chevron-right>
        </mdui-button-icon>
      </div>

      {/* Expressive Hero SCCAI Overview Card */}
      <div className={`uc-sccai-card is-${summary.status}`}>
        <div className="uc-sccai-top">
          <div>
            <div className="uc-field-hint">{t.timeline.sccaiTitle}</div>
            <div className="uc-sccai-score-row">
              <span className="uc-sccai-score">{summary.totalScore}</span>
              <span className="uc-sccai-unit">{t.common.pts}</span>
            </div>
          </div>
          <span className={`uc-status-badge uc-status-${summary.status}`}>
            <span className="uc-status-dot" aria-hidden="true"></span>
            {t.clinicalStatus[summary.status]}
          </span>
        </div>

        <div className="uc-severity-meter" aria-hidden="true">
          {Array.from({ length: 10 }, (_, idx) => {
            const active = idx < Math.min(10, summary.totalScore);
            return (
              <span
                key={idx}
                className={`uc-severity-seg ${
                  active ? `is-active-${summary.status}` : ''
                }`}
              />
            );
          })}
        </div>

        <div className="uc-sccai-metrics">
          <div className="uc-sccai-metric-cell">
            <span className="uc-metric-val">{summary.daytimeCount}</span>
            <span className="uc-metric-lbl">{t.timeline.metricDaytime}</span>
          </div>
          <div className="uc-sccai-metric-cell">
            <span className="uc-metric-val">{summary.nocturnalCount}</span>
            <span className="uc-metric-lbl">{t.timeline.metricNocturnal}</span>
          </div>
          <div className="uc-sccai-metric-cell">
            <span
              className="uc-metric-val"
              style={
                summary.bloodLogCount > 0
                  ? { color: 'rgb(var(--mdui-color-flare))' }
                  : undefined
              }
            >
              {summary.bloodLogCount}
            </span>
            <span className="uc-metric-lbl">{t.timeline.metricBlood}</span>
          </div>
          <div className="uc-sccai-metric-cell">
            <span className="uc-metric-val">{summary.hasCheckin ? summary.wellbeingScore : '—'}</span>
            <span className="uc-metric-lbl">{t.timeline.metricWellbeing}</span>
          </div>
        </div>

        {!summary.hasCheckin && (
          <div className="uc-soft-hint-banner">{t.timeline.noCheckinBanner}</div>
        )}
      </div>

      {/* Clinical Milestones on this date */}
      {milestones.length > 0 && (
        <div className="uc-section-stack" style={{ gap: '8px' }}>
          {milestones.map((ms) => {
            const titleText = translateMilestoneText(ms.title, t);
            const noteText = ms.note ? translateMilestoneText(ms.note, t) : undefined;
            return (
              <div key={ms.id} className="uc-milestone-row">
                <div className="uc-timeline-icon uc-icon-checkin">
                  <mdui-icon-science></mdui-icon-science>
                </div>
                <div className="uc-timeline-content">
                  <div className="uc-timeline-title">
                    {t.milestoneTypes[ms.type]} · {titleText}
                    {ms.numericValue !== undefined ? ` (${ms.numericValue} ${ms.unit ?? ''})` : ''}
                  </div>
                  {noteText && <div className="uc-field-hint">{noteText}</div>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Daily Check-in summary card */}
      {checkin && (
        <mdui-card
          variant="filled"
          clickable
          className="uc-timeline-card"
          onClick={() => openCheckinEditor(checkin)}
        >
          <div className="uc-timeline-icon uc-icon-checkin">
            <mdui-icon-medication></mdui-icon-medication>
          </div>
          <div className="uc-timeline-content">
            <div className="uc-timeline-head">
              <span className="uc-timeline-title">
                {t.timeline.dailyStatusPrefix}
                {t.wellbeing[checkin.wellbeing]}
              </span>
              <span className="uc-timeline-time">{t.common.edit}</span>
            </div>
            <div className="uc-timeline-meta">
              {checkin.medsTaken.length > 0
                ? `${t.timeline.medsTakenPrefix}${checkin.medsTaken
                    .map((m) => translateMedication(m, t))
                    .join(listSep)}`
                : t.timeline.noMedsTaken}
            </div>
            {(checkin.extraIntestinal.length > 0 || checkin.triggers.length > 0) && (
              <div className="uc-timeline-tags">
                {checkin.extraIntestinal.map((item) => (
                  <span key={item} className="uc-mini-tag uc-mini-tag-alert">
                    {t.timeline.extraTagPrefix}
                    {translateExtraIntestinal(item, t)}
                  </span>
                ))}
                {checkin.triggers.map((item) => (
                  <span key={item} className="uc-mini-tag">
                    {t.timeline.triggerTagPrefix}
                    {translateTrigger(item, t)}
                  </span>
                ))}
              </div>
            )}
            {checkin.note && <div className="uc-timeline-note">{checkin.note}</div>}
          </div>
        </mdui-card>
      )}

      {/* Mixed Timeline */}
      <div>
        <div className="uc-field-header" style={{ marginBottom: '10px' }}>
          <span className="uc-field-title">{t.timeline.mixedTimelineTitle}</span>
          <span className="uc-field-hint">
            {t.timeline.entryCountHint(timelineEntries.length)}
          </span>
        </div>

        {loading ? (
          <div className="uc-tonal-card">
            <span className="uc-field-hint">{t.common.loadingRecords}</span>
          </div>
        ) : timelineEntries.length === 0 ? (
          <div className="uc-empty-state">
            <div>{t.timeline.emptyTitle}</div>
            <div className="uc-field-hint">{t.timeline.emptyHint}</div>
          </div>
        ) : (
          <div className="uc-section-stack" style={{ gap: '10px' }}>
            {timelineEntries.map((entry) => {
              if (entry.kind === 'bowel') {
                const log = entry.item;
                const bristolShort = t.bristol[log.bristol].shortLabel;
                const bloodLabel = t.blood[log.blood];
                const mucusLabel = t.mucus[log.mucus];
                const urgencyLabel = t.urgency[log.urgency];
                return (
                  <mdui-card
                    key={log.id}
                    variant="filled"
                    clickable
                    className="uc-timeline-card"
                    onClick={() => openBowelEditor(log)}
                  >
                    <div
                      className={`uc-timeline-icon ${
                        log.blood > 0 ? 'uc-icon-blood' : 'uc-icon-bowel'
                      }`}
                    >
                      <BristolGlyph type={log.bristol} />
                    </div>
                    <div className="uc-timeline-content">
                      <div className="uc-timeline-head">
                        <span className="uc-timeline-title">
                          {t.timeline.bristolEntryTitle(log.bristol, bristolShort)}
                        </span>
                        <span className="uc-timeline-time">{formatTimeHM(log.timestamp)}</span>
                      </div>
                      <div className="uc-timeline-tags">
                        {log.isNocturnal && (
                          <span className="uc-mini-tag uc-mini-tag-primary">
                            {t.timeline.nocturnalBadge}
                          </span>
                        )}
                        <span
                          className={`uc-mini-tag ${
                            log.blood > 0 ? 'uc-mini-tag-alert' : ''
                          }`}
                        >
                          {bloodLabel}
                        </span>
                        {log.mucus > 0 && (
                          <span className="uc-mini-tag">
                            {t.timeline.mucusTagPrefix}
                            {mucusLabel}
                          </span>
                        )}
                        {log.urgency > 0 && (
                          <span className="uc-mini-tag">
                            {t.timeline.urgencyTagPrefix}
                            {urgencyLabel}
                          </span>
                        )}
                        {log.pain !== undefined && log.pain > 0 && (
                          <span className="uc-mini-tag">
                            {t.timeline.painTagPrefix}
                            {t.pain[log.pain]}
                          </span>
                        )}
                      </div>
                      {log.note && <div className="uc-timeline-note">{log.note}</div>}
                    </div>
                  </mdui-card>
                );
              }

              const meal = entry.item;
              const mealLabel = t.mealTypes[meal.mealType];
              const displayMealNote = translateMealNote(meal.note, t);
              return (
                <mdui-card
                  key={meal.id}
                  variant="filled"
                  clickable
                  className="uc-timeline-card"
                  onClick={() => openMealEditor(meal)}
                >
                  <div className="uc-timeline-icon uc-icon-meal">
                    <mdui-icon-restaurant></mdui-icon-restaurant>
                  </div>
                  <div className="uc-timeline-content">
                    <div className="uc-timeline-head">
                      <span className="uc-timeline-title">
                        {mealLabel} · {displayMealNote}
                      </span>
                      <span className="uc-timeline-time">{formatTimeHM(meal.timestamp)}</span>
                    </div>
                    {meal.tags.length > 0 && (
                      <div className="uc-timeline-tags">
                        {meal.tags.map((tag) => (
                          <span key={tag} className="uc-mini-tag">
                            {translateDietTag(tag, t)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </mdui-card>
              );
            })}
          </div>
        )}
      </div>

      {/* Edit Bowel Dialog */}
      <MduiDialogControl
        open={Boolean(editingBowel)}
        onClose={() => setEditingBowel(null)}
        headline={t.timeline.editBowelHeadline}
        actions={
          editingBowel ? (
            <>
              <mdui-button
                slot="action"
                variant="text"
                style={{ color: 'rgb(var(--mdui-color-error))' }}
                onClick={() => handleDeleteBowel(editingBowel.id)}
              >
                {t.common.delete}
              </mdui-button>
              <mdui-button slot="action" variant="text" onClick={() => setEditingBowel(null)}>
                {t.common.cancel}
              </mdui-button>
              <mdui-button slot="action" variant="filled" onClick={handleSaveBowelEdit}>
                {t.common.save}
              </mdui-button>
            </>
          ) : undefined
        }
      >
        {editingBowel && (
          <div className="uc-dialog-form">
            <label className="uc-native-input-box">
              <span className="uc-native-input-label">{t.common.time}</span>
              <input
                type="time"
                className="uc-native-input"
                value={bowelTimeHM}
                onChange={(e) => setBowelTimeHM(e.target.value)}
              />
            </label>

            <div>
              <div className="uc-field-hint" style={{ marginBottom: '6px' }}>
                {t.log.bristolTitle}
              </div>
              <div className="uc-bristol-grid">
                {BRISTOL_OPTIONS.map((b) => (
                  <button
                    key={b.value}
                    type="button"
                    className={`uc-bristol-tile ${bowelBristol === b.value ? 'is-selected' : ''}`}
                    style={{ minHeight: '54px' }}
                    onClick={() => setBowelBristol(b.value)}
                  >
                    <span className="uc-bristol-label">
                      <strong>{b.value}</strong> {t.bristol[b.value].shortLabel}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="uc-field-hint" style={{ marginBottom: '6px' }}>
                {t.log.bloodTitle}
              </div>
              <div className="uc-pill-grid-4">
                {BLOOD_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className={`uc-pill-option ${
                      bowelBlood === opt.value
                        ? opt.isAlert
                          ? 'is-alert-selected'
                          : 'is-selected'
                        : ''
                    }`}
                    onClick={() => setBowelBlood(opt.value)}
                  >
                    {t.blood[opt.value]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="uc-field-hint" style={{ marginBottom: '6px' }}>
                {t.log.mucusTitle} / {t.log.urgencyTitle}
              </div>
              <div className="uc-pill-grid-3" style={{ marginBottom: '8px' }}>
                {MUCUS_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className={`uc-pill-option ${bowelMucus === opt.value ? 'is-selected' : ''}`}
                    onClick={() => setBowelMucus(opt.value)}
                  >
                    {t.timeline.mucusPrefixShort}
                    {t.mucus[opt.value]}
                  </button>
                ))}
              </div>
              <div className="uc-pill-grid-4">
                {URGENCY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className={`uc-pill-option ${bowelUrgency === opt.value ? 'is-selected' : ''}`}
                    onClick={() => setBowelUrgency(opt.value)}
                  >
                    {t.urgency[opt.value]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="uc-field-hint" style={{ marginBottom: '6px' }}>
                {t.log.painTitle}
              </div>
              <div className="uc-pill-grid-4">
                {PAIN_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className={`uc-pill-option ${bowelPain === opt.value ? 'is-selected' : ''}`}
                    onClick={() => setBowelPain(opt.value)}
                  >
                    {t.pain[opt.value]}
                  </button>
                ))}
              </div>
            </div>

            <div className="uc-switch-row" onClick={() => setBowelNocturnal((v) => !v)}>
              <span className="uc-field-title">{t.log.nocturnalTitle}</span>
              <div onClick={(e) => e.stopPropagation()}>
                <MduiSwitchControl checked={bowelNocturnal} onChange={setBowelNocturnal} />
              </div>
            </div>

            <MduiTextFieldControl
              label={t.common.note}
              value={bowelNote}
              onChange={setBowelNote}
              placeholder={t.common.optional}
            />
          </div>
        )}
      </MduiDialogControl>

      {/* Edit Meal Dialog */}
      <MduiDialogControl
        open={Boolean(editingMeal)}
        onClose={() => setEditingMeal(null)}
        headline={t.timeline.editMealHeadline}
        actions={
          editingMeal ? (
            <>
              <mdui-button
                slot="action"
                variant="text"
                style={{ color: 'rgb(var(--mdui-color-error))' }}
                onClick={() => handleDeleteMeal(editingMeal.id)}
              >
                {t.common.delete}
              </mdui-button>
              <mdui-button slot="action" variant="text" onClick={() => setEditingMeal(null)}>
                {t.common.cancel}
              </mdui-button>
              <mdui-button slot="action" variant="filled" onClick={handleSaveMealEdit}>
                {t.common.save}
              </mdui-button>
            </>
          ) : undefined
        }
      >
        {editingMeal && (
          <div className="uc-dialog-form">
            <label className="uc-native-input-box">
              <span className="uc-native-input-label">{t.common.time}</span>
              <input
                type="time"
                className="uc-native-input"
                value={mealTimeHM}
                onChange={(e) => setMealTimeHM(e.target.value)}
              />
            </label>
            <div className="uc-pill-grid-4">
              {MEAL_TYPE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`uc-pill-option ${mealType === opt.value ? 'is-selected' : ''}`}
                  onClick={() => setMealType(opt.value)}
                >
                  {t.mealTypes[opt.value]}
                </button>
              ))}
            </div>
            <div className="uc-chip-wrap">
              {DIET_TAG_KEYS.map((tagKey) => (
                <MduiSelectableChip
                  key={tagKey}
                  selected={mealTags.includes(tagKey)}
                  onToggle={(sel) =>
                    setMealTags((prev) =>
                      sel
                        ? prev.includes(tagKey)
                          ? prev
                          : [...prev, tagKey]
                        : prev.filter((x) => x !== tagKey),
                    )
                  }
                >
                  {t.dietTags[tagKey]}
                </MduiSelectableChip>
              ))}
            </div>
            <MduiTextFieldControl label={t.log.mealNoteLabel} value={mealNote} onChange={setMealNote} />
          </div>
        )}
      </MduiDialogControl>

      {/* Edit Checkin Dialog */}
      <MduiDialogControl
        open={Boolean(editingCheckin)}
        onClose={() => setEditingCheckin(null)}
        headline={t.timeline.editCheckinHeadline}
        actions={
          editingCheckin ? (
            <>
              <mdui-button
                slot="action"
                variant="text"
                style={{ color: 'rgb(var(--mdui-color-error))' }}
                onClick={() => handleDeleteCheckin(editingCheckin.dateKey)}
              >
                {t.common.delete}
              </mdui-button>
              <mdui-button slot="action" variant="text" onClick={() => setEditingCheckin(null)}>
                {t.common.cancel}
              </mdui-button>
              <mdui-button slot="action" variant="filled" onClick={handleSaveCheckinEdit}>
                {t.common.save}
              </mdui-button>
            </>
          ) : undefined
        }
      >
        {editingCheckin && (
          <div className="uc-dialog-form">
            <div className="uc-pill-grid-wellbeing">
              {WELLBEING_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`uc-pill-option ${
                    checkinWellbeing === opt.value ? 'is-selected' : ''
                  }`}
                  onClick={() => setCheckinWellbeing(opt.value)}
                >
                  {t.wellbeing[opt.value]}
                </button>
              ))}
            </div>
            <div className="uc-chip-wrap">
              {EXTRA_INTESTINAL_KEYS.map((itemKey) => (
                <MduiSelectableChip
                  key={itemKey}
                  selected={checkinExtra.includes(itemKey)}
                  onToggle={(sel) =>
                    setCheckinExtra((prev) =>
                      sel
                        ? prev.includes(itemKey)
                          ? prev
                          : [...prev, itemKey]
                        : prev.filter((x) => x !== itemKey),
                    )
                  }
                >
                  {t.extraIntestinal[itemKey]}
                </MduiSelectableChip>
              ))}
            </div>
            <div className="uc-chip-wrap">
              {TRIGGER_KEYS.map((itemKey) => (
                <MduiSelectableChip
                  key={itemKey}
                  selected={checkinTriggers.includes(itemKey)}
                  onToggle={(sel) =>
                    setCheckinTriggers((prev) =>
                      sel
                        ? prev.includes(itemKey)
                          ? prev
                          : [...prev, itemKey]
                        : prev.filter((x) => x !== itemKey),
                    )
                  }
                >
                  {t.triggers[itemKey]}
                </MduiSelectableChip>
              ))}
            </div>
            <div className="uc-chip-wrap">
              {medications.map((med) => {
                const displayMed = translateMedication(med, t);
                return (
                  <MduiSelectableChip
                    key={med}
                    selected={checkinMeds.includes(displayMed)}
                    onToggle={(sel) =>
                      setCheckinMeds((prev) =>
                        sel
                          ? prev.includes(displayMed)
                            ? prev
                            : [...prev, displayMed]
                          : prev.filter((x) => x !== displayMed),
                      )
                    }
                  >
                    {displayMed}
                  </MduiSelectableChip>
                );
              })}
            </div>
            <MduiTextFieldControl label={t.common.note} value={checkinNote} onChange={setCheckinNote} />
          </div>
        )}
      </MduiDialogControl>
    </div>
  );
}
