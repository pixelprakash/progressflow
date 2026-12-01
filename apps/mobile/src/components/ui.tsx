import { useState } from 'react';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import type { StyleProp, TextInputProps, ViewStyle } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLang } from '../lang';
import { useDisplayFont } from '../fonts';
import { initials } from '../domain';
import { Wash } from './Wash';
import { Text, TextInput } from './Type';
import { theme } from '../theme';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

export function Icon({
  name,
  size = 22,
  color = theme.color.text,
}: {
  name: string;
  size?: number;
  color?: string;
}) {
  return <MaterialCommunityIcons name={name as IconName} size={size} color={color} />;
}

// ---- buttons ------------------------------------------------------------------

type BtnKind = 'primary' | 'outline' | 'ghost' | 'danger' | 'tonal' | 'ink' | 'link';

export function Btn({
  label,
  icon,
  onPress,
  kind = 'primary',
  disabled,
  flex,
  small,
  trailingIcon,
}: {
  label: string;
  icon?: string;
  onPress: () => void;
  kind?: BtnKind;
  disabled?: boolean;
  flex?: boolean;
  small?: boolean;
  /** Put the icon after the label, for "next" actions. */
  trailingIcon?: boolean;
}) {
  const fg = disabled
    ? theme.color.textMuted
    : kind === 'primary' || kind === 'danger' || kind === 'ink'
      ? theme.color.onPrimary
      : kind === 'ghost' || kind === 'link'
        ? theme.color.primary
        : theme.color.text;
  const glyph = icon ? <Icon name={icon} color={fg} size={small ? 18 : 20} /> : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.btn,
        small && s.btnSmall,
        kind === 'primary' && { backgroundColor: theme.color.action },
        kind === 'danger' && { backgroundColor: theme.color.danger },
        kind === 'tonal' && { backgroundColor: theme.color.paper },
        kind === 'ink' && { backgroundColor: theme.color.ink },
        kind === 'outline' && s.btnOutline,
        kind === 'link' && s.btnOutlineAction,
        flex && { flex: 1 },
        disabled && kind !== 'ghost' && { backgroundColor: theme.color.sunken, borderWidth: 0 },
        pressed && { opacity: 0.78, transform: [{ scale: 0.985 }] },
      ]}
    >
      {trailingIcon ? null : glyph}
      <Text style={[s.btnText, small && { fontSize: theme.font.support }, { color: fg }]}>
        {label}
      </Text>
      {trailingIcon ? glyph : null}
    </Pressable>
  );
}

/** A round icon button for top bars and toolbars. The label is read aloud, not shown. */
export function CircleBtn({
  icon,
  label,
  onPress,
  disabled,
  active,
  color,
  plain,
  size = 48,
}: {
  icon: string;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  active?: boolean;
  color?: string;
  /** No fill or edge, for use inside a card. */
  plain?: boolean;
  size?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active, disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={size < 48 ? (48 - size) / 2 : 0}
      style={({ pressed }) => [
        { width: size, height: size, borderRadius: theme.radius.md },
        s.circle,
        !plain && s.circleFilled,
        active && { backgroundColor: theme.color.action, borderColor: theme.color.action },
        disabled && { opacity: 0.35 },
        pressed && { opacity: 0.6 },
      ]}
    >
      <Icon
        name={icon}
        size={22}
        color={color ?? (active ? theme.color.onPrimary : theme.color.text)}
      />
    </Pressable>
  );
}

/** An icon with its name under it, for tool rows. */
export function IconBtn({
  icon,
  label,
  onPress,
  active,
  disabled,
  color,
}: {
  icon: string;
  label: string;
  onPress: () => void;
  active?: boolean;
  disabled?: boolean;
  color?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active, disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.iconBtn,
        active && s.iconBtnActive,
        disabled && { opacity: 0.35 },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Icon
        name={icon}
        color={color ?? (active ? theme.color.primary : theme.color.text)}
        size={22}
      />
      <Text style={[s.iconBtnLabel, active && { color: theme.color.primary }]}>{label}</Text>
    </Pressable>
  );
}

// ---- choice -------------------------------------------------------------------

export function Chip({
  label,
  icon,
  selected,
  onPress,
}: {
  label: string;
  icon?: string;
  selected?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [s.chip, selected && s.chipOn, pressed && { opacity: 0.75 }]}
    >
      {icon ? (
        <Icon name={icon} size={18} color={selected ? '#fff' : theme.color.textSoft} />
      ) : null}
      <Text style={[s.chipText, selected && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

/** A pill-shaped trigger that opens a list of choices. */
export function PickerPill({
  label,
  icon,
  onPress,
  hint,
}: {
  label: string;
  icon?: string;
  onPress: () => void;
  /** What is being chosen, for screen readers. */
  hint: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${hint}: ${label}`}
      onPress={onPress}
      style={({ pressed }) => [s.picker, pressed && { opacity: 0.7 }]}
    >
      {icon ? <Icon name={icon} size={18} color={theme.color.primary} /> : null}
      <Text style={s.chipText} numberOfLines={1}>
        {label}
      </Text>
      <Icon name="chevron-down" size={18} color={theme.color.textMuted} />
    </Pressable>
  );
}

/** Two to four views of the same screen. Scrolls sideways if the words are long. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  grid,
}: {
  options: { id: T; label: string; count?: number }[];
  value: T;
  onChange: (id: T) => void;
  /** Two to a row, for four views with long names. */
  grid?: boolean;
}) {
  return (
    <View style={[s.segTrack, grid && s.segTrackGrid]} accessibilityRole="tablist">
      <ScrollView
        horizontal={!grid}
        scrollEnabled={!grid}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[s.segRow, grid && s.segRowGrid]}
      >
        {options.map((o) => {
          const on = o.id === value;
          return (
            <Pressable
              key={o.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => onChange(o.id)}
              style={[s.seg, grid && s.segGrid, on && s.segOn]}
            >
              <Text style={[s.segText, on && s.segTextOn]} numberOfLines={1}>
                {o.label}
                {o.count === undefined ? '' : `  ${o.count}`}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

/** One row in a list of choices inside a sheet. */
export function OptionRow({
  label,
  detail,
  icon,
  selected,
  onPress,
}: {
  label: string;
  detail?: string;
  icon?: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [s.option, selected && s.optionOn, pressed && { opacity: 0.75 }]}
    >
      {icon ? (
        <Icon name={icon} size={24} color={selected ? theme.color.ink : theme.color.textSoft} />
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={s.rowTitle}>{label}</Text>
        {detail ? <Text style={s.rowDetail}>{detail}</Text> : null}
      </View>
      <Icon
        name={selected ? 'check-circle' : 'circle-outline'}
        size={22}
        color={selected ? theme.color.ink : theme.color.control}
      />
    </Pressable>
  );
}

// ---- content ------------------------------------------------------------------

export function Card({
  children,
  style,
  flush,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** No inner padding: for lists whose rows run edge to edge. */
  flush?: boolean;
}) {
  return <View style={[s.card, flush && { padding: 0, gap: 0 }, style]}>{children}</View>;
}

/** One line in a list card. Give every row after the first `divider`. */
export function ListRow({
  leading,
  title,
  detail,
  trailing,
  onPress,
  chevron,
  divider,
  label,
}: {
  leading?: ReactNode;
  title: string;
  detail?: string;
  trailing?: ReactNode;
  onPress?: () => void;
  chevron?: boolean;
  divider?: boolean;
  label?: string;
}) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={label}
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        s.listRow,
        divider && s.divider,
        pressed && { backgroundColor: theme.color.surface },
      ]}
    >
      {leading}
      <View style={{ flex: 1 }}>
        <Text style={s.rowTitle} numberOfLines={1}>
          {title}
        </Text>
        {detail ? (
          <Text style={s.rowDetail} numberOfLines={2}>
            {detail}
          </Text>
        ) : null}
      </View>
      {trailing}
      {chevron ? <Icon name="chevron-right" size={22} color={theme.color.control} /> : null}
    </Pressable>
  );
}

export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  return (
    <View style={[s.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[s.avatarText, { fontSize: Math.max(14, size * 0.36) }]}>{initials(name)}</Text>
    </View>
  );
}

/** A round tinted holder for an icon at the start of a row or an empty state. */
export function IconDisc({
  name,
  tone = 'primary',
  size = 44,
}: {
  name: string;
  tone?: Tone;
  size?: number;
}) {
  const t = TONES[tone];
  return (
    <View
      style={[
        s.avatar,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: t.bg },
      ]}
    >
      <Icon name={name} size={size * 0.5} color={t.fg} />
    </View>
  );
}

export type Tone = 'primary' | 'ok' | 'warn' | 'danger' | 'neutral';
const TONES: Record<Tone, { bg: string; fg: string }> = {
  primary: { bg: theme.color.paper, fg: theme.color.ink },
  ok: { bg: theme.color.successBg, fg: theme.color.success },
  warn: { bg: theme.color.warningBg, fg: theme.color.warning },
  danger: { bg: theme.color.dangerBg, fg: theme.color.danger },
  neutral: { bg: theme.color.sunken, fg: theme.color.textSoft },
};

/** A status in words, tinted. */
export function Badge({
  label,
  tone = 'neutral',
  icon,
}: {
  label: string;
  tone?: Tone;
  icon?: string;
}) {
  const t = TONES[tone];
  return (
    <View style={[s.badge, { backgroundColor: t.bg }]}>
      {icon ? <Icon name={icon} size={14} color={t.fg} /> : null}
      <Text style={[s.badgeText, { color: t.fg }]}>{label}</Text>
    </View>
  );
}

export function Notice({
  text,
  tone = 'warn',
  icon = 'information-outline',
}: {
  text: string;
  tone?: Tone;
  icon?: string;
}) {
  const t = TONES[tone];
  return (
    <View style={[s.notice, { backgroundColor: t.bg }]}>
      <Icon name={icon} size={20} color={t.fg} />
      <Text style={s.noticeText}>{text}</Text>
    </View>
  );
}

export function SectionHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <View style={s.section}>
      <Text style={s.sectionTitle} accessibilityRole="header">
        {title}
      </Text>
      {action}
    </View>
  );
}

/** Two to four figures side by side in one card. */
export function Stats({ items }: { items: { label: string; value: string; tone?: Tone }[] }) {
  return (
    <View style={[s.card, s.stats]}>
      {items.map((it, i) => (
        <View key={it.label} style={[s.stat, i > 0 && s.statDivider]}>
          <Text
            style={[s.statValue, it.tone && { color: TONES[it.tone].fg }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {it.value}
          </Text>
          <Text style={s.statLabel} numberOfLines={2}>
            {it.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  children,
}: {
  icon: string;
  title: string;
  body?: string;
  children?: ReactNode;
}) {
  return (
    <View style={s.empty}>
      <IconDisc name={icon} size={72} />
      <Text style={s.emptyTitle}>{title}</Text>
      {body ? <Text style={s.emptyBody}>{body}</Text> : null}
      {children ? <View style={s.emptyActions}>{children}</View> : null}
    </View>
  );
}

// ---- forms --------------------------------------------------------------------

/** A text box with its label above and a clear focus edge. */
export function Field({
  label,
  hint,
  right,
  prefix,
  style,
  multiline,
  onFocus,
  onBlur,
  ...props
}: TextInputProps & {
  label?: string;
  hint?: string;
  /** Something at the right edge inside the box, such as a show-PIN button. */
  right?: ReactNode;
  prefix?: string;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      {label ? <Text style={s.fieldLabel}>{label}</Text> : null}
      <View style={[s.field, focused && s.fieldFocus, multiline && { alignItems: 'flex-start' }]}>
        {prefix ? <Text style={s.fieldPrefix}>{prefix}</Text> : null}
        <TextInput
          {...props}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          accessibilityLabel={props.accessibilityLabel ?? label ?? props.placeholder}
          style={[s.fieldInput, multiline && { minHeight: 96, paddingTop: 12 }, style]}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
        />
        {right}
      </View>
      {hint ? <Text style={s.rowDetail}>{hint}</Text> : null}
    </View>
  );
}

// ---- screen furniture ---------------------------------------------------------

/**
 * The fixed top of a screen: the back button and actions, plus a compact title when given.
 * Pages with a large serif title leave it out here and start their scroll with `PageTitle`,
 * so it moves out of the way once the teacher starts working.
 */
export function Header({
  title,
  subtitle,
  onBack,
  right,
}: {
  title?: string;
  subtitle?: string;
  onBack?: () => void;
  right?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  return (
    <View style={{ paddingTop: insets.top + theme.space.sm }}>
      {onBack || right || title ? (
        <View style={s.bar}>
          {onBack ? (
            <CircleBtn icon="arrow-left" label={t('common.back')} onPress={onBack} />
          ) : null}
          <View style={{ flex: 1 }}>
            {title ? (
              <Text style={s.titleCompact} numberOfLines={1} accessibilityRole="header">
                {title}
              </Text>
            ) : null}
            {subtitle ? (
              <Text style={s.titleSub} numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>
          {right ? <View style={s.barRight}>{right}</View> : null}
        </View>
      ) : null}
    </View>
  );
}

export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  const display = useDisplayFont();
  return (
    <View style={{ gap: 2 }}>
      <Text style={[s.titleLarge, display]} numberOfLines={2} accessibilityRole="header">
        {title}
      </Text>
      {subtitle ? <Text style={s.titleSub}>{subtitle}</Text> : null}
    </View>
  );
}

/** A greeting with the opening wash behind it. Home and sign-in only. */
export function Hero({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.hero, { paddingTop: insets.top + theme.space.md }]}>
      <Wash />
      {children}
    </View>
  );
}

/** The bar of main actions docked at the bottom, within thumb reach. */
export function ActionBar({ children, safe = true }: { children: ReactNode; safe?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.actionBar, { paddingBottom: 12 + (safe ? insets.bottom : 0) }]}>
      {children}
    </View>
  );
}

/** Home and Profile, with the camera raised between them like a payment app's scan button. */
export function BottomNav({
  value,
  onChange,
  onScan,
}: {
  value: 'home' | 'profile';
  onChange: (id: 'home' | 'profile') => void;
  onScan: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const item = (id: 'home' | 'profile', label: string, icon: string, iconOn: string) => {
    const on = id === value;
    return (
      <Pressable
        accessibilityRole="tab"
        accessibilityState={{ selected: on }}
        onPress={() => onChange(id)}
        style={s.navItem}
      >
        <View style={s.navIcon}>
          <Icon
            name={on ? iconOn : icon}
            size={26}
            color={on ? theme.color.primary : theme.color.textMuted}
          />
        </View>
        <Text style={[s.navText, on && s.navTextOn]} numberOfLines={1}>
          {label}
        </Text>
      </Pressable>
    );
  };
  return (
    <View style={[s.nav, { paddingBottom: 8 + insets.bottom }]} accessibilityRole="tablist">
      {item('home', t('m.v2.home'), 'home-outline', 'home')}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('m.v2.scan')}
        onPress={onScan}
        style={({ pressed }) => [s.navItem, pressed && { opacity: 0.8 }]}
      >
        <View style={s.navScanRing}>
          <View style={s.navScan}>
            <Icon name="camera-outline" size={28} color={theme.color.onPrimary} />
          </View>
        </View>
        <Text style={[s.navText, s.navTextScan]} numberOfLines={1}>
          {t('m.v2.scan')}
        </Text>
      </Pressable>
      {item('profile', t('m.v2.profile'), 'account-outline', 'account')}
    </View>
  );
}

/** The thick paper line between the parts of a screen. */
export function Band() {
  return <View style={s.band} />;
}

/** List or grid, remembered on this phone. */
export function ViewToggle({
  value,
  onChange,
}: {
  value: 'list' | 'grid';
  onChange: (v: 'list' | 'grid') => void;
}) {
  const { t } = useLang();
  return (
    <View style={s.toggle} accessibilityRole="tablist">
      {(['list', 'grid'] as const).map((v) => {
        const on = v === value;
        return (
          <Pressable
            key={v}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(v)}
            hitSlop={4}
            style={[s.toggleItem, on && s.toggleOn]}
          >
            <Icon
              name={v === 'list' ? 'format-list-bulleted' : 'view-grid-outline'}
              size={18}
              color={theme.color.text}
            />
            <Text style={s.toggleText}>{t(v === 'list' ? 'm.v2.list' : 'm.v2.grid')}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Sheet({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const display = useDisplayFont();
  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Pressable style={s.scrim} onPress={onClose} accessibilityLabel={t('m.close')} />
        <View style={[s.sheet, { paddingBottom: insets.bottom + 12 }]}>
          <View style={s.grabber} />
          <View style={s.sheetHead}>
            <Text style={[s.sheetTitle, display]} accessibilityRole="header">
              {title}
            </Text>
            <CircleBtn icon="close" label={t('m.close')} onPress={onClose} size={40} />
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: 12, paddingBottom: 12 }}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const s = StyleSheet.create({
  btn: {
    minHeight: theme.tapTarget,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space.sm,
  },
  btnSmall: { minHeight: 48, paddingHorizontal: theme.space.md },
  btnOutlineAction: {
    borderWidth: 1.5,
    borderColor: theme.color.primary,
    backgroundColor: theme.color.bg,
  },
  btnOutline: {
    borderWidth: 1,
    borderColor: theme.color.control,
    backgroundColor: theme.color.bg,
  },
  btnText: { fontSize: theme.font.body, fontWeight: '800', textAlign: 'center' },
  circle: { alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent' },
  circleFilled: { backgroundColor: 'transparent' },
  iconBtn: {
    backgroundColor: 'transparent',
    minWidth: 60,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.sm,
    paddingHorizontal: 6,
  },
  iconBtnActive: { backgroundColor: theme.color.paper },
  iconBtnLabel: { fontSize: theme.font.small, color: theme.color.textMuted, marginTop: 2 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.color.control,
    backgroundColor: theme.color.bg,
  },
  chipOn: { backgroundColor: theme.color.text, borderColor: theme.color.text },
  chipText: {
    fontSize: theme.font.support,
    fontWeight: '600',
    color: theme.color.text,
    flexShrink: 1,
  },
  picker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 48,
    maxWidth: '100%',
    paddingLeft: 14,
    paddingRight: 10,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.color.control,
    backgroundColor: theme.color.bg,
  },
  segTrack: {
    backgroundColor: theme.color.bg,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.color.control,
    padding: 2,
  },
  segRow: { flexGrow: 1, gap: 2 },
  segTrackGrid: {},
  segRowGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  segGrid: { flexGrow: 1, flexBasis: '48%', minHeight: 48 },
  // Android draws square corners if a background is added after mount, so start with a clear one.
  seg: {
    backgroundColor: 'transparent',
    flexGrow: 1,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segOn: { backgroundColor: theme.color.paper },
  segText: { fontSize: theme.font.support, fontWeight: '500', color: theme.color.textMuted },
  segTextOn: { color: theme.color.text, fontWeight: '700' },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 60,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.color.border,
  },
  optionOn: { borderColor: theme.color.ink, backgroundColor: theme.color.paper },
  card: {
    backgroundColor: theme.color.bg,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.color.border,
    padding: theme.space.md,
    gap: theme.space.sm,
    overflow: 'hidden',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 68,
    paddingHorizontal: theme.space.md,
    paddingVertical: 10,
  },
  divider: { borderTopWidth: 1, borderTopColor: theme.color.border },
  rowTitle: { fontSize: theme.font.body, fontWeight: '600', color: theme.color.text },
  rowDetail: { fontSize: theme.font.support, color: theme.color.textMuted },
  avatar: {
    backgroundColor: theme.color.avatar,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontWeight: '800', color: theme.color.avatarText },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  badgeText: { fontSize: theme.font.small, fontWeight: '600' },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: theme.radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  noticeText: { flex: 1, fontSize: theme.font.support, color: theme.color.text },
  section: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.sm,
    minHeight: 36,
  },
  sectionTitle: { flex: 1, fontSize: theme.font.title, fontWeight: '700', color: theme.color.text },
  stats: { flexDirection: 'row', gap: 0, paddingHorizontal: 0 },
  stat: { flex: 1, paddingHorizontal: 14, gap: 2 },
  statDivider: { borderLeftWidth: 1, borderLeftColor: theme.color.border },
  statValue: { fontSize: 28, fontWeight: '700', color: theme.color.text },
  statLabel: { fontSize: theme.font.small, color: theme.color.textMuted },
  empty: { alignItems: 'center', gap: 10, paddingVertical: theme.space.xl, paddingHorizontal: 12 },
  emptyTitle: {
    fontSize: theme.font.title,
    fontWeight: '700',
    color: theme.color.text,
    textAlign: 'center',
  },
  emptyBody: { fontSize: theme.font.support, color: theme.color.textMuted, textAlign: 'center' },
  emptyActions: { alignSelf: 'stretch', gap: 10, marginTop: 8 },
  fieldLabel: { fontSize: theme.font.support, fontWeight: '600', color: theme.color.textSoft },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 56,
    paddingHorizontal: 14,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.color.control,
    backgroundColor: theme.color.bg,
  },
  fieldFocus: { borderColor: theme.color.ink, borderWidth: 2, paddingHorizontal: 13 },
  fieldPrefix: { fontSize: theme.font.body, fontWeight: '600', color: theme.color.textSoft },
  fieldInput: {
    flex: 1,
    minHeight: 52,
    padding: 0,
    fontSize: theme.font.body,
    color: theme.color.text,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: theme.gutter,
    minHeight: 56,
    paddingBottom: 6,
  },
  barRight: { flexDirection: 'row', gap: 8 },
  titleLarge: { fontSize: theme.font.hero, fontWeight: '800', color: theme.color.text },
  titleCompact: { fontSize: 20, fontWeight: '800', color: theme.color.text },
  titleSub: { fontSize: theme.font.support, color: theme.color.textMuted },
  hero: {
    paddingHorizontal: theme.gutter,
    paddingBottom: theme.space.lg,
    gap: theme.space.sm,
    backgroundColor: theme.color.bg,
    overflow: 'hidden',
  },
  actionBar: {
    paddingTop: 12,
    paddingHorizontal: theme.gutter,
    gap: 10,
    backgroundColor: theme.color.bg,
    borderTopWidth: 1,
    borderTopColor: theme.color.border,
  },
  nav: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingTop: 6,
    paddingHorizontal: 8,
    backgroundColor: theme.color.bg,
    borderTopWidth: 1,
    borderTopColor: theme.color.border,
  },
  navItem: { flex: 1, alignItems: 'center', gap: 2, minHeight: 52, justifyContent: 'flex-end' },
  navIcon: { height: 30, justifyContent: 'center' },
  navScanRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    marginTop: -28,
    backgroundColor: theme.color.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navScan: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: theme.color.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navText: { fontSize: theme.font.small, fontWeight: '600', color: theme.color.textMuted },
  navTextOn: { color: theme.color.text, fontWeight: '800' },
  navTextScan: { color: theme.color.text, fontWeight: '800' },
  band: { height: 8, backgroundColor: theme.color.paper },
  toggle: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: theme.color.control,
    borderRadius: theme.radius.sm,
    padding: 2,
  },
  toggleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: 'transparent',
  },
  toggleOn: { backgroundColor: theme.color.paper },
  toggleText: { fontSize: theme.font.small, fontWeight: '700' },
  scrim: { flex: 1, backgroundColor: 'rgba(32,31,29,0.55)' },
  sheet: {
    maxHeight: '88%',
    backgroundColor: theme.color.bg,
    borderTopLeftRadius: theme.radius.lg,
    borderTopRightRadius: theme.radius.lg,
    paddingHorizontal: theme.gutter,
    paddingTop: 8,
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.color.sunken,
    marginBottom: 6,
  },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  sheetTitle: { flex: 1, fontSize: 20, fontWeight: '800', color: theme.color.text },
});
