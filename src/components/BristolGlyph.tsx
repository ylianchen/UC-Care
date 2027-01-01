import type { BristolScale } from '../types/uc.ts';

interface BristolGlyphProps {
  type: BristolScale;
}

export function BristolGlyph({ type }: BristolGlyphProps) {
  return (
    <svg
      width="36"
      height="20"
      viewBox="0 0 36 20"
      fill="none"
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      {type === 1 && (
        <>
          <circle cx="8" cy="7" r="3.2" fill="currentColor" />
          <circle cx="17" cy="5.5" r="2.8" fill="currentColor" />
          <circle cx="26" cy="8" r="3.2" fill="currentColor" />
          <circle cx="13" cy="14" r="2.9" fill="currentColor" />
          <circle cx="22.5" cy="14.5" r="2.7" fill="currentColor" />
        </>
      )}
      {type === 2 && (
        <g fill="currentColor">
          <circle cx="9" cy="10" r="4.5" />
          <circle cx="14.5" cy="8.5" r="4.8" />
          <circle cx="20.5" cy="11" r="4.6" />
          <circle cx="26.5" cy="9.5" r="4.5" />
        </g>
      )}
      {type === 3 && (
        <g>
          <rect x="4" y="6" width="28" height="8" rx="4" fill="currentColor" />
          <path
            d="M11 6.5 L12.5 10.5 M18 6.5 L17 11 M25 6.5 L26 10.5"
            stroke="rgb(var(--mdui-color-surface))"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </g>
      )}
      {type === 4 && (
        <path
          d="M5 11.5 C10 6.5, 16 6.5, 18.5 10 C21 13.5, 26 13.5, 31 8.5"
          stroke="currentColor"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
      )}
      {type === 5 && (
        <g fill="currentColor">
          <ellipse cx="9" cy="10.5" rx="4.5" ry="3.5" />
          <ellipse cx="18.5" cy="8.5" rx="4.8" ry="3.5" />
          <ellipse cx="27" cy="11.5" rx="4.2" ry="3.2" />
        </g>
      )}
      {type === 6 && (
        <g fill="currentColor" opacity="0.88">
          <path d="M5 13 C6.5 7, 11 7, 13.5 12 C15.5 7.5, 20 8, 22 12.5 C24.5 8, 29 8, 31.5 13.5 Z" />
          <circle cx="10" cy="15" r="1.4" />
          <circle cx="20" cy="15.2" r="1.5" />
          <circle cx="28" cy="15" r="1.3" />
        </g>
      )}
      {type === 7 && (
        <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M5 8 Q10.5 5 16 8 T27 8 T32 8" />
          <path d="M7 14 Q12.5 11 18 14 T29 14" opacity="0.8" />
        </g>
      )}
    </svg>
  );
}
