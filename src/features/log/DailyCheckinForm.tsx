import { useState } from 'react';
import { snackbar } from 'mdui/functions/snackbar.js';
import {
  MduiSelectableChip,
  MduiTextFieldControl,
} from '../../components/MduiControls.tsx';
import { upsertDailyCheckin } from '../../db/database.ts';
import { useDayRecords, useMedications } from '../../db/hooks.ts';
import { WELLBEING_OPTIONS } from '../../domain/ucConstants.ts';
import {
  normalizeExtraKey,
  normalizeTriggerKey,
  translateMedication,
  useI18n,
} from '../../i18n/useI18n.ts';
import { EXTRA_INTESTINAL_KEYS, TRIGGER_KEYS } from '../../i18n/types.ts';
import type { DailyCheckin, WellbeingScore } from '../../types/uc.ts';
import { formatDateKey } from '../../utils/date.ts';
import { triggerHaptic } from '../../utils/haptics.ts';

interface CheckinBodyProps {
  todayKey: string;
  existing?: DailyCheckin;
  medications: string[];
}

function DailyCheckinFormBody({ todayKey, existing, medications }: CheckinBodyProps) {
  const { t } = useI18n();
  const [wellbeing, setWellbeing] = useState<WellbeingScore>(existing?.wellbeing ?? 0);
  const [extraIntestinal, setExtraIntestinal] = useState<string[]>(() =>
    Array.from(new Set((existing?.extraIntestinal ?? []).map(normalizeExtraKey))),
  );
  const [triggers, setTriggers] = useState<string[]>(() =>
    Array.from(new Set((existing?.triggers ?? []).map(normalizeTriggerKey))),
  );
  const [medsTaken, setMedsTaken] = useState<string[]>(() =>
    Array.from(new Set((existing?.medsTaken ?? []).map((m) => translateMedication(m, t)))),
  );
  const [note, setNote] = useState(existing?.note ?? '');
  const [saving, setSaving] = useState(false);

  const toggleItem = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    item: string,
    selected: boolean,
  ) => {
    setter((prev) =>
      selected ? (prev.includes(item) ? prev : [...prev, item]) : prev.filter((x) => x !== item),
    );
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const payload: DailyCheckin = {
        dateKey: todayKey,
        wellbeing,
        extraIntestinal,
        triggers,
        medsTaken,
        ...(note.trim() ? { note: note.trim() } : {}),
      };
      await upsertDailyCheckin(payload);
      triggerHaptic(18);
      snackbar({
        message: existing ? t.log.updatedCheckinToast : t.log.savedCheckinToast,
        autoCloseDelay: 3000,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="uc-section-stack">
      <div className="uc-tonal-card uc-form-card-stack">
        <div>
          <div className="uc-field-header">
            <span className="uc-field-title">{t.log.wellbeingTitle}</span>
            <span className="uc-field-hint">
              {existing ? t.log.checkinDoneHint : t.log.checkinQuickHint}
            </span>
          </div>
          <div className="uc-pill-track">
            <div className="uc-pill-grid-wellbeing" role="radiogroup" aria-label={t.log.wellbeingTitle}>
              {WELLBEING_OPTIONS.map((opt) => {
                const selected = wellbeing === opt.value;
                const isHighAlert = opt.value >= 3;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={`uc-pill-option uc-touch-target ${
                      selected ? (isHighAlert ? 'is-alert-selected' : 'is-selected') : ''
                    }`}
                    onClick={() => {
                      triggerHaptic(8);
                      setWellbeing(opt.value);
                    }}
                  >
                    {t.wellbeing[opt.value]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div>
          <div className="uc-field-header">
            <span className="uc-field-title">{t.log.extraIntestinalTitle}</span>
          </div>
          <div className="uc-chip-wrap">
            {EXTRA_INTESTINAL_KEYS.map((itemKey) => (
              <MduiSelectableChip
                key={itemKey}
                selected={extraIntestinal.includes(itemKey)}
                onToggle={(sel) => toggleItem(setExtraIntestinal, itemKey, sel)}
              >
                {t.extraIntestinal[itemKey]}
              </MduiSelectableChip>
            ))}
          </div>
        </div>

        <div>
          <div className="uc-field-header">
            <span className="uc-field-title">{t.log.triggersTitle}</span>
          </div>
          <div className="uc-chip-wrap">
            {TRIGGER_KEYS.map((itemKey) => (
              <MduiSelectableChip
                key={itemKey}
                selected={triggers.includes(itemKey)}
                onToggle={(sel) => toggleItem(setTriggers, itemKey, sel)}
              >
                {t.triggers[itemKey]}
              </MduiSelectableChip>
            ))}
          </div>
        </div>

        <div>
          <div className="uc-field-header">
            <span className="uc-field-title">{t.log.medsTitle}</span>
            <span className="uc-field-hint">{t.log.medsHint}</span>
          </div>
          {medications.length === 0 ? (
            <div className="uc-field-hint">{t.log.medsEmpty}</div>
          ) : (
            <div className="uc-chip-wrap">
              {medications.map((med) => {
                const displayMed = translateMedication(med, t);
                return (
                  <MduiSelectableChip
                    key={med}
                    selected={medsTaken.includes(displayMed)}
                    onToggle={(sel) => toggleItem(setMedsTaken, displayMed, sel)}
                  >
                    <mdui-icon-medication slot="icon"></mdui-icon-medication>
                    {displayMed}
                  </MduiSelectableChip>
                );
              })}
            </div>
          )}
        </div>

        <MduiTextFieldControl
          label={t.log.checkinNoteLabel}
          placeholder={t.log.checkinNotePlaceholder}
          value={note}
          onChange={setNote}
        />
      </div>

      <div className="uc-primary-cta-wrap">
        <mdui-button
          variant="filled"
          full-width
          loading={saving || undefined}
          className="uc-primary-submit-btn"
          onClick={handleSave}
        >
          <mdui-icon-check slot="icon"></mdui-icon-check>
          {existing ? t.log.updateCheckinBtn : t.log.saveCheckinBtn}
        </mdui-button>
      </div>
    </div>
  );
}

export function DailyCheckinForm() {
  const { t } = useI18n();
  const todayKey = formatDateKey();
  const { checkin, loading } = useDayRecords(todayKey);
  const medications = useMedications(t.defaults.medications);

  if (loading) {
    return (
      <mdui-card variant="outlined" className="uc-card-padded">
        <span className="uc-field-hint">{t.common.loadingRecords}</span>
      </mdui-card>
    );
  }

  return (
    <DailyCheckinFormBody
      key={`${t.locale}-${checkin ? `loaded-${checkin.dateKey}-${checkin.wellbeing}-${checkin.medsTaken.length}` : 'new'}`}
      todayKey={todayKey}
      existing={checkin}
      medications={medications}
    />
  );
}
