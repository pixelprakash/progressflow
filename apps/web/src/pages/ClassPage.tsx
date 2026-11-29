import { Link, useParams } from 'react-router-dom';
import type { ClassDetail } from '@progressflow/shared';
import { api } from '../api';
import { fmt, useApi } from '../data';
import { useLang } from '../i18n';
import { CriterionLevels, Facts, Loading, SubmissionCard } from '../components/bits';
import { Growth, Sparkline } from '../components/Growth';
import { useTeacher } from '../teacher';

export function ClassPage() {
  const { id } = useParams();
  const { t } = useLang();
  const { guides } = useTeacher();
  const { data, error, loading, reload } = useApi<ClassDetail>(`/v1/classes/${id}`);
  if (!data) return <Loading error={error} loading={loading} />;
  const { summary: c } = data;
  const portalUrl = `${location.origin}/student`;

  async function newCode(studentId: string, name: string) {
    if (!window.confirm(t('cls.newCodeConfirm', { name }))) return;
    await api.post(`/v1/students/${studentId}/join-code`, {});
    reload();
  }

  return (
    <>
      <p className="crumbs">
        <Link to="/">{t('cls.crumb')}</Link> / {t('common.class', { label: c.label })}
      </p>
      <h1>{t('common.class', { label: c.label })}</h1>
      <p className="muted">{c.assignment}</p>

      <Facts
        items={[
          { label: t('ov.students'), value: c.studentCount },
          { label: t('ov.submissions'), value: c.submissionCount },
          { label: t('ov.toEvaluate'), value: c.waiting },
          { label: `${t('ov.avgLevel')} (${t('common.of4')})`, value: fmt(c.average) },
        ]}
      />

      <div className="two">
        <section className="panel">
          <h2>{t('cls.avgByCriterion')}</h2>
          <CriterionLevels scores={c.criterionAverages} />
        </section>
        <section className="panel">
          <h2>{t('cls.trend')}</h2>
          {data.trend.length ? (
            <Growth points={data.trend} guides={guides} numbers />
          ) : (
            <p className="muted">{t('ds.noMarks')}</p>
          )}
        </section>
      </div>

      <h2>{t('cls.students')}</h2>
      <div className="panel table-wrap" tabIndex={0} role="region" aria-label={t('cls.students')}>
        <table>
          <thead>
            <tr>
              <th>{t('cls.colRoll')}</th>
              <th>{t('cls.colName')}</th>
              <th>{t('cls.colSubs')}</th>
              <th>{t('cls.colRange')}</th>
              <th>{t('cls.colTrend')}</th>
            </tr>
          </thead>
          <tbody>
            {data.students.map((s) => {
              const delta =
                s.firstAverage !== null && s.latestAverage !== null
                  ? s.latestAverage - s.firstAverage
                  : null;
              return (
                <tr key={s.id}>
                  <td>{s.rollNo}</td>
                  <td>
                    <Link to={`/students/${s.id}`}>{s.name}</Link>
                  </td>
                  <td>{s.submissionCount}</td>
                  <td>
                    {fmt(s.firstAverage)} → {fmt(s.latestAverage)}{' '}
                    {delta !== null && s.submissionCount > 1 && (
                      <span className={delta > 0 ? 'up' : delta < 0 ? 'down' : 'muted'}>
                        {delta > 0 ? '▲' : delta < 0 ? '▼' : '●'} {Math.abs(delta).toFixed(1)}
                      </span>
                    )}
                  </td>
                  <td>
                    <Sparkline values={s.history.map((h) => h.average)} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <section className="panel printable table-wrap">
        <div className="row between">
          <h2>{t('cls.codesTitle')}</h2>
          <button className="secondary noprint" onClick={() => window.print()}>
            {t('cls.print')}
          </button>
        </div>
        <p className="muted small">{t('cls.codesHelp', { url: portalUrl })}</p>
        <table className="codes">
          <thead>
            <tr>
              <th>{t('cls.colRoll')}</th>
              <th>{t('cls.colName')}</th>
              <th>{t('cls.colCode')}</th>
              <th className="noprint" />
            </tr>
          </thead>
          <tbody>
            {data.students.map((s) => (
              <tr key={s.id}>
                <td>{s.rollNo}</td>
                <td>{s.name}</td>
                <td>
                  <code className="joincode">{s.joinCode}</code>
                </td>
                <td className="noprint">
                  <button className="secondary" onClick={() => void newCode(s.id, s.name)}>
                    {t('cls.newCode')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {data.submissions.length > 0 && (
        <>
          <h2>{t('cls.submissions')}</h2>
          <section className="grid">
            {data.submissions.map((s) => (
              <SubmissionCard key={s.id} s={s} />
            ))}
          </section>
        </>
      )}
    </>
  );
}
