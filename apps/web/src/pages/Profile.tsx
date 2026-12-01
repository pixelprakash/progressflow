import { Link } from 'react-router-dom';
import { useAuth } from '../auth';
import { useLang } from '../i18n';

export function Profile() {
  const { user, logout } = useAuth();
  const { t } = useLang();
  return (
    <>
      <h1>{t('m.v2.profile')}</h1>
      <div className="profile">
        <p className="who">
          <strong>{user?.name}</strong>
          <span className="muted">{user?.school}</span>
          <span className="muted">{user?.phone}</span>
        </p>
        <div className="profile-row">
          <Link to="/student">{t('login.studentLink')}</Link>
        </div>
        <button className="secondary" onClick={() => void logout()}>
          {t('common.signOut')}
        </button>
      </div>
    </>
  );
}
