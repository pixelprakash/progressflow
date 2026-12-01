import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LANGUAGE_NAMES, levelLabel } from '@progressflow/shared';
import type { PerformanceLevel, ReviewView, SubmissionDetail } from '@progressflow/shared';
import { api } from '../api';
import { fmt, useApi } from '../data';
import { useTeacher } from '../teacher';
import { useLang } from '../i18n';
import { Loading } from '../components/bits';
import { LevelMark } from '../components/Level';
import { Answers } from '../components/Answers';
import { AnnotatedImage } from '../components/AnnotatedImage';

export function SubmissionPage() {
  const { id } = useParams();
  const { t, lang, fmtDate } = useLang();
  const { guides, kindLabel } = useTeacher();
  const { data, error, loading, reload } = useApi<SubmissionDetail>(`/v1/submissions/${id}`);
  const [idx, setIdx] = useState(0);
  if (!data) return <Loading error={error} loading={loading} />;
  const { summary: s } = data;
  const page = data.pages[Math.min(idx, data.pages.length - 1)];

  const act = async (path: string, body: unknown) => {
    await api.post(path, body);
    reload();
  };

  return (
    <>
      <p className="crumbs">
        <Link to={`/classes/${s.classId}`}>← {t('common.class', { label: s.classLabel })}</Link>
      </p>
      <h1>
        <Link to={`/students/${s.studentId}`} className="titlelink">
          {s.studentName}
        </Link>
      </h1>
      <p className="muted">
        {kindLabel(s.kind)} · {fmtDate(s.createdAt)} · {t('common.average')} {fmt(s.average)}
      </p>

      <div className="sub-layout">
        <section className="art-column">
          {page ? (
            <>
              <AnnotatedImage
                key={page.id}
                src={`/v1/media/page/${page.id}`}
                width={page.width}
                height={page.height}
                strokes={page.strokes}
                alt={s.studentName}
              />
              {data.pages.length > 1 && (
                <div className="thumbs">
                  {data.pages.map((p, i) => (
                    <button
                      key={p.id}
                      className={i === idx ? 'on' : ''}
                      onClick={() => setIdx(i)}
                      aria-label={`${i + 1}`}
                    >
                      <img src={`/v1/media/page/${p.id}`} alt="" />
                    </button>
                  ))}
                </div>
              )}
              {page.quality && (
                <p className="muted support">
                  {t('sub.capture', {
                    w: page.width,
                    h: page.height,
                    sharp: page.quality.sharpness,
                    light: page.quality.brightness,
                  })}
                </p>
              )}
            </>
          ) : (
            <p className="no-photo">{t('sub.noPhoto')}</p>
          )}
        </section>

        <section>
          <h2>{t('sub.rubric')}</h2>
          <div className="rubric">
            {guides.map((g) => {
              const level = s.scores[g.key] as PerformanceLevel | undefined;
              const mine = data.reviews.self?.scores[g.key];
              return (
                <div key={g.key} className="crit">
                  <div className="row between">
                    <h3>{g.name}</h3>
                    <span className="level-line">
                      <LevelMark value={level} />
                      {level ? `${level} ${levelLabel(lang, level)}` : t('common.notScored')}
                    </span>
                  </div>
                  <p>{level ? g.levels[level] : g.tagline}</p>
                  {mine !== undefined && (
                    <p className="support muted">
                      {t('sub.theyScored')}: {mine}
                      {level !== undefined && mine !== level
                        ? ` (${mine > level ? '▲' : '▼'} ${Math.abs(mine - level)})`
                        : ''}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {data.voice && (
            <div className="panel">
              <h2>{t('sub.voice')}</h2>
              <audio controls preload="none" src={`/v1/media/voice/${data.voice.mediaId}`} />
              <p className="muted support">
                {t('sub.voiceMeta', {
                  lang: LANGUAGE_NAMES[data.voice.language] ?? data.voice.language,
                  s: Math.round(data.voice.durationMs / 1000),
                })}
              </p>
            </div>
          )}

          {(data.attachments.length > 0 || data.note) && (
            <div className="panel">
              <h2>{t('sub.forStudent')}</h2>
              {data.note && <p className="note">{data.note}</p>}
              <ul className="atts">
                {data.attachments.map((a) => (
                  <li key={a.id}>
                    {a.kind === 'image' && (
                      <a href={`/v1/media/attachment/${a.id}`} target="_blank" rel="noreferrer">
                        <img src={`/v1/media/attachment/${a.id}`} alt={a.title} />
                      </a>
                    )}
                    {a.kind === 'file' && (
                      <a href={`/v1/media/attachment/${a.id}`} download>
                        {a.title}
                      </a>
                    )}
                    {a.kind === 'link' && a.url && /^https?:\/\//i.test(a.url) && (
                      <a href={a.url} target="_blank" rel="noreferrer noopener">
                        {a.title}
                      </a>
                    )}
                    {a.kind === 'note' && <span>{a.text}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="panel">
            <h2>{t('sub.selfReview')}</h2>
            {data.reviews.self ? (
              <Answers kind="self" answers={data.reviews.self.answers} />
            ) : (
              <p className="muted">{t('sub.noSelf')}</p>
            )}
          </div>

          <div className="panel">
            <h2>{t('sub.peerReviews')}</h2>
            <label className="switch">
              <input
                type="checkbox"
                checked={data.peerOpen}
                onChange={(e) =>
                  void act(`/v1/submissions/${s.id}/peer-open`, { open: e.target.checked })
                }
              />
              <span>{t('sub.shareForPeer')}</span>
            </label>
            <p className="muted support">{t('sub.shareHelp')}</p>
            {data.reviews.peers.length === 0 && <p className="muted">{t('sub.noPeer')}</p>}
            {data.reviews.peers.map((r: ReviewView) => (
              <article key={r.id} className="peer-review">
                <div className="row between gap">
                  <strong>{t('sub.by', { name: r.byName ?? '' })}</strong>
                  <span className={`badge ${r.approved ? 'ok' : 'warn'}`}>
                    {r.approved ? t('sub.approved') : t('sub.pendingApproval')}
                  </span>
                </div>
                <Answers kind="peer" answers={r.answers} />
                <button
                  className={r.approved ? 'secondary' : 'primary'}
                  onClick={() => void act(`/v1/reviews/${r.id}/approve`, { approved: !r.approved })}
                >
                  {r.approved ? t('sub.hide') : t('sub.approve')}
                </button>
              </article>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
