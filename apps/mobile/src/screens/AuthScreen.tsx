import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Language } from '@progressflow/shared';
import { MOBILE_RE, PIN_RE, useAuth, weakPin } from '../auth';
import type { Teacher } from '../auth';
import { useLang } from '../lang';
import { theme } from '../theme';
import { Avatar, Btn, Card, CircleBtn, Field, Icon, ListRow, Segmented } from '../components/ui';
import { Text } from '../components/Type';
import { BrandMark } from '../components/BrandMark';
import { OtpStep } from '../components/OtpStep';
import { Wash } from '../components/Wash';
import { useDisplayFont } from '../fonts';

const LANGS: { code: Language; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'te', label: 'తెలుగు' },
];

type Mode = 'pick' | 'pin' | 'register' | 'verify' | 'reset' | 'newpin';

/** Sign in (pick a teacher, enter PIN) or create a local teacher account. */
export function AuthScreen() {
  const { accounts, login, register, resetPin, removeAccount } = useAuth();
  const { t, lang, setLang } = useLang();
  const insets = useSafeAreaInsets();
  const display = useDisplayFont();
  const [mode, setMode] = useState<Mode>(accounts.length ? 'pick' : 'register');
  const [who, setWho] = useState<Teacher | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // login
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);

  // register
  const [name, setName] = useState('');
  const [school, setSchool] = useState('');
  const [mobile, setMobile] = useState('');
  const [language, setLanguage] = useState<Language>('en');
  const [pin1, setPin1] = useState('');
  const [pin2, setPin2] = useState('');
  const [agree, setAgree] = useState(false);

  const go = (m: Mode) => {
    setMode(m);
    setError('');
    setPin('');
  };

  async function signIn() {
    if (!who) return;
    setBusy(true);
    const r = await login(who.id, pin);
    setBusy(false);
    if (!r.ok) {
      setError(t(r.key, { n: r.n ?? 0 }));
      setPin('');
    }
  }

  async function create() {
    const m = mobile.replace(/\s/g, '');
    const problem =
      name.trim().length < 2
        ? t('login.err.name')
        : school.trim().length < 2
          ? t('login.err.school')
          : !MOBILE_RE.test(m)
            ? t('login.err.mobile')
            : accounts.some((a) => a.phone === `+91${m}`)
              ? t('m.auth.errDup')
              : !PIN_RE.test(pin1)
                ? t('m.auth.errPinFmt')
                : weakPin(pin1)
                  ? t('m.auth.errPinWeak')
                  : pin1 !== pin2
                    ? t('m.auth.errPinMatch')
                    : !agree
                      ? t('m.auth.errAgree')
                      : '';
    setError(problem);
    if (problem) return;
    go('verify');
  }

  /** `verified`: the code was entered; false when the teacher skipped it (offline start). */
  async function finishRegister(verified: boolean) {
    setBusy(true);
    try {
      await register({
        name,
        school,
        mobile: mobile.replace(/\s/g, ''),
        language,
        pin: pin1,
        verified,
      });
    } catch {
      setError(t('m.auth.errFail'));
      setBusy(false);
      go('register');
    }
  }

  async function saveNewPin() {
    if (!who) return;
    const problem = !PIN_RE.test(pin1)
      ? t('m.auth.errPinFmt')
      : weakPin(pin1)
        ? t('m.auth.errPinWeak')
        : pin1 !== pin2
          ? t('m.auth.errPinMatch')
          : '';
    setError(problem);
    if (problem) return;
    setBusy(true);
    try {
      await resetPin(who.id, pin1);
    } catch {
      setError(t('m.auth.errFail'));
      setBusy(false);
    }
  }

  function erase() {
    if (!who) return;
    Alert.alert(t('m.auth.forgotTitle'), t('m.auth.forgotBody', { name: who.name }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('m.auth.erase'),
        style: 'destructive',
        onPress: () => {
          void removeAccount(who.id).then(() => go(accounts.length > 1 ? 'pick' : 'register'));
        },
      },
    ]);
  }

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={s.wash}>
        <Wash />
      </View>
      <ScrollView
        contentContainerStyle={[
          s.content,
          {
            paddingTop: insets.top + theme.space.xl,
            paddingBottom: insets.bottom + theme.space.xl,
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={s.top}>
          <View style={s.brand}>
            <BrandMark size={22} />
            <Text style={s.brandName}>ProgressFlow</Text>
          </View>
          <Segmented
            options={LANGS.map((l) => ({ id: l.code, label: l.label }))}
            value={lang}
            onChange={setLang}
          />
          <View style={{ gap: 6, marginTop: theme.space.md }}>
            <Text style={[s.title, display]} accessibilityRole="header">
              {mode === 'pick'
                ? t('m.auth.who')
                : mode === 'register' || mode === 'verify'
                  ? t('m.auth.createTitle')
                  : mode === 'reset' && who
                    ? t('m.otp.resetTitle', { name: who.name })
                    : mode === 'newpin'
                      ? t('m.otp.newPinTitle')
                      : (who?.name ?? 'ProgressFlow')}
            </Text>
            <Text style={s.tag}>{mode === 'pin' && who ? who.school : t('m.auth.tagline')}</Text>
          </View>
        </View>

        {mode === 'pick' && (
          <View style={s.form}>
            <Card flush>
              {accounts.map((a, i) => (
                <ListRow
                  key={a.id}
                  divider={i > 0}
                  leading={<Avatar name={a.name} />}
                  title={a.name}
                  detail={a.school}
                  chevron
                  label={t('m.auth.signInAs', { name: a.name })}
                  onPress={() => {
                    setWho(a);
                    go('pin');
                  }}
                />
              ))}
            </Card>
            <Btn
              label={t('m.auth.createNew')}
              icon="account-plus-outline"
              kind="outline"
              onPress={() => go('register')}
            />
          </View>
        )}

        {mode === 'pin' && who && (
          <View style={s.form}>
            <Field
              label={t('m.auth.pin')}
              value={pin}
              onChangeText={(v) => {
                setPin(v.replace(/\D/g, ''));
                setError('');
              }}
              secureTextEntry={!showPin}
              keyboardType="number-pad"
              maxLength={6}
              autoFocus
              placeholder={t('m.auth.pinPh')}
              onSubmitEditing={() => void signIn()}
              right={
                <CircleBtn
                  plain
                  size={40}
                  icon={showPin ? 'eye-off-outline' : 'eye-outline'}
                  label={showPin ? t('m.auth.hidePin') : t('m.auth.showPin')}
                  onPress={() => setShowPin((v) => !v)}
                />
              }
            />
            {error ? <Text style={s.error}>{error}</Text> : null}
            <Btn
              label={t('login.tab.signIn')}
              icon="login"
              onPress={() => void signIn()}
              disabled={busy || !PIN_RE.test(pin)}
            />
            <Pressable
              onPress={() => {
                setPin1('');
                setPin2('');
                go('reset');
              }}
              hitSlop={8}
            >
              <Text style={s.link}>{t('m.auth.forgot')}</Text>
            </Pressable>
            <Pressable onPress={() => go('pick')} hitSlop={8}>
              <Text style={s.link}>{t('m.auth.notYou')}</Text>
            </Pressable>
          </View>
        )}

        {mode === 'register' && (
          <View style={s.form}>
            <Entry
              label={t('login.name')}
              value={name}
              onChange={setName}
              placeholder={t('m.auth.namePh')}
              cap="words"
            />
            <Entry
              label={t('login.school')}
              value={school}
              onChange={setSchool}
              placeholder={t('m.auth.schoolPh')}
              cap="words"
            />
            <Field
              label={t('login.mobile')}
              prefix="+91"
              value={mobile}
              onChangeText={(v) => setMobile(v.replace(/\D/g, '').slice(0, 10))}
              keyboardType="number-pad"
              maxLength={10}
              placeholder={t('m.auth.mobilePh')}
            />
            <Text style={s.label}>{t('login.voiceLang')}</Text>
            <Segmented
              options={LANGS.map((l) => ({ id: l.code, label: l.label }))}
              value={language}
              onChange={(code) => {
                setLanguage(code);
                setLang(code);
              }}
            />
            <Text style={s.hint}>{t('m.auth.langHint')}</Text>
            <Entry
              label={t('m.auth.createPin')}
              value={pin1}
              onChange={(t) => setPin1(t.replace(/\D/g, ''))}
              secure
              max={6}
              numeric
            />
            <Entry
              label={t('m.auth.confirmPin')}
              value={pin2}
              onChange={(t) => setPin2(t.replace(/\D/g, ''))}
              secure
              max={6}
              numeric
            />
            <Pressable
              style={s.agree}
              onPress={() => setAgree((v) => !v)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: agree }}
            >
              <Icon
                name={agree ? 'checkbox-marked' : 'checkbox-blank-outline'}
                color={theme.color.primary}
                size={26}
              />
              <Text style={s.agreeText}>{t('m.auth.agree')}</Text>
            </Pressable>
            <Text style={s.hint}>{t('m.auth.note')}</Text>
            {error ? <Text style={s.error}>{error}</Text> : null}
            <Btn
              label={t('login.tab.create')}
              icon="check"
              onPress={() => void create()}
              disabled={busy}
            />
            {accounts.length > 0 && (
              <Pressable onPress={() => go('pick')} hitSlop={8}>
                <Text style={s.link}>{t('m.auth.have')}</Text>
              </Pressable>
            )}
          </View>
        )}

        {mode === 'verify' && (
          <View style={s.form}>
            <OtpStep
              phone={`+91${mobile.replace(/\s/g, '')}`}
              onVerified={() => void finishRegister(true)}
              onSkip={() => void finishRegister(false)}
              onBack={() => go('register')}
            />
          </View>
        )}

        {mode === 'reset' && who && (
          <View style={s.form}>
            <OtpStep phone={who.phone} onVerified={() => go('newpin')} onBack={() => go('pin')} />
            <Pressable onPress={erase} hitSlop={8}>
              <Text style={[s.link, { color: theme.color.danger }]}>{t('m.otp.noPhone')}</Text>
            </Pressable>
          </View>
        )}

        {mode === 'newpin' && who && (
          <View style={s.form}>
            <Entry
              label={t('m.auth.createPin')}
              value={pin1}
              onChange={(v) => setPin1(v.replace(/\D/g, ''))}
              secure
              max={6}
              numeric
            />
            <Entry
              label={t('m.auth.confirmPin')}
              value={pin2}
              onChange={(v) => setPin2(v.replace(/\D/g, ''))}
              secure
              max={6}
              numeric
            />
            {error ? <Text style={s.error}>{error}</Text> : null}
            <Btn
              label={t('m.otp.savePin')}
              icon="check"
              onPress={() => void saveNewPin()}
              disabled={busy}
            />
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** A short form field for names and PINs. */
function Entry({
  label,
  value,
  onChange,
  placeholder,
  cap,
  secure,
  numeric,
  max,
}: {
  label: string;
  value: string;
  onChange: (t: string) => void;
  placeholder?: string;
  cap?: 'words';
  secure?: boolean;
  numeric?: boolean;
  max?: number;
}) {
  return (
    <Field
      label={label}
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      autoCapitalize={cap ?? 'none'}
      secureTextEntry={secure}
      keyboardType={numeric ? 'number-pad' : 'default'}
      maxLength={max}
    />
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.bg },
  content: { paddingHorizontal: theme.gutter, gap: theme.space.lg },
  wash: { position: 'absolute', top: 0, left: 0, right: 0, height: 300 },
  top: { gap: theme.space.md },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandName: { fontSize: 18, fontWeight: '700' },
  title: { fontSize: theme.font.hero, lineHeight: 44, color: theme.color.text },
  tag: { fontSize: theme.font.body, color: theme.color.textSoft },
  form: { gap: theme.space.md },
  label: { fontSize: theme.font.support, fontWeight: '600', color: theme.color.textSoft },
  hint: { fontSize: theme.font.support, color: theme.color.textMuted },
  error: { color: theme.color.danger, fontWeight: '600' },
  link: {
    color: theme.color.primary,
    fontWeight: '700',
    textAlign: 'center',
    paddingVertical: 12,
  },
  agree: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', minHeight: 48 },
  agreeText: { flex: 1, fontSize: theme.font.support },
});
