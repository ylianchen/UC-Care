import { useRef, useState } from 'react';
import { snackbar } from 'mdui/functions/snackbar.js';
import { BristolGlyph } from '../../components/BristolGlyph.tsx';
import {
  MduiSwitchControl,
  MduiTextFieldControl,
} from '../../components/MduiControls.tsx';
import { addBowelLog, deleteBowelLog } from '../../db/database.ts';
import {
  BLOOD_OPTIONS,
  BRISTOL_OPTIONS,
  MUCUS_OPTIONS,
  PAIN_OPTIONS,
  URGENCY_OPTIONS,
} from '../../domain/ucConstants.ts';
import { useI18n } from '../../i18n/useI18n.ts';
import type {
  BloodSeverity,
  BowelLog,
  BristolScale,
  MucusSeverity,
  PainSeverity,
  UrgencySeverity,
} from '../../types/uc.ts';
import {
  buildTimestampFromDateAndTime,
  formatDateKey,
  formatTimeHM,
  isLikelyNocturnalTime,
} from '../../utils/date.ts';
import { triggerHaptic } from '../../utils/haptics.ts';

function getInitialTimeHM(): string {
  return formatTimeHM(Date.now());
}

export function BowelLogForm() {
  const { t } = useI18n();
  const [bristol, setBristol] = useState<BristolScale>(4);
  const [blood, setBlood] = useState<BloodSeverity>(0);
  const [mucus, setMucus] = useState<MucusSeverity>(0);
  const [urgency, setUrgency] = useState<UrgencySeverity>(0);
  const [isNocturnal, setIsNocturnal] = useState<boolean>(() => isLikelyNocturnalTime());
  const [nocturnalManuallySet, setNocturnalManuallySet] = useState(false);

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [pain, setPain] = useState<PainSeverity>(0);
  const [logDateKey, setLogDateKey] = useState<string>(() => formatDateKey());
  const [logTimeHM, setLogTimeHM] = useState<string>(() => getInitialTimeHM());
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const collapseRef = useRef<HTMLElement | null>(null);

  const resetForm = () => {
    const now = Date.now();
    setBristol(4);
    setBlood(0);
    setMucus(0);
    setUrgency(0);
    setIsNocturnal(isLikelyNocturnalTime(now));
    setNocturnalManuallySet(false);
    setPain(0);
    setLogDateKey(formatDateKey(now));
    setLogTimeHM(formatTimeHM(now));
    setNote('');
  };

  const handleTimeChange = (nextHM: string) => {
    setLogTimeHM(nextHM);
    if (!nocturnalManuallySet && nextHM) {
      const ts = buildTimestampFromDateAndTime(logDateKey, nextHM);
      setIsNocturnal(isLikelyNocturnalTime(ts));
    }
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const now = Date.now();
      const isDefaultNow =
        logDateKey === formatDateKey(now) &&
        Math.abs(buildTimestampFromDateAndTime(logDateKey, logTimeHM) - now) < 120_000;
      const timestamp = isDefaultNow
        ? now
        : buildTimestampFromDateAndTime(logDateKey, logTimeHM);

      const newLog: BowelLog = {
        id: crypto.randomUUID(),
        timestamp,
        dateKey: logDateKey,
        bristol,
        blood,
        mucus,
        urgency,
        isNocturnal,
        ...(pain > 0 ? { pain } : {}),
        ...(note.trim() ? { note: note.trim() } : {}),
      };

      await addBowelLog(newLog);
      triggerHaptic(18);
      resetForm();

      snackbar({
        message: t.log.savedBowelToast(newLog.bristol),
        action: t.common.undo,
        autoCloseDelay: 4000,
        closeOnOutsideClick: false,
        onActionClick: () => {
          void deleteBowelLog(newLog.id).then(() => {
            triggerHaptic(10);
            snackbar({
              message: t.log.undoneBowelToast,
              autoCloseDelay: 2000,
            });
          });
        },
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="uc-section-stack">
      {/* Bristol 1-7 Picker */}
      <div className="uc-tonal-card">
        <div className="uc-field-header">
          <span className="uc-field-title">{t.log.bristolTitle}</span>
          <span className="uc-field-hint">
            {t.log.bristolSelected(bristol, t.bristol[bristol].detail)}
          </span>
        </div>
        <div className="uc-bristol-grid" role="radiogroup" aria-label={t.log.bristolTitle}>
          {BRISTOL_OPTIONS.map((item) => {
            const selected = bristol === item.value;
            return (
              <button
                key={item.value}
                type="button"
                role="radio"
                aria-checked={selected}
                className={`uc-bristol-tile uc-touch-card ${selected ? 'is-selected' : ''}`}
                onClick={() => {
                  triggerHaptic(8);
                  setBristol(item.value);
                }}
              >
                <BristolGlyph type={item.value} />
                <span className="uc-bristol-label">
                  <strong>{item.value}</strong> {t.bristol[item.value].shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Blood & Mucus & Urgency */}
      <div className="uc-tonal-card uc-form-card-stack">
        <div>
          <div className="uc-field-header">
            <span className="uc-field-title">{t.log.bloodTitle}</span>
            <span className="uc-field-hint">{t.log.bloodHint}</span>
          </div>
          <div className="uc-pill-track">
            <div className="uc-pill-grid-4" role="radiogroup" aria-label={t.log.bloodTitle}>
              {BLOOD_OPTIONS.map((opt) => {
                const selected = blood === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={`uc-pill-option uc-touch-target ${
                      selected ? (opt.isAlert ? 'is-alert-selected' : 'is-selected') : ''
                    }`}
                    onClick={() => {
                      triggerHaptic(8);
                      setBlood(opt.value);
                    }}
                  >
                    {t.blood[opt.value]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div>
          <div className="uc-field-header">
            <span className="uc-field-title">{t.log.mucusTitle}</span>
          </div>
          <div className="uc-pill-track">
            <div className="uc-pill-grid-3" role="radiogroup" aria-label={t.log.mucusTitle}>
              {MUCUS_OPTIONS.map((opt) => {
                const selected = mucus === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={`uc-pill-option uc-touch-target ${selected ? 'is-selected' : ''}`}
                    onClick={() => {
                      triggerHaptic(8);
                      setMucus(opt.value);
                    }}
                  >
                    {t.mucus[opt.value]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div>
          <div className="uc-field-header">
            <span className="uc-field-title">{t.log.urgencyTitle}</span>
          </div>
          <div className="uc-pill-track">
            <div className="uc-pill-grid-4" role="radiogroup" aria-label={t.log.urgencyTitle}>
              {URGENCY_OPTIONS.map((opt) => {
                const selected = urgency === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={`uc-pill-option uc-touch-target ${selected ? 'is-selected' : ''}`}
                    onClick={() => {
                      triggerHaptic(8);
                      setUrgency(opt.value);
                    }}
                  >
                    {t.urgency[opt.value]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Nocturnal toggle */}
        <div
          className="uc-switch-row uc-touch-target"
          onClick={() => {
            triggerHaptic(8);
            setNocturnalManuallySet(true);
            setIsNocturnal((prev) => !prev);
          }}
        >
          <div className="uc-switch-text">
            <span className="uc-field-title">{t.log.nocturnalTitle}</span>
            <span className="uc-field-hint">{t.log.nocturnalHint}</span>
          </div>
          <div onClick={(e) => e.stopPropagation()}>
            <MduiSwitchControl
              checked={isNocturnal}
              onChange={(checked) => {
                setNocturnalManuallySet(true);
                setIsNocturnal(checked);
              }}
              ariaLabel={t.log.nocturnalSwitchAria}
            />
          </div>
        </div>
      </div>

      {/* Collapsible optional details */}
      <div className="uc-tonal-collapse-card">
        <mdui-collapse
          ref={collapseRef}
          value={detailsOpen ? ['details'] : undefined}
        >
          <mdui-collapse-item value="details">
            <mdui-list-item
              slot="header"
              onClick={() => {
                triggerHaptic(6);
                setDetailsOpen((prev) => !prev);
              }}
            >
              <span>{t.log.detailsHeader}</span>
              <span slot="description">
                {pain > 0 || note.trim() ? t.log.detailsFilled : t.log.detailsCollapsedHint}
              </span>
              <mdui-icon-expand-more
                slot="end-icon"
                style={{
                  transform: detailsOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 200ms cubic-bezier(0.2, 0, 0, 1)',
                }}
              ></mdui-icon-expand-more>
            </mdui-list-item>

            <div className="uc-collapse-body">
              <div>
                <div className="uc-field-header">
                  <span className="uc-field-title">{t.log.painTitle}</span>
                </div>
                <div className="uc-pill-track">
                  <div className="uc-pill-grid-4" role="radiogroup" aria-label={t.log.painTitle}>
                    {PAIN_OPTIONS.map((opt) => {
                      const selected = pain === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          className={`uc-pill-option uc-touch-target ${selected ? 'is-selected' : ''}`}
                          onClick={() => {
                            triggerHaptic(8);
                            setPain(opt.value);
                          }}
                        >
                          {t.pain[opt.value]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="uc-datetime-row">
                <label className="uc-native-input-box">
                  <span className="uc-native-input-label">{t.log.logDateLabel}</span>
                  <input
                    type="date"
                    className="uc-native-input"
                    value={logDateKey}
                    max={formatDateKey()}
                    onChange={(e) => {
                      if (e.target.value) setLogDateKey(e.target.value);
                    }}
                  />
                </label>
                <label className="uc-native-input-box">
                  <span className="uc-native-input-label">{t.log.logTimeLabel}</span>
                  <input
                    type="time"
                    className="uc-native-input"
                    value={logTimeHM}
                    onChange={(e) => handleTimeChange(e.target.value)}
                  />
                </label>
              </div>

              <MduiTextFieldControl
                label={t.log.bowelNoteLabel}
                placeholder={t.log.bowelNotePlaceholder}
                value={note}
                onChange={setNote}
              />
            </div>
          </mdui-collapse-item>
        </mdui-collapse>
      </div>

      {/* Primary Thumb-Zone CTA */}
      <div className="uc-primary-cta-wrap">
        <mdui-button
          variant="filled"
          full-width
          loading={saving || undefined}
          className="uc-primary-submit-btn"
          onClick={handleSave}
        >
          <mdui-icon-check slot="icon"></mdui-icon-check>
          {t.log.saveBowelBtn}
        </mdui-button>
      </div>
    </div>
  );
}
