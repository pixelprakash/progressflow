import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './src/auth';
import { LangProvider, useLang } from './src/lang';
import { StoreProvider, useStore } from './src/store';
import { SyncProvider } from './src/sync';
import { scanPages, pickFromGallery } from './src/capture/scan';
import { useIntake, useIntakeFor } from './src/capture/intake';
import { PermissionsGate } from './src/permissions';
import { useLoadFonts } from './src/fonts';
import { usePrefs } from './src/hooks';
import { AuthScreen } from './src/screens/AuthScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { ClassScreen } from './src/screens/ClassScreen';
import { BatchCaptureScreen } from './src/screens/BatchCaptureScreen';
import { InboxScreen } from './src/screens/InboxScreen';
import { RubricScreen } from './src/screens/RubricScreen';
import { AccountScreen } from './src/screens/AccountScreen';
import { BottomNav, ListRow, Sheet } from './src/components/ui';
import { ClassSheet } from './src/components/ClassSheet';
import { classLabel, sortClasses } from './src/domain';
import { DoneScreen } from './src/screens/DoneScreen';
import { EvaluateScreen } from './src/screens/EvaluateScreen';
import { StudentScreen } from './src/screens/StudentScreen';
import { theme } from './src/theme';

type Route =
  | { name: 'home' }
  | { name: 'class'; id: string }
  | { name: 'capture'; classId: string; replaceId?: string }
  | { name: 'inbox'; classId: string }
  | { name: 'evaluate'; id: string }
  | { name: 'student'; id: string }
  | { name: 'rubric' }
  | { name: 'done'; classId: string };

function Root() {
  const { ready, data } = useStore();
  const { t } = useLang();
  const intake = useIntakeFor();
  const prefs = usePrefs();
  const [picking, setPicking] = useState(false);
  const [addingClass, setAddingClass] = useState(false);
  const [stack, setStack] = useState<Route[]>([{ name: 'home' }]);
  const route = stack[stack.length - 1] ?? { name: 'home' };
  const [tab, setTab] = useState<HomeTab>('home');
  const push = (r: Route) => setStack((s) => [...s, r]);
  const pop = () => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s));

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length > 1) {
        pop();
        return true;
      }
      if (tab !== 'home') {
        setTab('home');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [stack.length, route.name, tab]);

  if (!ready)
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={theme.color.primary} />
      </View>
    );

  /** The camera, from anywhere: the phone's own camera or the page scanner, then the inbox. */
  const startScan = (classId: string) => {
    if (prefs.captureMode === 'original') return push({ name: 'capture', classId });
    void scanPages().then(async (uris) => {
      if (uris.length && (await intake(classId, uris))) push({ name: 'inbox', classId });
    });
  };
  const classes = sortClasses(data.classes);
  const onScan = () => {
    const only = classes[0];
    if (!only) return setAddingClass(true);
    if (classes.length === 1) return startScan(only.id);
    setPicking(true);
  };

  switch (route.name) {
    case 'rubric':
      return <RubricScreen onBack={pop} />;
    case 'done':
      return <DoneScreen classId={route.classId} onHome={() => setStack([{ name: 'home' }])} />;
    case 'capture':
      return (
        <BatchCaptureScreen
          classId={route.classId}
          {...(route.replaceId ? { replaceId: route.replaceId } : {})}
          onDone={() => {
            // Straight to the inbox so the papers can be sorted; a retake returns to it too.
            const classId = route.classId;
            setStack((st) => [
              ...st.slice(0, -1).filter((r) => r.name !== 'inbox'),
              { name: 'inbox', classId },
            ]);
          }}
        />
      );
    case 'inbox':
      return (
        <InboxScreen
          classId={route.classId}
          onBack={pop}
          onCapture={(replaceId) =>
            push({ name: 'capture', classId: route.classId, ...(replaceId ? { replaceId } : {}) })
          }
          onFiled={(n) => {
            pop();
            Alert.alert(t('m.inb.filedTitle'), t('m.inb.filedBody', { n }));
          }}
        />
      );
    case 'evaluate':
      return (
        <EvaluateScreen
          key={route.id}
          submissionId={route.id}
          onBack={pop}
          onNext={(id) => setStack((st) => [...st.slice(0, -1), { name: 'evaluate', id }])}
          onStudent={(id) => push({ name: 'student', id })}
          onClassDone={(classId) =>
            setStack((st) => [...st.slice(0, -1), { name: 'done', classId }])
          }
        />
      );
    case 'student':
      return (
        <StudentScreen
          studentId={route.id}
          onBack={pop}
          onOpen={(id) => push({ name: 'evaluate', id })}
        />
      );
    case 'class':
      return <ClassRoute id={route.id} pop={pop} push={push} />;
    default:
      return (
        <View style={{ flex: 1, backgroundColor: theme.color.canvas }}>
          <View style={{ flex: 1 }}>
            {tab === 'profile' ? (
              <AccountScreen onOpenRubric={() => push({ name: 'rubric' })} />
            ) : (
              <HomeScreen
                onOpenClass={(id) => push({ name: 'class', id })}
                onOpenSubmission={(id) => push({ name: 'evaluate', id })}
                onOpenInbox={(classId) => push({ name: 'inbox', classId })}
              />
            )}
          </View>
          <BottomNav value={tab} onChange={setTab} onScan={onScan} />
          <Sheet visible={picking} onClose={() => setPicking(false)} title={t('m.v2.which')}>
            {classes.map((c, i) => (
              <ListRow
                key={c.id}
                divider={i > 0}
                title={t('common.class', { label: classLabel(c) })}
                detail={c.assignment}
                chevron
                onPress={() => {
                  setPicking(false);
                  startScan(c.id);
                }}
              />
            ))}
          </Sheet>
          <ClassSheet visible={addingClass} onClose={() => setAddingClass(false)} />
        </View>
      );
  }
}

type HomeTab = 'home' | 'profile';

/** The class screen with its capture shortcuts: camera, scanner or gallery all end in the inbox. */
function ClassRoute({ id, push, pop }: { id: string; push: (r: Route) => void; pop: () => void }) {
  const intake = useIntake(id);
  const prefs = usePrefs();
  const toInbox = (uris: string[]) => {
    if (uris.length) void intake(uris).then((n) => n && push({ name: 'inbox', classId: id }));
  };
  return (
    <ClassScreen
      classId={id}
      onBack={pop}
      onCapture={() =>
        prefs.captureMode === 'original'
          ? push({ name: 'capture', classId: id })
          : void scanPages().then(toInbox)
      }
      onGallery={() => void pickFromGallery().then(toInbox)}
      onOpenInbox={() => push({ name: 'inbox', classId: id })}
      onOpenSubmission={(sid) => push({ name: 'evaluate', id: sid })}
      onOpenStudent={(sid) => push({ name: 'student', id: sid })}
    />
  );
}

function AuthGate() {
  const { loading, current } = useAuth();
  const { chosen, suggest } = useLang();
  // Until the teacher picks a language, follow the one on their profile.
  useEffect(() => {
    if (current && !chosen) suggest(current.language);
  }, [current, chosen, suggest]);
  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={theme.color.primary} />
      </View>
    );
  }
  if (!current) return <AuthScreen />;
  // key: each teacher gets a fresh store and a fresh navigation stack
  return (
    <StoreProvider key={current.id} dataDir={current.dataDir}>
      <SyncProvider>
        <Root />
      </SyncProvider>
    </StoreProvider>
  );
}

export default function App() {
  const fontsReady = useLoadFonts();
  if (!fontsReady) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <LangProvider>
        <PermissionsGate>
          <AuthProvider>
            <AuthGate />
          </AuthProvider>
        </PermissionsGate>
      </LangProvider>
    </SafeAreaProvider>
  );
}
