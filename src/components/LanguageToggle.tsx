import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n/useI18n.ts';
import { LANGUAGE_OPTIONS, type AppLocale } from '../i18n/types.ts';
import { triggerHaptic } from '../utils/haptics.ts';

export function LanguageToggle() {
  const { locale, setLocale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const current = LANGUAGE_OPTIONS.find((opt) => opt.code === locale) ?? LANGUAGE_OPTIONS[0];

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleSelect = (code: AppLocale) => {
    triggerHaptic(10);
    setLocale(code);
    setOpen(false);
  };

  return (
    <div ref={wrapRef} className="uc-lang-toggle-wrap">
      <button
        type="button"
        className={`uc-lang-toggle-btn ${open ? 'is-open' : ''}`}
        aria-label={t.langMenuAria}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          triggerHaptic(8);
          setOpen((prev) => !prev);
        }}
      >
        <mdui-icon-language className="uc-lang-globe-icon"></mdui-icon-language>
        <span className="uc-lang-code">{current.shortLabel}</span>
        <mdui-icon-keyboard-arrow-down
          className={`uc-lang-chevron ${open ? 'is-open' : ''}`}
        ></mdui-icon-keyboard-arrow-down>
      </button>

      {open && (
        <div className="uc-lang-popover" role="listbox" aria-label={t.langMenuAria}>
          {LANGUAGE_OPTIONS.map((opt) => {
            const active = opt.code === locale;
            return (
              <button
                key={opt.code}
                type="button"
                role="option"
                aria-selected={active}
                className={`uc-lang-option ${active ? 'is-active' : ''}`}
                onClick={() => handleSelect(opt.code)}
              >
                <span className="uc-lang-option-badge">{opt.shortLabel}</span>
                <span className="uc-lang-option-name">{opt.nativeName}</span>
                {active && <mdui-icon-check className="uc-lang-option-check"></mdui-icon-check>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
