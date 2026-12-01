import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import type { Overview } from '@progressflow/shared';
import { useApi } from './data';
import { LanguageSwitch, useLang } from './i18n';
import { TeacherProvider } from './teacher';
import { BrandMark } from './components/Level';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Loading } from './components/bits';

/** Three places, named in words, the same three as the phone's bottom bar. */
export function Layout() {
  const { t } = useLang();
  const { data, error, loading } = useApi<Overview>('/v1/overview');
  const { pathname } = useLocation();
  const inClasses = /^\/(classes|students|submissions)(\/|$)/.test(pathname);

  return (
    <div className="shell">
      <a className="skip" href="#main">
        {t('ds.skip')}
      </a>
      <header className="top">
        <Link to="/" className="brand-row">
          <BrandMark />
          <strong>ProgressFlow</strong>
        </Link>
        <nav aria-label={t('ds.menu')} className="top-nav">
          <NavLink to="/" end>
            {t('m.v2.home')}
          </NavLink>
          <NavLink to="/classes" className={inClasses ? 'active' : ''}>
            {t('nav.classes')}
          </NavLink>
          <NavLink to="/profile">{t('m.v2.profile')}</NavLink>
        </nav>
        <LanguageSwitch />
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
