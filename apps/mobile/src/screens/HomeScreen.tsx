import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LANGUAGE_NAMES } from '@progressflow/shared';
import type { Language } from '@progressflow/shared';
import { classLabel, isSaved, sortClasses } from '../domain';
import type { ClassRoom } from '../domain';
import { useAuth } from '../auth';
import { usePrefs } from '../hooks';
import { useLang } from '../lang';
import { useStore } from '../store';
import { theme } from '../theme';
import {
  Band,
  Btn,
  CircleBtn,
  EmptyState,
  Icon,
  ListRow,
  Notice,
  OptionRow,
  Sheet,
  ViewToggle,
} from '../components/ui';
import { Text } from '../components/Type';
import { ArtThumb, latestPage } from '../components/ArtThumb';
import { ClassSheet } from '../components/ClassSheet';

/** Home: the next piece to mark leads, then anything to sort, then the classes. */
export function HomeScreen({
  onOpenClass,
  onOpenSubmission,
  onOpenInbox,
}: {
  onOpenClass: (id: string) => void;
  onOpenSubmission: (id: string) => void;
  onOpenInbox: (classId: string) => void;
}) {
  const { data, loadSample, setPrefs } = useStore();
  const { current } = useAuth();
  const { t, lang, setLang } = useLang();
  const view = usePrefs().classView ?? 'list';
  const [adding, setAdding] = useState(false);
  const [choosingLang, setChoosingLang] = useState(false);
  const [editing, setEditing] = useState<ClassRoom | undefined>();
  const insets = useSafeAreaInsets();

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

  const nextPage = next?.pages[0];

  const classCards = classes.map((c) => {
    const ids = new Set(data.students.filter((st) => st.classId === c.id).map((st) => st.id));
    const work = data.submissions.filter((x) => ids.has(x.studentId));
    const n = waiting.filter((x) => ids.has(x.studentId)).length;
    const status =
      n > 0
        ? { text: t('m.ui.toMarkN', { n }), color: theme.color.warning, done: false }
        : work.some((x) => isSaved(x))
          ? { text: t('m.v2.marked'), color: theme.color.success, done: true }
          : { text: t('m.class.noWork'), color: theme.color.textMuted, done: false };
    return { c, status, uri: latestPage(work)?.uri };
  });

  const statusLine = (x: (typeof classCards)[number]) => (
    <View style={s.status}>
      {x.status.done ? <Icon name="check" size={16} color={x.status.color} /> : null}
      <Text style={[s.statusText, { color: x.status.color }]}>{x.status.text}</Text>
    </View>
  );

  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={{ paddingBottom: theme.space.xl }}>
        <View style={[s.header, { paddingTop: insets.top + theme.space.md }]}>
          <View style={{ flex: 1 }}>
            <Text style={s.hello} accessibilityRole="header">
              {current?.name ? t('m.v2.hello', { name: current.name }) : t('m.home.classes')}
            </Text>
            {current?.school ? <Text style={s.meta}>{current.school}</Text> : null}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${t('common.language')}: ${LANGUAGE_NAMES[lang]}`}
            onPress={() => setChoosingLang(true)}
            style={({ pressed }) => [s.langBtn, pressed && { opacity: 0.7 }]}
          >
            <Icon name="web" size={18} />
            <Text style={s.langText}>{LANGUAGE_NAMES[lang]}</Text>
          </Pressable>
        </View>

        {data.sample ? (
          <View style={s.padded}>
            <Notice text={t('m.home.sampleBanner')} />
          </View>
        ) : null}

        {next && nextStudent && nextClass ? (
          <View style={s.next}>
            <Pressable
              onPress={() => onOpenSubmission(next.id)}
              accessibilityRole="button"
              accessibilityLabel={t('m.ui.nextUp', {
                name: nextStudent.name,
                label: classLabel(nextClass),
              })}
            >
              <ArtThumb height={160} {...(nextPage ? { uri: nextPage.uri } : {})} />
            </Pressable>
            <View>
              <Text style={s.nextTitle}>
                {t('m.ui.nextUp', { name: nextStudent.name, label: classLabel(nextClass) })}
              </Text>
              <Text style={s.nextCount}>
                {waiting.length === 1
                  ? t('m.v2.pieceOne')
                  : t('m.v2.pieces', { n: waiting.length })}
              </Text>
            </View>
            <Btn label={t('m.ui.startMarking')} onPress={() => onOpenSubmission(next.id)} />
          </View>
        ) : data.submissions.length > 0 && toSort.length === 0 ? (
          <ListRow
            leading={<Icon name="check-circle" size={28} color={theme.color.success} />}
            title={t('m.ui.allDone')}
            detail={t('m.ui.allDoneBody')}
          />
        ) : null}

        {toSort.length > 0 && (
          <>
            <Band />
            {toSort.map((x, i) => (
              <Pressable
                key={x.klass.id}
                accessibilityRole="button"
                onPress={() => onOpenInbox(x.klass.id)}
                style={({ pressed }) => [
                  s.sortRow,
                  i > 0 && s.divider,
                  pressed && { backgroundColor: theme.color.surface },
                ]}
              >
                <View style={s.dot} />
                <Text style={s.sortText}>
                  {t(x.n === 1 ? 'm.ui.toSortOne' : 'm.ui.toSort', {
                    n: x.n,
                    label: classLabel(x.klass),
                  })}
                </Text>
                <Text style={s.link}>{t('m.v2.check')}</Text>
              </Pressable>
            ))}
          </>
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
            <Band />
            <View style={s.sectionHead}>
              <Text style={s.sectionTitle} accessibilityRole="header">
                {t('m.home.classes')}
              </Text>
              <ViewToggle value={view} onChange={(v) => setPrefs({ classView: v })} />
            </View>

            {view === 'list' ? (
              <View style={s.padded}>
                {classCards.map((x) => (
                  <Pressable
                    key={x.c.id}
                    accessibilityRole="button"
                    onPress={() => onOpenClass(x.c.id)}
                    onLongPress={() => setEditing(x.c)}
                    style={({ pressed }) => [s.classRow, pressed && { opacity: 0.7 }]}
                  >
                    <ArtThumb
                      width={72}
                      height={56}
                      fit="cover"
                      placeholder={classLabel(x.c)}
                      {...(x.uri ? { uri: x.uri } : {})}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={s.classTitle}>
                        {t('common.class', { label: classLabel(x.c) })}
                      </Text>
                      <Text style={s.meta} numberOfLines={1}>
                        {x.c.assignment}
                      </Text>
                      {statusLine(x)}
                    </View>
                    <CircleBtn
                      plain
                      size={40}
                      icon="dots-vertical"
                      color={theme.color.textMuted}
                      label={t('m.home.editClass', { label: classLabel(x.c) })}
                      onPress={() => setEditing(x.c)}
                    />
                  </Pressable>
                ))}
              </View>
            ) : (
              <View style={s.grid}>
                {classCards.map((x) => (
                  <Pressable
                    key={x.c.id}
                    accessibilityRole="button"
                    onPress={() => onOpenClass(x.c.id)}
                    onLongPress={() => setEditing(x.c)}
                    style={({ pressed }) => [s.tile, pressed && { opacity: 0.7 }]}
                  >
                    <ArtThumb
                      height={108}
                      fit="cover"
                      placeholder={classLabel(x.c)}
                      {...(x.uri ? { uri: x.uri } : {})}
                    />
                    <Text style={s.classTitle}>
                      {t('common.class', { label: classLabel(x.c) })}
                    </Text>
                    {statusLine(x)}
                  </Pressable>
                ))}
              </View>
            )}

            <View style={[s.padded, { marginTop: theme.space.md }]}>
              <Btn
                kind="outline"
                icon="plus"
                label={t('m.home.addClass')}
                onPress={() => setAdding(true)}
              />
            </View>
          </>
        )}
      </ScrollView>

      <Sheet
        visible={choosingLang}
        onClose={() => setChoosingLang(false)}
        title={t('m.home.appLang')}
      >
        {(Object.keys(LANGUAGE_NAMES) as Language[]).map((id) => (
          <OptionRow
            key={id}
            label={LANGUAGE_NAMES[id]}
            selected={lang === id}
            onPress={() => {
              setLang(id);
              setChoosingLang(false);
            }}
          />
        ))}
      </Sheet>
      <ClassSheet visible={adding} onClose={() => setAdding(false)} />
      <ClassSheet visible={!!editing} editing={editing} onClose={() => setEditing(undefined)} />
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.canvas },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: theme.gutter,
    paddingBottom: theme.space.md,
  },
  hello: { fontSize: theme.font.display, fontWeight: '800', letterSpacing: -0.3 },
  meta: { fontSize: theme.font.small, color: theme.color.textMuted },
  langBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.color.control,
  },
  langText: { fontSize: theme.font.small, fontWeight: '700' },
  padded: { paddingHorizontal: theme.gutter },
  next: { paddingHorizontal: theme.gutter, paddingTop: 4, paddingBottom: 20, gap: 12 },
  nextTitle: { fontSize: 17, fontWeight: '800' },
  nextCount: { fontSize: theme.font.support, color: theme.color.textMuted },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    paddingHorizontal: theme.gutter,
    paddingVertical: 10,
  },
  divider: { borderTopWidth: 1, borderTopColor: theme.color.border },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: theme.color.dot },
  sortText: { flex: 1, fontSize: theme.font.body, fontWeight: '700' },
  link: { fontSize: theme.font.support, fontWeight: '800', color: theme.color.primary },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: theme.gutter,
    paddingTop: 12,
    paddingBottom: 6,
  },
  sectionTitle: { flex: 1, fontSize: theme.font.title, fontWeight: '800' },
  classRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 84,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.color.border,
  },
  classTitle: { fontSize: 17, fontWeight: '800' },
  status: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statusText: { fontSize: theme.font.small, fontWeight: '700' },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 16,
    paddingHorizontal: theme.gutter,
    paddingTop: 6,
  },
  tile: { width: '48%', gap: 3 },
});
