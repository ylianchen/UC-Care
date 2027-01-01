import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { Chip } from 'mdui/components/chip.js';
import type { Dialog } from 'mdui/components/dialog.js';
import type { SegmentedButtonGroup } from 'mdui/components/segmented-button-group.js';
import type { Switch } from 'mdui/components/switch.js';
import type { TextField } from 'mdui/components/text-field.js';
import { useMduiEvent } from '../hooks/useMduiEvent.ts';
import { triggerHaptic } from '../utils/haptics.ts';

interface SegmentedGroupProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  fullWidth?: boolean;
  sliding?: boolean;
  tone?: 'primary' | 'secondary';
  children: ReactNode;
  ariaLabel?: string;
}

export function SegmentedGroup<T extends string>({
  value,
  onChange,
  fullWidth = true,
  sliding = false,
  tone = 'primary',
  children,
  ariaLabel,
}: SegmentedGroupProps<T>) {
  const ref = useRef<SegmentedButtonGroup | null>(null);
  const [thumb, setThumb] = useState<{
    left: number;
    width: number;
    ready: boolean;
    animated: boolean;
  }>({
    left: 0,
    width: 0,
    ready: false,
    animated: false,
  });

  useEffect(() => {
    if (ref.current && ref.current.value !== value) {
      ref.current.value = value;
    }
  }, [value]);

  useLayoutEffect(() => {
    if (!sliding) return;
    const group = ref.current;
    if (!group) return;

    let cancelled = false;

    const measure = () => {
      if (cancelled) return;
      const buttons = Array.from(
        group.querySelectorAll<HTMLElement>('mdui-segmented-button'),
      );
      const activeBtn =
        buttons.find((btn) => btn.getAttribute('value') === value) ?? buttons[0];
      if (!activeBtn) return;

      const groupRect = group.getBoundingClientRect();
      const btnRect = activeBtn.getBoundingClientRect();
      if (groupRect.width <= 0 || btnRect.width <= 0) return;

      const rawLeft = Math.max(0, btnRect.left - groupRect.left);
      const maxWidth = Math.max(0, groupRect.width - rawLeft);
      const width = Math.min(btnRect.width, maxWidth);
      if (width > 0) {
        setThumb((prev) => {
          const nextAnimated = prev.ready ? true : prev.animated;
          if (
            prev.ready &&
            prev.left === rawLeft &&
            prev.width === width &&
            prev.animated === nextAnimated
          ) {
            return prev;
          }
          return {
            left: rawLeft,
            width,
            ready: true,
            animated: nextAnimated,
          };
        });
      }
    };

    measure();
    const rafId = requestAnimationFrame(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(group);

    const buttons = Array.from(
      group.querySelectorAll<HTMLElement>('mdui-segmented-button'),
    );
    for (const btn of buttons) {
      observer.observe(btn);
    }

    // Re-measure after MDUI Lit elements complete their async render cycle
    const litUpdates = [group, ...buttons]
      .map((el) => (el as unknown as { updateComplete?: Promise<unknown> }).updateComplete)
      .filter((p): p is Promise<unknown> => Boolean(p));
    if (litUpdates.length > 0) {
      void Promise.all(litUpdates).then(() => {
        if (!cancelled) {
          requestAnimationFrame(measure);
        }
      });
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [sliding, value, children]);

  useEffect(() => {
    const group = ref.current;
    if (!group) return;

    const onClickCapture = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const btn = target?.closest('mdui-segmented-button');
      if (btn && btn.getAttribute('value') === value) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };

    group.addEventListener('click', onClickCapture, true);
    return () => {
      group.removeEventListener('click', onClickCapture, true);
    };
  }, [value]);

  useMduiEvent(ref, 'change', () => {
    const next = ref.current?.value as T | undefined;
    if (!next) {
      if (ref.current) {
        ref.current.value = value;
      }
      return;
    }
    if (next !== value) {
      triggerHaptic(8);
      onChange(next);
    }
  });

  const groupClasses = [
    sliding ? 'uc-sliding-seg-group' : '',
    tone === 'secondary' ? 'uc-seg-secondary' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const groupEl = (
    <mdui-segmented-button-group
      ref={ref}
      className={groupClasses || undefined}
      selects="single"
      full-width={fullWidth || undefined}
      value={value}
      aria-label={ariaLabel}
    >
      {children}
    </mdui-segmented-button-group>
  );

  if (!sliding) {
    return groupEl;
  }

  return (
    <div className="uc-sliding-seg-wrap">
      {thumb.ready && (
        <span
          aria-hidden="true"
          className={`uc-sliding-seg-thumb ${thumb.animated ? 'is-animated' : ''}`}
          style={{
            width: `${thumb.width}px`,
            transform: `translateX(${thumb.left}px)`,
          }}
        />
      )}
      {groupEl}
    </div>
  );
}

interface SelectableChipProps {
  selected: boolean;
  onToggle: (selected: boolean) => void;
  children: ReactNode;
  variant?: 'filter' | 'assist' | 'input' | 'suggestion';
  className?: string;
}

export function MduiSelectableChip({
  selected,
  onToggle,
  children,
  variant = 'filter',
  className,
}: SelectableChipProps) {
  const ref = useRef<Chip | null>(null);

  useEffect(() => {
    if (ref.current && ref.current.selected !== selected) {
      ref.current.selected = selected;
    }
  }, [selected]);

  useMduiEvent(ref, 'change', () => {
    const next = Boolean(ref.current?.selected);
    if (next !== selected) {
      triggerHaptic(8);
      onToggle(next);
    }
  });

  return (
    <mdui-chip
      ref={ref}
      variant={variant}
      selectable
      selected={selected || undefined}
      className={className}
    >
      {children}
    </mdui-chip>
  );
}

interface DeletableChipProps {
  onDelete: () => void;
  children: ReactNode;
}

export function MduiDeletableChip({ onDelete, children }: DeletableChipProps) {
  const ref = useRef<Chip | null>(null);

  useMduiEvent(ref, 'delete', () => {
    triggerHaptic(8);
    onDelete();
  });

  return (
    <mdui-chip ref={ref} deletable>
      {children}
    </mdui-chip>
  );
}

interface SwitchControlProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  ariaLabel?: string;
}

export function MduiSwitchControl({ checked, onChange, ariaLabel }: SwitchControlProps) {
  const ref = useRef<Switch | null>(null);

  useEffect(() => {
    if (ref.current && ref.current.checked !== checked) {
      ref.current.checked = checked;
    }
  }, [checked]);

  useMduiEvent(ref, 'change', () => {
    const next = Boolean(ref.current?.checked);
    if (next !== checked) {
      triggerHaptic(8);
      onChange(next);
    }
  });

  return <mdui-switch ref={ref} checked={checked || undefined} aria-label={ariaLabel}></mdui-switch>;
}

interface TextFieldControlProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
  helper?: string;
  rows?: number;
  type?: 'text' | 'number';
  clearable?: boolean;
  suffix?: string;
}

export function MduiTextFieldControl({
  value,
  onChange,
  label,
  placeholder,
  helper,
  rows,
  type = 'text',
  clearable = true,
  suffix,
}: TextFieldControlProps) {
  const ref = useRef<HTMLElement | null>(null);

  const getField = () => ref.current as unknown as TextField | null;

  useEffect(() => {
    const field = getField();
    if (field && field.value !== value) {
      field.value = value;
    }
  }, [value]);

  useMduiEvent(ref, 'input', () => {
    const next = getField()?.value ?? '';
    if (next !== value) {
      onChange(next);
    }
  });

  useMduiEvent(ref, 'change', () => {
    const next = getField()?.value ?? '';
    if (next !== value) {
      onChange(next);
    }
  });

  return (
    <mdui-text-field
      ref={ref}
      variant="outlined"
      label={label}
      placeholder={placeholder}
      helper={helper}
      rows={rows}
      type={type}
      clearable={clearable || undefined}
      suffix={suffix}
      value={value}
    ></mdui-text-field>
  );
}

interface DialogControlProps {
  open: boolean;
  onClose: () => void;
  headline: string;
  description?: string;
  children?: ReactNode;
  actions?: ReactNode;
}

export function MduiDialogControl({
  open,
  onClose,
  headline,
  description,
  children,
  actions,
}: DialogControlProps) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = ref.current as unknown as Dialog | null;
    if (dialog && dialog.open !== open) {
      dialog.open = open;
    }
  }, [open]);

  useMduiEvent(ref, 'closed', () => {
    if (open) {
      onClose();
    }
  });

  return (
    <mdui-dialog
      ref={ref}
      headline={headline}
      description={description}
      close-on-esc
      close-on-overlay-click
    >
      {children}
      {actions}
    </mdui-dialog>
  );
}
