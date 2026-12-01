import { Link } from 'react-router-dom';
import type { ClassSummary, SubmissionSummary } from '@progressflow/shared';
import { fmt } from '../data';
import { useLang } from '../i18n';
import { LevelMark, levelName } from './Level';
import type { View } from './ViewToggle';

/**
 * The teacher's classes. Each is known by its newest recent artwork; a class with none among the
 * recent pieces shows its label on a paper mount instead.
 */
export function ClassList({
  classes,
  recent,
  view,
}: {
  classes: ClassSummary[];
  /** Newest first, as the overview sends them. */
  recent: SubmissionSummary[];
  view: View;
}) {
  const { t, lang } = useLang();
  const cover = (classId: string) =>
    recent.find((s) => s.classId === classId && s.coverPageId)?.coverPageId;
  const art = (c: ClassSummary) => {
    const id = cover(c.id);
    return (
      <span className="class-art">
        {id ? (
          <img src={`/v1/media/page/${id}`} alt="" loading="lazy" />
        ) : (
          <span aria-hidden="true">{c.label}</span>
        )}
      </span>
    );
  };
  const status = (c: ClassSummary) =>
    c.waiting > 0 ? (
      <span className="status waiting">{t('m.ui.toMarkN', { n: c.waiting })}</span>
    ) : c.submissionCount > 0 ? (
      <span className="status done">✓ {t('m.v2.marked')}</span>
    ) : (
      <span className="muted">{t('m.class.noWork')}</span>
    );

  if (view === 'grid') {
    return (
      <ul className="class-grid">
        {classes.map((c) => (
          <li key={c.id}>
            <Link to={`/classes/${c.id}`}>
              {art(c)}
              <strong>{t('common.class', { label: c.label })}</strong>
              <span className="muted support">{c.assignment}</span>
              {status(c)}
            </Link>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="table-wrap" tabIndex={0} role="region" aria-label={t('m.home.classes')}>
      <table className="class-table">
        <thead>
          <tr>
            <th scope="col">
              <span className="sr-only">{t('w2.colLatest')}</span>
            </th>
            <th scope="col">{t('ds.colClass')}</th>
            <th scope="col" className="num">
              {t('ds.colStudents')}
            </th>
            <th scope="col" className="num">
              {t('ds.colPieces')}
            </th>
            <th scope="col">{t('ds.colLevel')}</th>
            <th scope="col">{t('ds.colToMark')}</th>
          </tr>
        </thead>
        <tbody>
          {classes.map((c) => (
            <tr key={c.id}>
              <td className="art-cell">{art(c)}</td>
              <th scope="row" className="wrap">
                <Link to={`/classes/${c.id}`} className="rowlink">
                  {t('common.class', { label: c.label })}
                </Link>
                <span className="muted support block-line">{c.assignment}</span>
              </th>
              <td className="num">{c.studentCount}</td>
              <td className="num">{c.submissionCount}</td>
              <td>
                {c.average === null ? (
                  <span className="muted">{t('ds.noMarks')}</span>
                ) : (
                  <span className="level-line">
                    <LevelMark value={c.average} />
                    {fmt(c.average)} {levelName(lang, c.average)}
                  </span>
                )}
              </td>
              <td>{status(c)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
