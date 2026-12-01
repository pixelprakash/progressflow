import { Link, useOutletContext } from 'react-router-dom';
import type { Overview as OverviewData } from '@progressflow/shared';
import { fmt } from '../data';
import { useAuth } from '../auth';
import { useLang } from '../i18n';
import { SubmissionCard } from '../components/bits';
import { ClassList } from '../components/ClassList';
import { ViewToggle, useView } from '../components/ViewToggle';

export function Overview() {
  const o = useOutletContext<OverviewData | null>();
  const { user } = useAuth();
  const { t } = useLang();
  const [view, setView] = useView('classes');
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
      <h1>{user?.name ? t('m.v2.hello', { name: user.name }) : t('ov.title')}</h1>
      <p className="muted">
        {user?.school ? `${user.school} · ` : ''}
        {t('ds.summary', {
          classes: o.counts.classes,
          students: o.counts.students,
          pieces: o.counts.submissions,
        })}
        {o.average !== null && ` · ${t('ov.avgLevel')}: ${fmt(o.average)} ${t('common.of4')}`}
      </p>

      <section aria-labelledby="needs">
        <h2 id="needs">{t('ds.needsYou')}</h2>
        {toMark.length === 0 && reviews.length === 0 ? (
          <p className="panel">{t('ds.nothingWaiting')}</p>
        ) : (
          <ul className="queue">
            {reviews.map((r, i) => (
              <li key={r.submissionId}>
                <span className="dot" aria-hidden="true" />
                <div>
                  <strong>
                    {t('ds.reviewItem', { name: r.studentName, label: r.classLabel })}
                  </strong>
                  <span className="muted support">{t('ds.reviewHint')}</span>
                </div>
                {/* One filled button on the page: the first thing only the website can do. */}
                <Link
                  className={`button ${i === 0 ? 'primary' : 'secondary'}`}
                  to={`/submissions/${r.submissionId}`}
                >
                  {t('ds.review')}
                </Link>
              </li>
            ))}
            {toMark.map((c) => (
              <li key={c.id}>
                <span className="dot quiet" aria-hidden="true" />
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

      <div className="section-head">
        <h2>{t('m.home.classes')}</h2>
        <ViewToggle value={view} onChange={setView} />
      </div>
      <ClassList classes={o.classes} recent={o.recent} view={view} />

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
