import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as familiar from '../src/design/familiar';
import { cssVariables as studio } from '../src/design/tokens';

/**
 * Writes the CSS variables into each web surface. On this branch (ProgressFlow v2) the web app
 * wears "Familiar"; the public project page keeps "studio record". Run: npm run tokens
 */
const root = new URL('../../../', import.meta.url);
export const targets: [string, () => string][] = [
  ['apps/web/src/tokens.css', familiar.cssVariables],
  ['apps/site/src/tokens.css', studio],
];
for (const [file, css] of targets) writeFileSync(fileURLToPath(new URL(file, root)), css());
console.log(`wrote ${targets.map(([f]) => f).join(', ')}`);
