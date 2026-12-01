import { Link, useParams } from 'react-router-dom';
import type { ClassDetail } from '@progressflow/shared';
import { api } from '../api';
import { fmt, useApi } from '../data';
import { useLang } from '../i18n';
import { CriterionLevels, Facts, Loading, SubmissionCard } from '../components/bits';
import { levelName, nearestLevel } from '../components/Level';
import { Growth, Sparkline } from '../components/Growth';
import { useTeacher } from '../teacher';

export function ClassPage() {
  const { id } = useParams();
  const { t, lang } = useLang();
  const { guides } = useTeacher();
  const { data, error, loading, reload } = useApi<ClassDetail>(`/v1/classes/${id}`);
  if (!data) return <Loading error={error} loading={loading} />;
  const { summary: c } = data;
  const portalUrl = `${location.origin}/student`;

  /** A student's most recent level for one criterion. */
  const latestOf = (history: ClassDetail['trend'], key: string) =>
    [...history].reverse().find((h) => h.scores[key] !== undefined)?.scores[key];
  /** The newest photograph of each student's work; the server sends newest first. */
  const coverOf = (studentId: string) =>
    data.submissions.find((x) => x.studentId === studentId && x.coverPageId)?.coverPageId;

  async function newCode(studentId: string, name: string) {
    if (!window.confirm(t('cls.newCodeConfirm', { name }))) return;
    await api.post(`/v1/students/${studentId}/join-code`, {});
    reload();
  }

  return (
    <>
      <p className="crumbs">
        <Link to="/classes">← {t('nav.classes')}</Link>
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
      <p className="support key">
        <span className="weak">● {t('w2.practiceKey')}</span>
      </p>
      <div className="table-wrap" tabIndex={0} role="region" aria-label={t('cls.students')}>
        <table className="roster">
          <thead>
            <tr>
              <th scope="col">{t('cls.colRoll')}</th>
              <th scope="col">{t('cls.colName')}</th>
              {guides.map((g) => (
                <th scope="col" key={g.key}>
                  {g.name}
                </th>
              ))}
              <th scope="col" className="num">
                {t('cls.colSubs')}
              </th>
              <th scope="col">{t('cls.colRange')}</th>
            </tr>
          </thead>
          <tbody>
            {data.students.map((s) => {
              const delta =
                s.firstAverage !== null && s.latestAverage !== null
                  ? s.latestAverage - s.firstAverage
                  : null;
              const cover = coverOf(s.id);
              return (
                <tr key={s.id}>
                  <td>{s.rollNo}</td>
                  <th scope="row">
                    {/* Their newest painting, whole, beside the name. */}
                    <Link to={`/students/${s.id}`} className="rowlink with-art">
                      {cover ? (
                        <img
                          className="mini-art"
                          src={`/v1/media/page/${cover}`}
                          alt=""
                          loading="lazy"
                        />
                      ) : (
                        <span className="mini-art" aria-hidden="true" />
                      )}
                      {s.name}
                    </Link>
                  </th>
                  {guides.map((g) => {
                    const v = latestOf(s.history, g.key);
                    if (v === undefined)
                      return (
                        <td key={g.key} className="muted">
                          —
                        </td>
                      );
                    const weak = nearestLevel(v) <= 2;
                    return (
                      <td key={g.key} className={weak ? 'weak' : undefined}>
                        {weak && <span aria-hidden="true">● </span>}
                        {levelName(lang, v)}
                      </td>
                    );
                  })}
                  <td className="num">{s.submissionCount}</td>
                  <td>
                    <span className="range">
                      <span>
                        {fmt(s.firstAverage)} → {fmt(s.latestAverage)}{' '}
                        {delta !== null && s.submissionCount > 1 && (
                          <span className={delta > 0 ? 'up' : delta < 0 ? 'down' : 'muted'}>
                            {delta > 0 ? '▲' : delta < 0 ? '▼' : '●'} {Math.abs(delta).toFixed(1)}
                          </span>
                        )}
                      </span>
                      <Sparkline values={s.history.map((h) => h.average)} />
                    </span>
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
