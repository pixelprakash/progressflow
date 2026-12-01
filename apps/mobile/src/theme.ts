import { familiar } from '@progressflow/shared';

/**
 * The phone's view of the "Familiar" design tokens (packages/shared/src/design/familiar.ts).
 * Teachers rate one-handed, mid-class, on low-cost phones: high contrast, big targets,
 * nothing under 14 px, and text still follows the phone's font-size setting.
 */
const c = familiar.color;

export const theme = {
  color: {
    /** The page. Paper bands and thin lines separate things on it. */
    canvas: c.page,
    bg: c.page,
    /** Pressed rows, the mount behind artwork. */
    surface: c.paper,
    paper: c.paper,
    sunken: c.line,
    text: c.ink,
    ink: c.ink,
    textSoft: c.ink2,
    textMuted: c.muted,
    /** Persimmon: links, and the one main action on a screen. */
    primary: c.action,
    primarySoft: c.paper,
    onPrimary: c.onAction,
    action: c.action,
    /** Leaf: rubric levels and finished work. */
    level: c.leaf,
    levelSoft: c.leafSoft,
    success: c.leaf,
    successBg: c.leafSoft,
    warning: c.waiting,
    warningBg: c.marigoldSoft,
    /** The dot beside something that is waiting. */
    dot: c.marigold,
    hintText: c.hintText,
    hintBg: c.marigoldSoft,
    danger: c.crimson,
    dangerBg: c.crimsonSoft,
    avatar: c.avatar,
    avatarText: c.avatarText,
    /** Dividers only. */
    border: c.line,
    /** The edge of anything you press or type in. */
    control: c.control,
    scrim: c.ink,
    washCool: c.page,
    washWarm: c.page,
  },
  space: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 },
  /** Side margin of every screen. */
  gutter: 20,
  radius: {
    picture: familiar.radius.picture,
    sm: familiar.radius.field,
    md: familiar.radius.button,
    lg: familiar.radius.sheet,
    /** People and the camera only. */
    pill: 999,
  },
  tapTarget: 54, // height of main controls; nothing you press is under 48 with its hit area
  font: {
    body: familiar.type.phone.body,
    support: familiar.type.phone.support,
    small: familiar.type.phone.small,
    title: familiar.type.phone.section,
    display: familiar.type.phone.title,
    hero: 26,
  },
} as const;

export type Theme = typeof theme;
