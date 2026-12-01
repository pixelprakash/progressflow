import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { classLabel } from '../domain';
import { useLang } from '../lang';
import { useStore } from '../store';
import { theme } from '../theme';
import { Icon } from '../components/ui';
import { Text } from '../components/Type';
import { ExportSheet, useReportEnv } from '../components/ExportSheet';
import { classReport } from '../reports/model';

/**
 * The whole screen turns green once nothing in the class is left to mark, the way a payment
 * app confirms that money has gone. It appears after the last Save, never before it.
 */
export function DoneScreen({ classId, onHome }: { classId: string; onHome: () => void }) {
  const { data } = useStore();
  const { t } = useLang();
  const insets = useSafeAreaInsets();
  const makeEnv = useReportEnv();
  const [exporting, setExporting] = useState(false);
  const klass = data.classes.find((c) => c.id === classId);

  return (
    <View style={[s.root, { paddingTop: insets.top, paddingBottom: insets.bottom + 12 }]}>
      <StatusBar style="light" />
      <View style={s.middle} accessibilityLiveRegion="polite">
        <View style={s.ring}>
          <View style={s.disc}>
            <Icon name="check-bold" size={36} color={theme.color.level} />
          </View>
        </View>
        <Text style={s.title} accessibilityRole="header">
          {t('m.v2.doneTitle', { label: klass ? classLabel(klass) : '' })}
        </Text>
        <Text style={s.body}>{t('m.v2.doneBody')}</Text>
      </View>

      {klass ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => setExporting(true)}
          style={({ pressed }) => [s.primary, pressed && { opacity: 0.85 }]}
        >
          <Icon name="export-variant" size={20} color={theme.color.level} />
          <Text style={s.primaryText}>{t('m.v2.shareClass')}</Text>
        </Pressable>
      ) : null}
      <Pressable
        accessibilityRole="button"
        onPress={onHome}
        style={({ pressed }) => [s.secondary, pressed && { opacity: 0.7 }]}
      >
        <Text style={s.secondaryText}>{t('m.v2.goHome')}</Text>
      </Pressable>

      {klass ? (
        <ExportSheet
          visible={exporting}
          onClose={() => setExporting(false)}
          title={t('rep.exportClass')}
          build={() => classReport(data, klass, makeEnv())}
        />
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.level, paddingHorizontal: 24 },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  ring: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 2,
    borderColor: theme.color.levelSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  disc: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: theme.color.levelSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 24, fontWeight: '800', color: theme.color.onPrimary, textAlign: 'center' },
  body: { fontSize: theme.font.body, color: theme.color.levelSoft, textAlign: 'center' },
  primary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: theme.tapTarget,
    borderRadius: theme.radius.md,
    backgroundColor: theme.color.bg,
  },
  primaryText: { fontSize: theme.font.body, fontWeight: '800', color: theme.color.level },
  secondary: { alignItems: 'center', justifyContent: 'center', minHeight: 52, marginTop: 6 },
  secondaryText: { fontSize: theme.font.body, fontWeight: '700', color: theme.color.onPrimary },
});
