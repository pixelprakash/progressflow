import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import type { Overview } from '@progressflow/shared';
import { useAuth } from './auth';
import { useApi } from './data';
import { LanguageSwitch, useLang } from './i18n';
import { TeacherProvider } from './teacher';
import { BrandMark } from './components/Level';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Loading } from './components/bits';

export function Layout() {
  const { user, logout } = useAuth();
  const { t } = useLang();
  const { data, error, loading } = useApi<Overview>('/v1/overview');
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  // A chosen link closes the menu on small screens.
  useEffect(() => setOpen(false), [pathname]);

  const grades = [...new Set(data?.classes.map((c) => c.grade) ?? [])].sort((a, b) => a - b);

  return (
    <div className="shell">
      <a className="skip" href="#main">
        {t('ds.skip')}
      </a>
      <header className="side">
        <div className="side-top">
          <span className="brand-row">
            <BrandMark />
            <strong>ProgressFlow</strong>
          </span>
          <button
            className="secondary menu-button"
            aria-expanded={open}
            aria-controls="side-body"
            onClick={() => setOpen((v) => !v)}
          >
            {t('ds.menu')}
          </button>
        </div>
        <div id="side-body" className={`side-body${open ? ' open' : ''}`}>
          <nav aria-label={t('ds.menu')}>
            <NavLink to="/" end>
              {t('nav.overview')}
            </NavLink>
            {grades.map((g) => (
              <div key={g} className="nav-group">
                <p>{t('ds.grade', { n: g })}</p>
                {data?.classes
                  .filter((c) => c.grade === g)
                  .map((c) => (
                    <NavLink
                      key={c.id}
                      to={`/classes/${c.id}`}
                      aria-label={t('common.class', { label: c.label })}
                    >
                      <span>{c.label}</span>
                      {c.waiting > 0 && (
                        <span className="badge warn" title={t('ov.waiting', { n: c.waiting })}>
                          {c.waiting}
                        </span>
                      )}
                    </NavLink>
                  ))}
              </div>
            ))}
            {data && data.classes.length === 0 && <p className="muted support">{t('nav.none')}</p>}
          </nav>
          <div className="side-foot">
            <LanguageSwitch />
            <div className="who">
              <strong>{user?.name}</strong>
              <span className="muted support">{user?.school}</span>
            </div>
            <button className="secondary" onClick={() => void logout()}>
              {t('common.signOut')}
            </button>
          </div>
        </div>
      </header>
      <main className="main" id="main" tabIndex={-1}>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {loading && !data ? (
          <Loading error="" loading />
        ) : (
          <TeacherProvider>
            <ErrorBoundary key={pathname}>
              <Outlet context={data} />
            </ErrorBoundary>
          </TeacherProvider>
        )}
      </main>
    </div>
  );
}
