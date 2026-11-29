/**
 * ProgressFlow design tokens, "studio record". The single source for colour, type, space and
 * shape in the web app, the project page and the phone app. See docs/design-system.md.
 *
 * After changing anything here run `npm run tokens` (regenerates the CSS variables) and
 * `npm run test:design` (checks the contrast pairs below and that the CSS is up to date).
 */

export const color = {
  /** Page background. */
  canvas: '#F5F6F8',
  /** Panels, tables, fields. */
  surface: '#FFFFFF',
  /** Empty segments, disabled controls, table stripes. */
  sunken: '#EBEDF2',
  /** Dividers only: too faint to mark the edge of a control. */
  line: '#DEE1E8',
  /** The border of anything you can press or type in (3:1 on surface and canvas). */
  control: '#7F8696',
  ink: '#14171F',
  ink2: '#434956',
  ink3: '#585F6E',
  onPrimary: '#FFFFFF',
  /** The fill of the main button on a screen: deep ink-indigo, legible in a bright room. */
  action: '#1B2038',
  actionHover: '#323A63',
  /**
   * The opening wash: a cool morning blue and a pale marigold fading into the page. Used only
   * behind a screen's greeting, never behind artwork, tables or forms full of data.
   */
  washCool: '#DCE4FF',
  washWarm: '#FFEACC',
  /** The one accent: links, selection and the level mark. */
  primary: '#2340B0',
  primaryHover: '#1B3290',
  primarySoft: '#E8ECFB',
  /** Status colours. Always shown with a word, never colour alone. */
  success: '#17663A',
  successSoft: '#E4F3EA',
  warning: '#7D4E00',
  warningSoft: '#FFF0D1',
  error: '#A8231B',
  errorSoft: '#FDE9E7',
  /** Behind photographs of artwork. */
  artwork: '#20232A',
} as const;

export type ColorToken = keyof typeof color;

/** [foreground, background, minimum ratio]. 4.5 for text (WCAG 1.4.3), 3 for control edges (1.4.11). */
export const contrastPairs: [ColorToken, ColorToken, number][] = [
  ['ink', 'surface', 4.5],
  ['ink', 'canvas', 4.5],
  ['ink', 'sunken', 4.5],
  ['ink2', 'surface', 4.5],
  ['ink2', 'canvas', 4.5],
  ['ink3', 'surface', 4.5],
  ['ink3', 'canvas', 4.5],
  ['ink3', 'sunken', 4.5],
  ['onPrimary', 'primary', 4.5],
  ['onPrimary', 'primaryHover', 4.5],
  ['onPrimary', 'error', 4.5],
  ['primary', 'surface', 4.5],
  ['primary', 'canvas', 4.5],
  ['primary', 'primarySoft', 4.5],
  ['success', 'successSoft', 4.5],
  ['success', 'surface', 4.5],
  ['warning', 'warningSoft', 4.5],
  ['warning', 'surface', 4.5],
  ['error', 'errorSoft', 4.5],
  ['error', 'surface', 4.5],
  ['control', 'surface', 3],
  ['control', 'canvas', 3],
  ['primary', 'sunken', 3],
  ['onPrimary', 'action', 4.5],
  ['onPrimary', 'actionHover', 4.5],
  ['ink', 'washCool', 4.5],
  ['ink', 'washWarm', 4.5],
  ['ink2', 'washCool', 4.5],
  ['ink2', 'washWarm', 4.5],
  ['ink3', 'washCool', 4.5],
  ['ink3', 'washWarm', 4.5],
  ['primary', 'washCool', 4.5],
  ['primary', 'washWarm', 4.5],
];

export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 24, 6: 32, 7: 48, 8: 64 } as const;

/** Buttons, chips and badges are pills; fields are softly squared so typed text sits steady. */
export const radius = { pill: 999, field: 12, panel: 16, sheet: 24 } as const;

export const border = { divider: 1, control: 1.5 } as const;

/** Minimum height and width of anything you can press. */
export const target = { web: 44, student: 52, phone: 48 } as const;

/**
 * Type scale in px (the web converts to rem, the phone follows the system font size).
 * `small` is the floor: nothing on screen is smaller.
 */
export const type = {
  teacher: { title: 40, section: 22, body: 16, support: 15, small: 14, score: 32 },
  student: { title: 36, section: 22, body: 18, support: 16, small: 16, score: 28 },
  phone: { title: 28, section: 20, body: 17, support: 15, small: 14, score: 24 },
} as const;

export const leading = { tight: 1.2, snug: 1.35, body: 1.5, indic: 1.7 } as const;

export const font = {
  /** Interface: one family drawn for Latin, Devanagari and Telugu. */
  ui: "'Anek Latin Variable','Anek Devanagari Variable','Anek Telugu Variable',system-ui,sans-serif",
  /** Headings: a serif voice in all three scripts. Regular weight only. */
  display: "'Tiro Devanagari Hindi','Tiro Telugu',Georgia,serif",
} as const;

export const motion = { press: 120, panel: 200 } as const;
export const breakpoint = { sm: 600, md: 900, lg: 1200 } as const;
export const layer = { base: 0, sticky: 10, menu: 20, dialog: 30, toast: 40 } as const;

const kebab = (s: string) => s.replace(/[A-Z0-9]+/g, (m) => `-${m.toLowerCase()}`);
const rem = (px: number) => `${+(px / 16).toFixed(4)}rem`;

/** The CSS custom properties for the web app and the project page. */
export function cssVariables(): string {
  const lines: string[] = [];
  const add = (name: string, value: string | number) => lines.push(`  --${name}: ${value};`);
  for (const [k, v] of Object.entries(color)) add(`color-${kebab(k)}`, v.toLowerCase());
  for (const [k, v] of Object.entries(space)) add(`space-${k}`, rem(v));
  for (const [k, v] of Object.entries(radius)) add(`radius-${k}`, `${v}px`);
  for (const [k, v] of Object.entries(border)) add(`border-${k}`, `${v}px`);
  for (const [k, v] of Object.entries(target)) add(`target-${k}`, `${v}px`);
  for (const [k, v] of Object.entries(type.teacher)) add(`text-${k}`, rem(v));
  for (const [k, v] of Object.entries(type.student)) add(`text-student-${k}`, rem(v));
  for (const [k, v] of Object.entries(leading)) add(`leading-${k}`, v);
  add('font-ui', font.ui);
  add('font-display', font.display);
  for (const [k, v] of Object.entries(motion)) add(`motion-${k}`, `${v}ms`);
  for (const [k, v] of Object.entries(layer)) add(`layer-${k}`, v);
  add('shadow-overlay', '0 12px 32px rgb(20 23 31 / 18%)');
  return `/* Generated from packages/shared/src/design/tokens.ts by \`npm run tokens\`. Do not edit. */\n:root {\n${lines.join('\n')}\n}\n`;
}
