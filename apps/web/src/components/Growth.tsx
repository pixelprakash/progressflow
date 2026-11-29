import type { CriterionGuide, TimePoint } from '@progressflow/shared';
import { LANGUAGE_LOCALES } from '@progressflow/shared';
import { useLang } from '../i18n';
import { levelName } from './Level';

/** Most recent pieces shown per row; older ones are left off so the columns stay readable. */
const MAX_COLUMNS = 12;

/**
 * Growth as one small labelled row per criterion: a column for each piece, oldest first, filled
 * to its level. Rows never overlap and never rely on colour to be told apart. Students read the
 * change in words ("Developing → Proficient"); teachers also get the numbers.
 */
export function Growth({
  points,
  guides,
  numbers = false,
}: {
  points: TimePoint[];
  guides: CriterionGuide[];
  numbers?: boolean;
}) {
  const { t, lang, fmtDate } = useLang();
  if (points.length === 0) return null;
  const recent = points.slice(-MAX_COLUMNS);
  const short = (iso: string) =>
    new Date(iso).toLocaleDateString(LANGUAGE_LOCALES[lang], { day: 'numeric', month: 'short' });
  const text = (v: number) =>
    numbers ? `${v.toFixed(1)} ${levelName(lang, v)}` : levelName(lang, v);

  return (
    <div className="growth">
      <p className="muted support">
        {t('ds.growthHelp')} {short(recent[0]!.t)}
        {recent.length > 1 ? ` – ${short(recent[recent.length - 1]!.t)}` : ''}
      </p>
      <ul>
        {guides.map((g) => {
          const marked = recent.filter((p) => p.scores[g.key] !== undefined);
          if (!marked.length) return null;
          const first = marked[0]!.scores[g.key]!;
          const last = marked[marked.length - 1]!.scores[g.key]!;
          return (
            <li key={g.key}>
              <span className="growth-name">{g.name}</span>
              <span className="growth-cols" aria-hidden="true">
                {recent.map((p) => (
                  <span key={p.t} title={`${short(p.t)}`}>
                    <i style={{ height: `${((p.scores[g.key] ?? 0) / 4) * 100}%` }} />
                  </span>
                ))}
              </span>
              <span className="growth-change">
                {marked.length > 1 && text(first) !== text(last)
                  ? `${text(first)} → ${text(last)}`
                  : text(last)}
              </span>
              {/* The same data for screen readers, one entry per piece. */}
              <span className="sr-only">
                {marked.map((p) => `${fmtDate(p.t)}: ${text(p.scores[g.key]!)}`).join('; ')}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return <span className="muted">—</span>;
  const w = 80;
  const h = 24;
  const pts = values.map(
    (v, i) => `${(i / (values.length - 1)) * w},${h - 2 - ((v - 1) / 3) * (h - 4)}`,
  );
  return (
    <svg width={w} height={h} className="spark" aria-hidden="true">
      <polyline
        points={pts.join(' ')}
        fill="none"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
