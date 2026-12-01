import { useState } from 'react';
import { useLang } from '../i18n';

export type View = 'list' | 'grid';

/** List or grid. A per-viewer convenience, so it lives in this browser only. */
export function useView(name: string): [View, (v: View) => void] {
  const key = `pf-view-${name}`;
  const [view, set] = useState<View>(() => {
    try {
      return localStorage.getItem(key) === 'grid' ? 'grid' : 'list';
    } catch {
      return 'list';
    }
  });
  return [
    view,
    (v) => {
      set(v);
      try {
        localStorage.setItem(key, v);
      } catch {
        /* private mode: just don't remember it */
      }
    },
  ];
}

export function ViewToggle({ value, onChange }: { value: View; onChange: (v: View) => void }) {
  const { t } = useLang();
  return (
    <div className="viewtoggle" role="group" aria-label={t('w2.viewAs')}>
      {(['list', 'grid'] as const).map((v) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>
          {t(v === 'list' ? 'm.v2.list' : 'm.v2.grid')}
        </button>
      ))}
    </div>
  );
}
