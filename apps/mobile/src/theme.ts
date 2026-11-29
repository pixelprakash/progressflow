import { design } from '@progressflow/shared';

/**
 * The phone's view of the shared design tokens (packages/shared/src/design/tokens.ts).
 * Teachers rate one-handed, mid-class, on low-cost phones: high contrast, big targets,
 * nothing under 14 px, and text still follows the phone's font-size setting.
 */
const c = design.color;

export const theme = {
  color: {
    /** The page. White cards sit on it. */
    canvas: c.canvas,
    /** Cards, sheets, bars. */
    bg: c.surface,
    surface: c.canvas,
    sunken: c.sunken,
    text: c.ink,
    textSoft: c.ink2,
    textMuted: c.ink3,
    primary: c.primary,
    primarySoft: c.primarySoft,
    onPrimary: c.onPrimary,
    /** The main button on a screen. */
    action: c.action,
    success: c.success,
    successBg: c.successSoft,
    warning: c.warning,
    warningBg: c.warningSoft,
    danger: c.error,
    dangerBg: c.errorSoft,
    /** Dividers only. */
    border: c.line,
    /** The edge of anything you press or type in. */
    control: c.control,
    scrim: c.artwork,
    washCool: c.washCool,
    washWarm: c.washWarm,
  },
  space: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 },
  /** Side margin of every screen. */
  gutter: 20,
  radius: {
    sm: design.radius.field,
    md: design.radius.panel,
    lg: design.radius.sheet,
    pill: design.radius.pill,
  },
  tapTarget: 52, // height of main controls; nothing you press is under 48
  font: {
    body: design.type.phone.body,
    support: design.type.phone.support,
    small: design.type.phone.small,
    title: design.type.phone.section,
    display: design.type.phone.title,
    hero: 34,
  },
} as const;

export type Theme = typeof theme;
