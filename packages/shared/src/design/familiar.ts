/**
 * "Familiar", the warm design being compared with "studio record" (see tokens.ts) as
 * ProgressFlow v2. Lines and paper bands instead of stacked cards, one filled button per
 * screen, and nothing laid over a child's work. The phone uses it first; the web follows.
 */

export const color = {
  /** The page. */
  page: '#FFFFFF',
  /** Section bands, the mount behind artwork, selected segments. */
  paper: '#F3F0E9',
  ink: '#201F1D',
  ink2: '#4A4741',
  /** The smallest, quietest text. */
  muted: '#66625A',
  /** The edge of anything you can press or type in. */
  control: '#857F75',
  /** Dividers only. */
  line: '#EAE6DD',
  /** Persimmon: the one main action on a screen, and links. */
  action: '#B8432F',
  actionHover: '#9C3725',
  onAction: '#FFFFFF',
  /** Leaf: rubric levels and finished work. */
  leaf: '#1F5C4D',
  leafSoft: '#E1EFE9',
  /** Marigold: waiting work and the rubric hint. */
  marigold: '#C97A00',
  marigoldSoft: '#FFF0D4',
  hintText: '#5C3600',
  waiting: '#8A4B00',
  /** Problems only. */
  crimson: '#A3142E',
  crimsonSoft: '#FDE8EC',
  /** People are circles on a warm neutral. */
  avatar: '#EFEAE0',
  avatarText: '#4A4036',
} as const;

export type FamiliarColor = keyof typeof color;

/** [foreground, background, minimum ratio]. 4.5 for text (WCAG 1.4.3), 3 for edges (1.4.11). */
export const contrastPairs: [FamiliarColor, FamiliarColor, number][] = [
  ['ink', 'page', 4.5],
  ['ink', 'paper', 4.5],
  ['ink', 'leafSoft', 4.5],
  ['ink2', 'page', 4.5],
  ['ink2', 'paper', 4.5],
  ['muted', 'page', 4.5],
  ['muted', 'paper', 4.5],
  ['onAction', 'action', 4.5],
  ['onAction', 'ink', 4.5],
  ['onAction', 'leaf', 4.5],
  ['onAction', 'crimson', 4.5],
  ['action', 'page', 4.5],
  ['action', 'paper', 4.5],
  ['onAction', 'actionHover', 4.5],
  ['actionHover', 'page', 4.5],
  ['leaf', 'page', 4.5],
  ['leaf', 'leafSoft', 4.5],
  ['waiting', 'page', 4.5],
  ['waiting', 'marigoldSoft', 4.5],
  ['hintText', 'marigoldSoft', 4.5],
  ['crimson', 'page', 4.5],
  ['crimson', 'crimsonSoft', 4.5],
  ['avatarText', 'avatar', 4.5],
  ['control', 'page', 3],
  ['leaf', 'paper', 3],
  ['marigold', 'page', 3],
];

/** Pictures are gently rounded; circles are only for people and the camera. */
export const radius = { picture: 8, field: 10, button: 12, sheet: 20 } as const;

export const type = {
  phone: { title: 22, section: 18, body: 16, support: 15, small: 14 },
  teacher: { title: 30, section: 20, body: 16, support: 15, small: 14, score: 28 },
  student: { title: 28, section: 20, body: 18, support: 16, small: 16, score: 26 },
} as const;

/** Self-hosted faces declared in apps/web/src/fonts.css: Manrope, then Noto Sans by script. */
export const fontStack = "'PF Manrope','PF Devanagari','PF Telugu',system-ui,sans-serif";

const rem = (px: number) => `${+(px / 16).toFixed(4)}rem`;

/**
 * The web app's CSS variables. The names are the ones apps/web already uses, so a component
 * never needs to know which design it is wearing.
 */
export function cssVariables(): string {
  const lines: string[] = [];
  const add = (name: string, value: string | number) => lines.push(`  --${name}: ${value};`);
  const c = color;
  const colors: Record<string, string> = {
    canvas: c.page,
    surface: c.page,
    sunken: c.paper,
    paper: c.paper,
    line: c.line,
    control: c.control,
    ink: c.ink,
    ink2: c.ink2,
    ink3: c.muted,
    'on-primary': c.onAction,
    action: c.action,
    'action-hover': c.actionHover,
    primary: c.action,
    'primary-hover': c.actionHover,
    'primary-soft': c.paper,
    level: c.leaf,
    'level-soft': c.leafSoft,
    success: c.leaf,
    'success-soft': c.leafSoft,
    warning: c.waiting,
    'warning-soft': c.marigoldSoft,
    dot: c.marigold,
    'hint-text': c.hintText,
    error: c.crimson,
    'error-soft': c.crimsonSoft,
    artwork: c.paper,
    avatar: c.avatar,
    'avatar-text': c.avatarText,
  };
  for (const [k, v] of Object.entries(colors)) add(`color-${k}`, v.toLowerCase());
  for (const [k, v] of Object.entries({ 1: 4, 2: 8, 3: 12, 4: 16, 5: 24, 6: 32, 7: 48, 8: 64 }))
    add(`space-${k}`, rem(v));
  // "pill" is the shape of buttons and chips in the shared CSS; here they are softly squared.
  add('radius-pill', `${radius.field}px`);
  add('radius-picture', `${radius.picture}px`);
  add('radius-field', `${radius.field}px`);
  add('radius-panel', `${radius.button}px`);
  add('radius-sheet', `${radius.sheet}px`);
  add('border-divider', '1px');
  add('border-control', '1px');
  add('target-web', '48px');
  add('target-student', '52px');
  for (const [k, v] of Object.entries(type.teacher)) add(`text-${k}`, rem(v));
  for (const [k, v] of Object.entries(type.student)) add(`text-student-${k}`, rem(v));
  add('leading-tight', 1.2);
  add('leading-snug', 1.35);
  add('leading-body', 1.55);
  add('leading-indic', 1.7);
  add('font-ui', fontStack);
  add('font-display', fontStack);
  add('motion-press', '120ms');
  add('motion-panel', '200ms');
  add('layer-sticky', 10);
  add('layer-toast', 40);
  add('shadow-overlay', '0 12px 32px rgb(32 31 29 / 16%)');
  return `/* Generated from packages/shared/src/design/familiar.ts by \`npm run tokens\`. Do not edit. */\n:root {\n${lines.join('\n')}\n}\n`;
}
