import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { classLabel, isSaved, sortClasses } from '../domain';
import type { ClassRoom } from '../domain';
import { useAuth } from '../auth';
import { useDisplayFont } from '../fonts';
import { useLang } from '../lang';
import { useStore } from '../store';
import { theme } from '../theme';
import {
  Badge,
  Btn,
  Card,
  CircleBtn,
  EmptyState,
  Hero,
  Icon,
  IconDisc,
  ListRow,
  Notice,
  SectionHeader,
} from '../components/ui';
import { Text } from '../components/Type';
import { BrandMark } from '../components/BrandMark';
import { ClassSheet } from '../components/ClassSheet';

/** Home: what needs the teacher first, then their classes. */
export function HomeScreen({
  onOpenClass,
  onOpenSubmission,
  onOpenInbox,
}: {
  onOpenClass: (id: string) => void;
  onOpenSubmission: (id: string) => void;
  onOpenInbox: (classId: string) => void;
}) {
  const { data, loadSample } = useStore();
  const { current } = useAuth();
  const { t } = useLang();
  const display = useDisplayFont();
  const [adding, setAdding] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const insets = useSafeAreaInsets();
  const [editing, setEditing] = useState<ClassRoom | undefined>();

  const classes = sortClasses(data.classes);
  const classOrder = new Map(classes.map((c, i) => [c.id, i]));
  const studentById = new Map(data.students.map((st) => [st.id, st]));

  // Every piece still to be marked, in the order a teacher would work through them.
  const waiting = data.submissions
    .filter((x) => x.pages.length > 0 && !isSaved(x) && studentById.has(x.studentId))
    .sort((a, b) => {
      const x = studentById.get(a.studentId)!;
      const y = studentById.get(b.studentId)!;
      return (
        (classOrder.get(x.classId) ?? 0) - (classOrder.get(y.classId) ?? 0) ||
        (parseInt(x.rollNo, 10) || 0) - (parseInt(y.rollNo, 10) || 0) ||
        a.createdAt.localeCompare(b.createdAt)
      );
    });
  const next = waiting[0];
  const nextStudent = next ? studentById.get(next.studentId) : undefined;
  const nextClass = classes.find((c) => c.id === nextStudent?.classId);

  const toSort = classes
    .map((c) => ({ klass: c, n: (data.inbox ?? []).filter((i) => i.classId === c.id).length }))
    .filter((x) => x.n > 0);

  const hour = new Date().getHours();
  const greeting = t(hour < 12 ? 'm.ui.morning' : hour < 17 ? 'm.ui.afternoon' : 'm.ui.evening');

  return (
    <View style={s.root}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: theme.space.xl }}
        scrollEventThrottle={32}
        onScroll={(e) => setScrolled(e.nativeEvent.contentOffset.y > 12)}
      >
        <Hero>
          <View style={s.brand}>
            <BrandMark size={20} />
            <Text style={s.brandName}>ProgressFlow</Text>
          </View>
          <View>
            <Text style={s.greeting}>{greeting}</Text>
            <Text style={[s.name, display]} numberOfLines={2} accessibilityRole="header">
              {current?.name ?? t('m.home.classes')}
            </Text>
            {current?.school ? <Text style={s.school}>{current.school}</Text> : null}
          </View>
        </Hero>

        <View style={s.content}>
          {data.sample ? <Notice text={t('m.home.sampleBanner')} /> : null}

          {next && nextStudent && nextClass ? (
            <View style={s.focus}>
              <View style={s.focusHead}>
                <Text style={s.focusCount}>{waiting.length}</Text>
                <Text style={s.focusTitle}>
                  {t(waiting.length === 1 ? 'm.ui.pieceWaiting' : 'm.ui.piecesToMark')}
                </Text>
              </View>
              <Text style={s.focusNext}>
                {t('m.ui.nextUp', { name: nextStudent.name, label: classLabel(nextClass) })}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => onOpenSubmission(next.id)}
                style={({ pressed }) => [s.focusBtn, pressed && { opacity: 0.85 }]}
              >
                <Text style={s.focusBtnText}>{t('m.ui.startMarking')}</Text>
                <Icon name="arrow-right" size={20} color={theme.color.action} />
              </Pressable>
            </View>
          ) : data.submissions.length > 0 && toSort.length === 0 ? (
            <Card flush>
              <ListRow
                leading={<IconDisc name="check" tone="ok" />}
                title={t('m.ui.allDone')}
                detail={t('m.ui.allDoneBody')}
              />
            </Card>
          ) : null}

          {toSort.length > 0 && (
            <Card flush>
              {toSort.map((x, i) => (
                <ListRow
                  key={x.klass.id}
                  divider={i > 0}
                  leading={<IconDisc name="tray-full" />}
                  title={t(x.n === 1 ? 'm.ui.toSortOne' : 'm.ui.toSort', {
                    n: x.n,
                    label: classLabel(x.klass),
                  })}
                  detail={t('m.class.inboxHint')}
                  chevron
                  onPress={() => onOpenInbox(x.klass.id)}
                />
              ))}
            </Card>
          )}

          {classes.length === 0 ? (
            <EmptyState
              icon="school-outline"
              title={t('m.home.noClasses')}
              body={t('m.home.noClassesBody')}
            >
              <Btn label={t('m.home.addClass')} icon="plus" onPress={() => setAdding(true)} />
              <Btn
                label={t('m.home.sample')}
                icon="flask-outline"
                kind="ghost"
                onPress={loadSample}
              />
            </EmptyState>
          ) : (
            <>
              <View style={{ marginTop: theme.space.sm }}>
                <SectionHeader
                  title={t('m.home.classes')}
                  action={
                    <Btn
                      small
                      kind="tonal"
                      icon="plus"
                      label={t('m.home.addClass')}
                      onPress={() => setAdding(true)}
                    />
                  }
                />
              </View>
              <View style={s.grid}>
                {classes.map((c) => {
                  const ids = new Set(
                    data.students.filter((st) => st.classId === c.id).map((st) => st.id),
                  );
                  const n = waiting.filter((x) => ids.has(x.studentId)).length;
                  return (
                    <Pressable
                      key={c.id}
                      style={({ pressed }) => [s.tile, pressed && { opacity: 0.75 }]}
                      onPress={() => onOpenClass(c.id)}
                      onLongPress={() => setEditing(c)}
                      accessibilityRole="button"
                      accessibilityLabel={t('common.class', { label: classLabel(c) })}
                    >
                      <View style={s.tileHead}>
                        <Text style={[s.tileLabel, display]}>{classLabel(c)}</Text>
                        <CircleBtn
                          plain
                          size={36}
                          icon="dots-vertical"
                          color={theme.color.textMuted}
                          label={t('m.home.editClass', { label: classLabel(c) })}
                          onPress={() => setEditing(c)}
                        />
                      </View>
                      <Text style={s.tileWork} numberOfLines={2}>
                        {c.assignment}
                      </Text>
                      <View style={s.tileFoot}>
                        <Text style={s.meta}>
                          {ids.size === 1
                            ? t('m.ui.studentOne')
                            : t('m.home.students', { n: ids.size })}
                        </Text>
                        {n > 0 ? <Badge tone="warn" label={t('m.ui.toMarkN', { n })} /> : null}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}
        </View>
      </ScrollView>

      {scrolled && <View style={[s.statusStrip, { height: insets.top }]} />}

      <ClassSheet visible={adding} onClose={() => setAdding(false)} />
      <ClassSheet visible={!!editing} editing={editing} onClose={() => setEditing(undefined)} />
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.canvas },
  statusStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: theme.color.bg,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: theme.space.md },
  brandName: { fontSize: theme.font.body, fontWeight: '700' },
  greeting: { fontSize: theme.font.body, color: theme.color.textSoft },
  name: { fontSize: theme.font.hero, lineHeight: 44, color: theme.color.text },
  school: { fontSize: theme.font.support, color: theme.color.textSoft },
  content: { padding: theme.gutter, gap: 12 },
  focus: {
    backgroundColor: theme.color.action,
    borderRadius: theme.radius.lg,
    padding: theme.gutter,
    gap: 12,
  },
  focusHead: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  focusCount: { fontSize: 48, lineHeight: 56, fontWeight: '700', color: '#FFFFFF' },
  focusTitle: { flex: 1, fontSize: theme.font.title, fontWeight: '600', color: '#FFFFFF' },
  focusNext: { fontSize: theme.font.support, color: '#D5D9EA' },
  focusBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: theme.tapTarget,
    borderRadius: theme.radius.pill,
    backgroundColor: '#FFFFFF',
  },
  focusBtnText: { fontSize: theme.font.body, fontWeight: '700', color: theme.color.action },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  tile: {
    width: '48.2%',
    minHeight: 148,
    backgroundColor: theme.color.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.color.border,
    padding: 14,
    gap: 4,
  },
  tileHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tileLabel: { fontSize: 32, lineHeight: 42, color: theme.color.text },
  tileWork: { fontSize: theme.font.support, color: theme.color.textSoft },
  tileFoot: { marginTop: 'auto', paddingTop: 8, gap: 6 },
  meta: { fontSize: theme.font.small, color: theme.color.textMuted },
});
