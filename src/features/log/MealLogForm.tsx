import { useState } from 'react';
import { snackbar } from 'mdui/functions/snackbar.js';
import {
  MduiSelectableChip,
  MduiTextFieldControl,
  SegmentedGroup,
} from '../../components/MduiControls.tsx';
import { addMealLog, deleteMealLog } from '../../db/database.ts';
import { useSafeFoods } from '../../db/hooks.ts';
import { MEAL_TYPE_OPTIONS } from '../../domain/ucConstants.ts';
import { translateDietTag, translateMealNote, useI18n } from '../../i18n/useI18n.ts';
import { DIET_TAG_KEYS } from '../../i18n/types.ts';
import type { MealLog, MealType } from '../../types/uc.ts';
import { formatDateKey } from '../../utils/date.ts';
import { triggerHaptic } from '../../utils/haptics.ts';

function guessMealType(): MealType {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 10) return 'breakfast';
  if (hour >= 10 && hour < 14) return 'lunch';
  if (hour >= 17 && hour < 21) return 'dinner';
  return 'snack';
}

export function MealLogForm() {
  const { locale, t } = useI18n();
  const safeFoods = useSafeFoods(t.defaults.safeFoods);
  const [mealType, setMealType] = useState<MealType>(() => guessMealType());
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const listSep = locale === 'zh' || locale === 'ja' ? '、' : ', ';

  const toggleTag = (tag: string, selected: boolean) => {
    setSelectedTags((prev) =>
      selected ? (prev.includes(tag) ? prev : [...prev, tag]) : prev.filter((item) => item !== tag),
    );
  };

  const applySafeFood = (food: string) => {
    triggerHaptic(8);
    setNote((prev) => {
      if (!prev.trim()) return food;
      if (prev.includes(food)) return prev;
      return `${prev.trim()}${listSep}${food}`;
    });
    if (!selectedTags.includes('low_residue')) {
      setSelectedTags((prev) => [...prev, 'low_residue']);
    }
  };

  const handleSave = async () => {
    if (saving) return;
    if (!note.trim() && selectedTags.length === 0) {
      snackbar({
        message: t.log.mealEmptyWarn,
        autoCloseDelay: 2500,
      });
      return;
    }

    setSaving(true);
    try {
      const now = Date.now();
      const fallbackNote = selectedTags.map((k) => translateDietTag(k, t)).join(listSep);
      const newMeal: MealLog = {
        id: crypto.randomUUID(),
        timestamp: now,
        dateKey: formatDateKey(now),
        mealType,
        tags: selectedTags,
        note: note.trim() || fallbackNote,
      };

      await addMealLog(newMeal);
      triggerHaptic(18);
      setSelectedTags([]);
      setNote('');

      const mealLabel = t.mealTypes[mealType];
      snackbar({
        message: t.log.savedMealToast(mealLabel),
        action: t.common.undo,
        autoCloseDelay: 4000,
        closeOnOutsideClick: false,
        onActionClick: () => {
          void deleteMealLog(newMeal.id).then(() => {
            triggerHaptic(10);
            snackbar({ message: t.log.undoneMealToast, autoCloseDelay: 2000 });
          });
        },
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
            <span className="uc-field-title">{t.log.mealTypeTitle}</span>
          </div>
          <SegmentedGroup value={mealType} onChange={setMealType} ariaLabel={t.log.mealTypeTitle}>
            {MEAL_TYPE_OPTIONS.map((m) => (
              <mdui-segmented-button key={m.value} value={m.value}>
                {t.mealTypes[m.value]}
              </mdui-segmented-button>
            ))}
          </SegmentedGroup>
        </div>

        <div>
          <div className="uc-field-header">
            <span className="uc-field-title">{t.log.dietTagsTitle}</span>
            <span className="uc-field-hint">{t.log.dietTagsHint}</span>
          </div>
          <div className="uc-chip-wrap">
            {DIET_TAG_KEYS.map((tagKey) => (
              <MduiSelectableChip
                key={tagKey}
                selected={selectedTags.includes(tagKey)}
                onToggle={(sel) => toggleTag(tagKey, sel)}
              >
                {t.dietTags[tagKey]}
              </MduiSelectableChip>
            ))}
          </div>
        </div>

        <div className="uc-form-card-stack" style={{ gap: '12px' }}>
          <MduiTextFieldControl
            label={t.log.mealNoteLabel}
            placeholder={t.log.mealNotePlaceholder}
            value={note}
            onChange={setNote}
          />

          <div>
            <div className="uc-field-hint" style={{ marginBottom: '8px' }}>
              {t.log.safeFoodsHint}
            </div>
            <div className="uc-chip-wrap">
              {safeFoods.map((food) => {
                const displayFood = translateMealNote(food, t);
                return (
                  <mdui-chip
                    key={food}
                    variant="assist"
                    onClick={() => applySafeFood(displayFood)}
                  >
                    <mdui-icon-add slot="icon"></mdui-icon-add>
                    {displayFood}
                  </mdui-chip>
                );
              })}
            </div>
          </div>
        </div>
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
          {t.log.saveMealBtn}
        </mdui-button>
      </div>
    </div>
  );
}
