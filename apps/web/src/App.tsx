import { Suspense, lazy, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './auth';
import { useLang } from './i18n';
import { ErrorBoundary } from './components/ErrorBoundary';

// Each area loads only when it is visited, so a student's phone never downloads the dashboard.
const Layout = lazy(() => import('./Layout').then((m) => ({ default: m.Layout })));
const Login = lazy(() => import('./pages/Login').then((m) => ({ default: m.Login })));
const Overview = lazy(() => import('./pages/Overview').then((m) => ({ default: m.Overview })));
const Classes = lazy(() => import('./pages/Classes').then((m) => ({ default: m.Classes })));
const Profile = lazy(() => import('./pages/Profile').then((m) => ({ default: m.Profile })));
const ClassPage = lazy(() => import('./pages/ClassPage').then((m) => ({ default: m.ClassPage })));
const StudentPage = lazy(() =>
  import('./pages/StudentPage').then((m) => ({ default: m.StudentPage })),
);
const SubmissionPage = lazy(() =>
  import('./pages/SubmissionPage').then((m) => ({ default: m.SubmissionPage })),
);
const StudentApp = lazy(() =>
  import('./student/StudentApp').then((m) => ({ default: m.StudentApp })),
);

export function App() {
  const { user, loading } = useAuth();
  const { t, chosen, setLang } = useLang();
  const onStudentPages = useLocation().pathname.startsWith('/student');

  // A teacher who has not picked a language yet gets the one from their profile.
  useEffect(() => {
    // never let a signed-in teacher's profile decide a student's language
    if (user && !chosen && !onStudentPages) setLang(user.language);
    // eslint-disable-next-line
  }, [user]);

  const wait = (
    <p className="muted pad" role="status">
      {t('common.loading')}
    </p>
  );

  return (
    <ErrorBoundary>
      <Suspense fallback={wait}>
        <Routes>
          <Route path="/student/*" element={<StudentApp />} />
          <Route
            path="*"
            element={
              loading ? (
                wait
              ) : !user ? (
                <Login />
              ) : (
                <Routes>
                  <Route element={<Layout />}>
                    <Route index element={<Overview />} />
                    <Route path="classes" element={<Classes />} />
                    <Route path="classes/:id" element={<ClassPage />} />
                    <Route path="profile" element={<Profile />} />
                    <Route path="students/:id" element={<StudentPage />} />
                    <Route path="submissions/:id" element={<SubmissionPage />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Route>
                </Routes>
              )
            }
          />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
