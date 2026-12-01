import { Link } from 'react-router-dom';
import { kindText } from '../data';
import { useLang } from '../i18n';
import { Growth } from '../components/Growth';
import { LevelMark, levelName } from '../components/Level';
import { useStudent } from './session';

/**
 * One next step first, everything else quieter, then the student's own growth in words.
 * No averages or ranks: growth is shown as a path, not a grade.
 */
export function StudentHome() {
  const { portal } = useStudent();
  const { t, lang, guides, fmtDate } = useLang();
  if (!portal) return null;
  const { student, pieces } = portal;
  const todo = [
    ...pieces
      .filter((p) => !p.self && p.pages.length > 0)
      .map((p) => ({
        to: `/student/review/${p.id}`,
        label: `${t('sp.todoSelf')}: ${kindText(t, p.kind)}, ${fmtDate(p.createdAt)}`,
      })),
    ...(portal.peerAvailable > 0
      ? [{ to: '/student/peer', label: `${t('sp.todoPeer')} (${portal.peerAvailable})` }]
      : []),
  ];
  const [next, ...later] = todo;
  // The newest photographed work, with whatever the teacher said about it.
  const latest = pieces
    .filter((p) => p.pages.length > 0)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

  return (
    <>
      <div className="hero">
        <h1>{t('sp.hello', { name: student.name })}</h1>
        <p className="muted">
          {t('sp.classLine', { label: student.classLabel, roll: student.rollNo })}
        </p>
      </div>

      {latest && (
        <section className="latest" aria-labelledby="latest">
          <h2 id="latest">{t('w2.latestWork')}</h2>
          <Link to={`/student/work/${latest.id}`} className="latest-art">
            <img
              src={`/v1/media/page/${latest.pages[0]!.id}`}
              alt={`${kindText(t, latest.kind)}, ${fmtDate(latest.createdAt)}`}
            />
          </Link>
          <p className="muted support">
            {kindText(t, latest.kind)} · {fmtDate(latest.createdAt)}
          </p>
          {latest.note && (
            <>
              <p className="muted support said-label">{t('w2.teacherSaid')}</p>
              <p className="said note">{latest.note}</p>
            </>
          )}
          {latest.voice && (
            <audio controls preload="none" src={`/v1/media/voice/${latest.voice.mediaId}`} />
          )}
        </section>
      )}

      <section aria-labelledby="todo" className="panel">
        <h2 id="todo">{next ? t('ds.nextStep') : t('sp.todo')}</h2>
        {!next && <p>{t('sp.allDone')}</p>}
        {next && (
          <Link className="button primary block" to={next.to}>
            {next.label}
          </Link>
        )}
        {later.length > 0 && (
          <>
            <h3>{t('ds.moreToDo')}</h3>
            <ul className="rows">
              {later.map((x) => (
                <li key={x.to}>
                  <Link to={x.to}>{x.label}</Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <h2>{t('sp.myWork')}</h2>
      {pieces.length === 0 ? (
        <p className="muted">{t('sp.noWork')}</p>
      ) : (
        <section className="grid">
          {pieces.map((p) => (
            <Link key={p.id} to={`/student/work/${p.id}`} className="panel piece">
              <div className="thumb">
                {p.pages[0] ? (
                  <img src={`/v1/media/page/${p.pages[0].id}`} alt="" loading="lazy" />
                ) : (
                  <span className="muted support">{t('common.noPhoto')}</span>
                )}
              </div>
              <div className="piece-meta">
                <strong>{kindText(t, p.kind)}</strong>
                <span className="muted support">{fmtDate(p.createdAt)}</span>
                {p.average !== null ? (
                  <span className="level-line">
                    <LevelMark value={p.average} />
                    {levelName(lang, p.average)}
                  </span>
                ) : (
                  <span className="muted support">{t('common.notScored')}</span>
                )}
                {p.self && <span className="badge ok">✓ {t('rv.review')}</span>}
              </div>
            </Link>
          ))}
        </section>
      )}

      <section className="panel stacked" aria-labelledby="prog">
        <h2 id="prog">{t('sp.myProgress')}</h2>
        {portal.history.length > 0 ? (
          <Growth points={portal.history} guides={guides} />
        ) : (
          <p className="muted">{t('sp.progressNone')}</p>
        )}
      </section>
    </>
  );
}
