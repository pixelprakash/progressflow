import { useOutletContext } from 'react-router-dom';
import type { Overview } from '@progressflow/shared';
import { useLang } from '../i18n';
import { ClassList } from '../components/ClassList';
import { ViewToggle, useView } from '../components/ViewToggle';

/** Every class in one place, grade by grade. */
export function Classes() {
  const o = useOutletContext<Overview | null>();
  const { t } = useLang();
  const [view, setView] = useView('classes');
  if (!o) return null;
  const grades = [...new Set(o.classes.map((c) => c.grade))].sort((a, b) => a - b);

  return (
    <>
      <div className="section-head top-head">
        <h1>{t('nav.classes')}</h1>
        <ViewToggle value={view} onChange={setView} />
      </div>
      {o.classes.length === 0 && <p className="muted">{t('ov.noClassesBody')}</p>}
      {grades.map((g) => (
        <section key={g}>
          <h2>{t('ds.grade', { n: g })}</h2>
          <ClassList
            classes={o.classes.filter((c) => c.grade === g)}
            recent={o.recent}
            view={view}
          />
        </section>
      ))}
    </>
  );
}
