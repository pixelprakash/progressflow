import { useLang } from '../i18n';
import { BrandMark } from './Level';

// Written this way so the build bundles each picture and the page tests can load this file.
const ART = [
  new URL('../assets/art/orange-tree.jpg', import.meta.url).href,
  new URL('../assets/art/flowers.jpg', import.meta.url).href,
  new URL('../assets/art/tree-hills.jpg', import.meta.url).href,
  new URL('../assets/art/chameleon.jpg', import.meta.url).href,
];

/**
 * Paintings by children beside the sign-in form. Public-domain sample work from Wikimedia
 * Commons (Vale Youth Art Project, US Bureau of Land Management; "Chameleon and
 * hummingbird"). Use your own students' work only with permission.
 */
export function SignInArt() {
  const { t } = useLang();
  return (
    <div className="auth-art">
      <span className="brand-row">
        <BrandMark />
        <strong>ProgressFlow</strong>
      </span>
      <p className="headline">{t('w2.headline')}</p>
      <div className="art-wall" aria-hidden="true">
        {ART.map((src) => (
          <img key={src} src={src} alt="" />
        ))}
      </div>
    </div>
  );
}
