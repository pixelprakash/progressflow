import { levelLabel } from '@progressflow/shared';
import type { Language } from '@progressflow/shared';

/** The nearest of the four levels for an average. */
export const nearestLevel = (v: number) => Math.min(4, Math.max(1, Math.round(v)));

export const levelName = (lang: Language, v: number) => levelLabel(lang, nearestLevel(v));

/**
 * The one brand shape: four segments, one per level. Decorative on its own, so it is always
 * written out beside it (a number, a level name or both).
 */
export function LevelMark({ value }: { value: number | null | undefined }) {
  const filled = value === null || value === undefined ? 0 : nearestLevel(value);
  return (
    <span className="lm" aria-hidden="true">
      {[1, 2, 3, 4].map((n) => (
        <i key={n} className={n <= filled ? 'on' : undefined} />
      ))}
    </span>
  );
}

/** The ProgressFlow mark: four steps, the last still open. */
export function BrandMark({ size = 26 }: { size?: number }) {
  return (
    <svg width={(size * 44) / 26} height={size} viewBox="0 0 44 26" aria-hidden="true">
      <g className="mark-fill">
        <rect y="18" width="9" height="8" rx="1.5" />
        <rect x="11.5" y="12" width="9" height="14" rx="1.5" />
        <rect x="23" y="6" width="9" height="20" rx="1.5" />
      </g>
      <rect className="mark-open" x="35.25" y=".75" width="7.5" height="24.5" rx="1.5" />
    </svg>
  );
}
