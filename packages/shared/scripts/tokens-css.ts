import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { cssVariables } from '../src/design/tokens';

/** Writes the CSS variables into each web surface. Run: npm run tokens */
const root = new URL('../../../', import.meta.url);
export const targets = ['apps/web/src/tokens.css', 'apps/site/src/tokens.css'];
for (const file of targets) writeFileSync(fileURLToPath(new URL(file, root)), cssVariables());
console.log(`wrote ${targets.join(', ')}`);
