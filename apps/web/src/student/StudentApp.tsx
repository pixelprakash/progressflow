import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { BrandMark } from '../components/Level';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { LanguageSwitch, useLang } from '../i18n';
import { PeerList } from './PeerList';
import { ReviewForm } from './ReviewForm';
import { StudentHome } from './StudentHome';
import { StudentLogin } from './StudentLogin';
import { StudentPiece } from './StudentPiece';
import { StudentSession, useStudent } from './session';

function Shell() {
  const { portal, loading, logout } = useStudent();
  const { t } = useLang();
  const { pathname } = useLocation();
  if (loading)
    return (
      <p className="muted pad" role="status">
        {t('common.loading')}
      </p>
    );
  if (!portal) return <StudentLogin />;

  return (
    <div className="student-shell">
      <a className="skip" href="#main">
        {t('ds.skip')}
      </a>
      <header className="student-head">
        <Link to="/student" className="brand-row">
          <BrandMark />
          <strong>ProgressFlow</strong>
        </Link>
        <div className="row gap">
          <LanguageSwitch />
          <button className="secondary" onClick={() => void logout()}>
            {t('common.signOut')}
          </button>
        </div>
      </header>
      <main className="student-main" id="main" tabIndex={-1}>
        <ErrorBoundary key={pathname}>
          <Routes>
            <Route index element={<StudentHome />} />
            <Route path="work/:id" element={<StudentPiece />} />
            <Route path="review/:id" element={<ReviewForm key="self" kind="self" />} />
            <Route path="peer" element={<PeerList />} />
            <Route path="peer/:id" element={<ReviewForm key="peer" kind="peer" />} />
            <Route path="*" element={<StudentHome />} />
          </Routes>
        </ErrorBoundary>
      </main>
    </div>
  );
}

export function StudentApp() {
  return (
    <StudentSession>
      <Shell />
    </StudentSession>
  );
}
