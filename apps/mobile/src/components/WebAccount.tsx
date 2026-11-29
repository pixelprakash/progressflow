import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Constants from 'expo-constants';
import { useAuth } from '../auth';
import { LANGUAGE_LOCALES } from '@progressflow/shared';
import type { TKey } from '@progressflow/shared';
import { useLang } from '../lang';
import { useSync } from '../sync';
import { theme } from '../theme';
import { Btn, Card, Field, IconDisc, Segmented } from './ui';
import { Text } from './Type';

const DEFAULT_URL =
  (Constants.expoConfig?.extra as { apiBaseUrl?: string } | undefined)?.apiBaseUrl ??
  'http://localhost:4000';

const STATUS_KEY: Record<string, TKey> = {
  idle: 'm.web.idle',
  syncing: 'm.web.syncing',
  offline: 'm.web.offline',
  signin: 'm.web.signin',
  error: 'm.web.error',
};

/** Messages from the sync code are either dictionary keys (ours) or plain text (from the server). */
const KEYED = /^(m|login)\.[\w.]+$/;

/** Link this phone to the teacher's web account so classes and scans appear on a laptop. */
export function WebAccount() {
  const { current } = useAuth();
  const sync = useSync();
  const { t, lang } = useLang();
  const say = (m: string) => (KEYED.test(m) ? t(m as TKey) : m);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [url, setUrl] = useState(DEFAULT_URL);
  const [mobile, setMobile] = useState(current?.phone.replace('+91', '') ?? '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function connect() {
    setBusy(true);
    setError('');
    const err = await sync.link({ serverUrl: url, mode, mobile, password });
    setBusy(false);
    if (err) setError(err);
    else {
      setPassword('');
      void sync.syncNow();
    }
  }

  if (sync.linked) {
    return (
      <Card>
        <View style={s.head}>
          <IconDisc name="laptop" size={40} />
          <Text style={s.title}>{t('m.web.title')}</Text>
        </View>
        <View>
          <Text style={s.line}>{t('m.ui.signedInAs', { name: sync.accountName ?? '' })}</Text>
          <Text style={s.hint}>{(sync.serverUrl ?? '').replace(/^https?:\/\//, '')}</Text>
        </View>
        <Text
          style={[
            s.line,
            (sync.status === 'error' || sync.status === 'signin') && { color: theme.color.danger },
          ]}
        >
          {STATUS_KEY[sync.status] ? t(STATUS_KEY[sync.status]!) : ''}
          {sync.pending > 0 && sync.status !== 'syncing'
            ? ` · ${t('m.web.pending', { n: sync.pending })}`
            : ''}
        </Text>
        {sync.message ? <Text style={s.hint}>{say(sync.message)}</Text> : null}
        {sync.lastSyncAt ? (
          <Text style={s.hint}>
            {t('m.web.last', {
              t: new Date(sync.lastSyncAt).toLocaleString(LANGUAGE_LOCALES[lang], {
                day: 'numeric',
                month: 'short',
                hour: 'numeric',
                minute: '2-digit',
              }),
            })}
          </Text>
        ) : null}
        <Btn
          label={t('m.web.syncNow')}
          icon="sync"
          onPress={() => void sync.syncNow()}
          disabled={sync.status === 'syncing'}
        />
        <Btn label={t('m.web.unlink')} kind="ghost" onPress={() => void sync.unlink()} />
      </Card>
    );
  }

  return (
    <Card>
      <View style={s.head}>
        <IconDisc name="laptop" size={40} />
        <Text style={s.title}>{t('m.web.title')}</Text>
      </View>
      <Text style={s.hint}>{t('m.web.intro')}</Text>
      <Segmented
        options={[
          { id: 'login', label: t('m.web.have') },
          { id: 'register', label: t('m.web.createOne') },
        ]}
        value={mode}
        onChange={setMode}
      />
      <Field
        label={t('m.web.server')}
        value={url}
        onChangeText={setUrl}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />
      <Field
        label={t('login.mobile')}
        prefix="+91"
        value={mobile}
        onChangeText={(v) => setMobile(v.replace(/\D/g, '').slice(0, 10))}
        keyboardType="number-pad"
        placeholder={t('m.auth.mobilePh')}
      />
      <Field
        label={mode === 'register' ? t('m.web.pwNew') : t('m.web.pw')}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />
      {error ? <Text style={s.error}>{say(error)}</Text> : null}
      <Btn
        label={mode === 'register' ? t('m.web.createLink') : t('m.web.signLink')}
        icon="link-variant"
        onPress={() => void connect()}
        disabled={busy}
      />
    </Card>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { flex: 1, fontSize: theme.font.body, fontWeight: '700' },
  line: { fontSize: theme.font.body },
  hint: { fontSize: theme.font.support, color: theme.color.textMuted },
  error: { color: theme.color.danger, fontWeight: '600' },
});
