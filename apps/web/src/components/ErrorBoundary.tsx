import { Component } from 'react';
import type { ReactNode } from 'react';
import { useLang } from '../i18n';

function Fallback() {
  const { t } = useLang();
  return (
    <div className="panel notice-panel" role="alert">
      <h1>{t('ds.errorTitle')}</h1>
      <p>{t('ds.errorBody')}</p>
      <button className="primary" onClick={() => location.reload()}>
        {t('ds.reload')}
      </button>
    </div>
  );
}

/** A failure in one page shows a message with a way out, never a blank screen. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch(error: unknown) {
    console.error(error);
  }
  override render() {
    return this.state.failed ? <Fallback /> : this.props.children;
  }
}
