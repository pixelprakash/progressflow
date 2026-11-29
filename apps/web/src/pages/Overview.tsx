import { Link, useOutletContext } from 'react-router-dom';
import type { Overview as OverviewData } from '@progressflow/shared';
import { fmt } from '../data';
import { useLang } from '../i18n';
import { SubmissionCard } from '../components/bits';
import { LevelMark, levelName } from '../components/Level';

export function Overview() {
  const o = useOutletContext<OverviewData | null>();
  const { t, lang } = useLang();
  if (!o) return null;

  if (o.counts.classes === 0) {
    return (
      <>
        <h1>{t('ov.welcome')}</h1>
        <div className="panel narrow">
          <h2>{t('ov.noClasses')}</h2>
          <p>{t('ov.noClassesBody')}</p>
          <ol>
            <li>{t('ov.step1')}</li>
            <li>{t('ov.step2')}</li>
            <li>{t('ov.step3')}</li>
          </ol>
        </div>
      </>
    );
  }

  const toMark = o.classes.filter((c) => c.waiting > 0);
  const reviews = o.reviewQueue ?? [];

  return (
    <>
      <section className="hero">
        <h1>{t('ov.title')}</h1>
        <p className="muted">
          {t('ds.summary', {
            classes: o.counts.classes,
            students: o.counts.students,
            pieces: o.counts.submissions,
          })}
          {o.average !== null && ` · ${t('ov.avgLevel')}: ${fmt(o.average)} ${t('common.of4')}`}
        </p>

        <h2>{t('ds.needsYou')}</h2>
        {toMark.length === 0 && reviews.length === 0 ? (
          <p className="panel">{t('ds.nothingWaiting')}</p>
        ) : (
          <ul className="panel queue">
            {reviews.map((r) => (
              <li key={r.submissionId}>
                <div>
                  <strong>
                    {t('ds.reviewItem', { name: r.studentName, label: r.classLabel })}
                  </strong>
                  <span className="muted support">{t('ds.reviewHint')}</span>
                </div>
                <Link className="button primary" to={`/submissions/${r.submissionId}`}>
                  {t('ds.review')}
                </Link>
              </li>
            ))}
            {toMark.map((c) => (
              <li key={c.id}>
                <div>
                  <strong>{t('ds.toMark', { label: c.label, n: c.waiting })}</strong>
                  <span className="muted support">{t('ds.toMarkHint')}</span>
                </div>
                <Link className="button secondary" to={`/classes/${c.id}`}>
                  {t('ds.viewWork')}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <h2>{t('ov.classes')}</h2>
      <div className="panel table-wrap" tabIndex={0} role="region" aria-label={t('ov.classes')}>
        <table>
          <thead>
            <tr>
              <th scope="col">{t('ds.colClass')}</th>
              <th scope="col">{t('ds.colWork')}</th>
              <th scope="col" className="num">
                {t('ds.colStudents')}
              </th>
              <th scope="col" className="num">
                {t('ds.colPieces')}
              </th>
              <th scope="col" className="num">
                {t('ds.colToMark')}
              </th>
              <th scope="col">{t('ds.colLevel')}</th>
            </tr>
          </thead>
          <tbody>
            {o.classes.map((c) => (
              <tr key={c.id}>
                <th scope="row">
                  <Link to={`/classes/${c.id}`}>{c.label}</Link>
                </th>
                <td className="wrap">{c.assignment}</td>
                <td className="num">{c.studentCount}</td>
                <td className="num">{c.submissionCount}</td>
                <td className="num">
                  {c.waiting > 0 ? <span className="badge warn">{c.waiting}</span> : 0}
                </td>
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
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {o.recent.length > 0 && (
        <>
          <h2>{t('ov.recent')}</h2>
          <section className="grid">
            {o.recent.map((s) => (
              <SubmissionCard key={s.id} s={s} />
            ))}
          </section>
        </>
      )}
    </>
  );
}
