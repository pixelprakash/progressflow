import { useState } from 'react';
import { usePrefs } from '../hooks';
import { useStore } from '../store';
import { ScrollView, StyleSheet, View } from 'react-native';
import { LANGUAGE_NAMES } from '@progressflow/shared';
import type { Language } from '@progressflow/shared';
import { useAuth } from '../auth';
import { useLang } from '../lang';
import { theme } from '../theme';
import {
  Avatar,
  Badge,
  Btn,
  Card,
  Header,
  IconDisc,
  ListRow,
  OptionRow,
  PageTitle,
  Segmented,
  Sheet,
} from '../components/ui';
import { Text } from '../components/Type';
import { WebAccount } from '../components/WebAccount';
import { OtpStep } from '../components/OtpStep';

/** The teacher's profile, app language, web account and sign-out. */
export function AccountScreen({ onOpenRubric }: { onOpenRubric: () => void }) {
  const { current, logout, markVerified } = useAuth();
  const { setPrefs } = useStore();
  const prefs = usePrefs();
  const [capture, setCapture] = useState(false);
  const { t, lang, setLang } = useLang();
  const [verifying, setVerifying] = useState(false);

  return (
    <View style={s.root}>
      <Header />
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <PageTitle title={t('m.home.yourAccount')} />
        {current && (
          <Card>
            <View style={s.profile}>
              <Avatar name={current.name} size={56} />
              <View style={{ flex: 1 }}>
                <Text style={s.name}>{current.name}</Text>
                <Text style={s.meta}>{current.school}</Text>
                <Text style={s.meta}>{current.phone}</Text>
              </View>
            </View>
            {current.phoneVerified ? (
              <Badge tone="ok" icon="check" label={t('m.otp.verified')} />
            ) : (
              <Btn
                small
                label={t('m.otp.verifyNow')}
                icon="cellphone-check"
                kind="outline"
                onPress={() => setVerifying(true)}
              />
            )}
          </Card>
        )}

        <Card flush>
          <ListRow
            leading={<IconDisc name="clipboard-text-outline" />}
            title={t('m.home.rubric')}
            detail={t('m.v2.rubricHint')}
            chevron
            onPress={onOpenRubric}
          />
          <ListRow
            divider
            leading={<IconDisc name="camera-outline" />}
            title={t('m.ui.captureOptions')}
            detail={t('m.v2.captureHint')}
            chevron
            onPress={() => setCapture(true)}
          />
        </Card>

        <Card>
          <Text style={s.cardTitle}>{t('m.home.appLang')}</Text>
          <Segmented
            options={(Object.keys(LANGUAGE_NAMES) as Language[]).map((id) => ({
              id,
              label: LANGUAGE_NAMES[id],
            }))}
            value={lang}
            onChange={setLang}
          />
        </Card>

        <WebAccount />

        <Text style={[s.meta, { textAlign: 'center' }]}>{t('m.home.autoLock')}</Text>
        <Btn label={t('m.home.logout')} icon="logout" kind="outline" onPress={logout} />
      </ScrollView>

      <Sheet visible={capture} onClose={() => setCapture(false)} title={t('m.ui.captureOptions')}>
        {(['original', 'scan'] as const).map((mode) => (
          <OptionRow
            key={mode}
            icon={mode === 'scan' ? 'scanner' : 'image-outline'}
            label={t(mode === 'scan' ? 'm.cap.modeScan' : 'm.cap.modeOriginal')}
            detail={t(mode === 'scan' ? 'm.cap.modeScanHint' : 'm.cap.modeOriginalHint')}
            selected={prefs.captureMode === mode}
            onPress={() => {
              setPrefs({ captureMode: mode });
              setCapture(false);
            }}
          />
        ))}
      </Sheet>

      <Sheet visible={verifying} onClose={() => setVerifying(false)} title={t('m.otp.title')}>
        {current && verifying && (
          <OtpStep
            phone={current.phone}
            onVerified={() => {
              void markVerified(current.id);
              setVerifying(false);
            }}
            onBack={() => setVerifying(false)}
            backLabel={t('common.cancel')}
          />
        )}
      </Sheet>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.canvas },
  content: { padding: theme.gutter, gap: 12, paddingBottom: theme.space.xl },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  name: { fontSize: theme.font.title, fontWeight: '700' },
  meta: { fontSize: theme.font.support, color: theme.color.textMuted },
  cardTitle: { fontSize: theme.font.body, fontWeight: '700' },
});
