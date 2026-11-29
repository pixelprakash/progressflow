import { Link } from 'react-router-dom';
import type { Scores, SubmissionSummary } from '@progressflow/shared';
import { fmt } from '../data';
import { useTeacher } from '../teacher';
import { useLang } from '../i18n';
import { LevelMark, levelName } from './Level';

/** The few numbers that describe a page, as a quiet labelled row. */
export function Facts({ items }: { items: { label: string; value: string | number }[] }) {
  return (
    <dl className="facts">
      {items.map((f) => (
        <div key={f.label}>
          <dt>{f.label}</dt>
          <dd>{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** One row per rubric criterion: name, level mark, average and level name. */
export function CriterionLevels({ scores }: { scores: Scores }) {
  const { lang, t } = useLang();
  const { guides } = useTeacher();
  return (
    <ul className="criteria">
      {guides.map((g) => {
        const v = scores[g.key];
        return (
          <li key={g.key}>
            <span className="criteria-name">{g.name}</span>
            <LevelMark value={v} />
            <span className="criteria-value">
              {v === undefined ? t('ds.noMarks') : `${fmt(v)} ${levelName(lang, v)}`}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function SubmissionCard({
  s,
  showStudent = true,
}: {
  s: SubmissionSummary;
  showStudent?: boolean;
}) {
  const { t, lang, fmtDate } = useLang();
  const { kindLabel } = useTeacher();
  const waiting = s.pageCount > 0 && !s.saved;
  return (
    <Link to={`/submissions/${s.id}`} className="panel piece">
      <div className="thumb">
        {s.coverPageId ? (
          <img src={`/v1/media/page/${s.coverPageId}`} alt="" loading="lazy" />
        ) : (
          <span className="muted support">{t('common.noPhoto')}</span>
        )}
      </div>
      <div className="piece-meta">
        <strong>{showStudent ? s.studentName : kindLabel(s.kind)}</strong>
        <span className="muted support">
          {showStudent ? `${kindLabel(s.kind)} · ` : ''}
          {s.classLabel} · {fmtDate(s.createdAt)}
        </span>
        {s.average !== null ? (
          <span className="level-line">
            <LevelMark value={s.average} />
            {fmt(s.average)} {levelName(lang, s.average)}
          </span>
        ) : (
          <span className="muted support">{t('common.notScored')}</span>
        )}
        <span className="row gap">
          {waiting && <span className="badge warn">{t('sub.toEvaluate')}</span>}
          {s.pageCount > 1 && <span className="badge">{t('sub.images', { n: s.pageCount })}</span>}
        </span>
      </div>
    </Link>
  );
}

export function Loading({ error, loading }: { error: string; loading: boolean }) {
  const { t } = useLang();
  if (error)
    return (
      <p className="error" role="alert">
        {error}
      </p>
    );
  return loading ? (
    <div role="status">
      <span className="sr-only">{t('common.loading')}</span>
      <div className="skeleton" />
      <div className="skeleton" />
    </div>
  ) : null;
}
