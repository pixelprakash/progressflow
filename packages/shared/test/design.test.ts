/**
 * The design rules that can be checked by a machine: every approved colour pair meets
 * WCAG 2.2 AA, no type size is under the floor, and the generated CSS matches the tokens.
 * Run: npm run test:design
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { color, contrastPairs, cssVariables, type } from '../src/design/tokens.js';
import * as familiar from '../src/design/familiar.js';

let failed = 0;
let checks = 0;
const check = (ok: boolean, message: string) => {
  checks++;
  if (!ok) {
    failed++;
    console.log(`FAIL  ${message}`);
  }
};

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const ratio = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};

for (const [fg, bg, min] of contrastPairs) {
  const r = ratio(color[fg], color[bg]);
  check(r >= min, `${fg} on ${bg} is ${r.toFixed(2)}:1, needs ${min}:1`);
}

for (const [fg, bg, min] of familiar.contrastPairs) {
  const r = ratio(familiar.color[fg], familiar.color[bg]);
  check(r >= min, `familiar: ${fg} on ${bg} is ${r.toFixed(2)}:1, needs ${min}:1`);
}

for (const [surface, scale] of Object.entries(type)) {
  for (const [role, px] of Object.entries(scale)) {
    check(px >= 14, `${surface} ${role} is ${px}px; the floor is 14px`);
    if (surface === 'student') check(px >= 16, `student ${role} is ${px}px; students need 16px+`);
  }
}

for (const [surface, scale] of Object.entries(familiar.type))
  for (const [role, px] of Object.entries(scale)) {
    check(px >= 14, `familiar ${surface} ${role} is ${px}px; the floor is 14px`);
    if (surface === 'student')
      check(px >= 16, `familiar student ${role} is ${px}px; students need 16px+`);
  }

for (const [app, generate] of [
  ['web', familiar.cssVariables],
  ['site', cssVariables],
] as const) {
  const file = fileURLToPath(new URL(`../../../apps/${app}/src/tokens.css`, import.meta.url));
  let css = '';
  try {
    css = readFileSync(file, 'utf8');
  } catch {
    /* reported below */
  }
  check(css === generate(), `apps/${app}/src/tokens.css is out of date: run npm run tokens`);
}

console.log(`${checks} design checks`);
if (failed) {
  console.log(`${failed} FAILED`);
  process.exit(1);
}
console.log('all passed');
