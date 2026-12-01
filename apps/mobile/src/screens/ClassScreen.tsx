import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { levelLabel } from '@progressflow/shared';
import type { PerformanceLevel } from '@progressflow/shared';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { classLabel, compositeScore, isSaved } from '../domain';
import { classStats } from '../analytics';
import type { RosterStudent } from '../domain';
import { useKinds, usePrefs, useRubric } from '../hooks';
import { useLang } from '../lang';
import { newId, useStore } from '../store';
import { theme } from '../theme';
import {
  ActionBar,
  Avatar,
  Band,
  Btn,
  CircleBtn,
  EmptyState,
  Field,
  Header,
  Icon,
  Notice,
  OptionRow,
  Sheet,
  ViewToggle,
} from '../components/ui';
import { Text } from '../components/Type';
import { ClassSheet } from '../components/ClassSheet';
import { ArtThumb, latestPage } from '../components/ArtThumb';
import { ExportSheet, useReportEnv } from '../components/ExportSheet';
import { UnreadableFile, parseRosterBase64, planImport } from '../import/roster';
import type { ParsedRoster } from '../import/roster';
import { classReport } from '../reports/model';

const PICK_TYPES = [
  'text/csv',
  'text/comma-separated-values',
  'text/plain',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/octet-stream',
];

export function ClassScreen({
  classId,
  onBack,
  onCapture,
  onGallery,
  onOpenInbox,
  onOpenSubmission,
  onOpenStudent,
}: {
  classId: string;
  onBack: () => void;
  onCapture: () => void;
  onGallery: () => void;
  onOpenInbox: () => void;
  onOpenSubmission: (id: string) => void;
  onOpenStudent: (id: string) => void;
}) {
  const { data, addStudent, addStudents, updateStudent, deleteStudent, setPrefs } = useStore();
  const { t, lang } = useLang();
  const kinds = useKinds();
  const criteria = useRubric();
  const prefs = usePrefs();
  const makeEnv = useReportEnv();
  const klass = data.classes.find((c) => c.id === classId);
  const roster = data.students
    .filter((st) => st.classId === classId)
    .sort((a, b) => (parseInt(a.rollNo, 10) || 0) - (parseInt(b.rollNo, 10) || 0));
  const [editingClass, setEditingClass] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [studentForm, setStudentForm] = useState<{ id?: string } | null>(null);
  const [newName, setNewName] = useState('');
  const [newRoll, setNewRoll] = useState('');
  const [importing, setImporting] = useState<{
    file: string;
    parsed: ParsedRoster;
    plan: ReturnType<typeof planImport>;
  } | null>(null);
  const [options, setOptions] = useState(false);
  const [menu, setMenu] = useState(false);
  const view = prefs.studentView ?? 'list';
  const studentOf = (id: string) => data.students.find((x) => x.id === id);
  const rosterIds = new Set(roster.map((st) => st.id));
  const keys = criteria.map((g) => g.key);
  const toScore = data.submissions
    .filter((s) => rosterIds.has(s.studentId))
    .filter((s) => s.pages.length > 0 && !isSaved(s))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const inbox = (data.inbox ?? []).filter((i) => i.classId === classId);
  const cls = classStats(
    roster.map((st) => st.id),
    data.submissions.filter((x) => rosterIds.has(x.studentId)),
    keys,
  );

  function openStudentForm(st?: RosterStudent) {
    setNewName(st?.name ?? '');
    setNewRoll(
      st?.rollNo ?? String(Math.max(0, ...roster.map((x) => parseInt(x.rollNo, 10) || 0)) + 1),
    );
    setStudentForm({ id: st?.id });
  }

  function saveStudent() {
    const roll = newRoll.trim().replace(/^0+(?=\d)/, '');
    const name = newName.trim();
    if (roster.some((x) => x.rollNo === roll && x.id !== studentForm?.id)) {
      Alert.alert(t('m.class.rollUsed'), t('m.class.rollUsedBody', { n: roll }));
      return;
    }
    if (studentForm?.id) updateStudent(studentForm.id, { name, rollNo: roll });
    else addStudent({ id: newId(), classId, name, rollNo: roll });
    setStudentForm(null);
  }

  function removeStudent() {
    const st = roster.find((x) => x.id === studentForm?.id);
    if (!st) return;
    const work = data.submissions.filter((x) => x.studentId === st.id).length;
    Alert.alert(t('m.class.deleteTitle', { name: st.name }), t('m.class.deleteBody', { n: work }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('m.home.delete'),
        style: 'destructive',
        onPress: () => {
          deleteStudent(st.id);
          setStudentForm(null);
        },
      },
    ]);
  }

  async function pickRoster() {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: PICK_TYPES,
        copyToCacheDirectory: true,
      });
      if (res.canceled) return;
      const file = res.assets[0];
      if (!file) return;
      const b64 = await FileSystem.readAsStringAsync(file.uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      FileSystem.deleteAsync(file.uri, { idempotent: true }).catch(() => {});
      const parsed = await parseRosterBase64(b64, file.name);
      setImporting({
        file: file.name,
        parsed,
        plan: planImport(
          parsed.students,
          roster.map((x) => x.rollNo),
        ),
      });
    } catch (e) {
      const why = e instanceof UnreadableFile ? e.reason : 'unknown';
      Alert.alert(
        t('m.imp.failTitle'),
        why === 'legacy'
          ? t('m.imp.legacy')
          : why === 'empty'
            ? t('m.imp.empty')
            : t('m.imp.unknown'),
      );
    }
  }

  function confirmImport() {
    if (!importing) return;
    addStudents(
      importing.plan.add.map((a) => ({ id: newId(), classId, name: a.name, rollNo: a.rollNo })),
    );
    const n = importing.plan.add.length;
    setImporting(null);
    Alert.alert(t('m.imp.doneTitle'), t('m.imp.doneBody', { n }));
  }

  // Three groups, so a teacher sees what is left without switching views.
  const waitingIds = new Set(toScore.map((x) => x.studentId));
  const workOf = (id: string) => data.submissions.filter((x) => x.studentId === id);
  const marked = roster.filter((st) => !waitingIds.has(st.id) && workOf(st.id).some(isSaved));
  const markedIds = new Set(marked.map((st) => st.id));
  const rest = roster.filter((st) => !waitingIds.has(st.id) && !markedIds.has(st.id));
  const waiting = [...toScore].sort(
    (a, b) =>
      (parseInt(studentOf(a.studentId)?.rollNo ?? '', 10) || 0) -
        (parseInt(studentOf(b.studentId)?.rollNo ?? '', 10) || 0) ||
      a.createdAt.localeCompare(b.createdAt),
  );

  /** The level name of a student's newest saved piece. */
  function latestLevel(id: string): string | null {
    const newest = workOf(id)
      .filter(isSaved)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    const avg = newest ? compositeScore(newest.scores, keys) : null;
    return avg === null ? null : levelLabel(lang, Math.round(avg) as PerformanceLevel);
  }

  const workCount = (n: number) =>
    n === 0
      ? t('m.class.noWork')
      : n === 1
        ? t('m.class.sub1', { n: 1 })
        : t('m.class.subs', { n });

  const studentRow = (st: RosterStudent) => {
    const level = latestLevel(st.id);
    const n = workOf(st.id).length;
    return (
      <Pressable
        key={st.id}
        accessibilityRole="button"
        onPress={() => onOpenStudent(st.id)}
        onLongPress={() => openStudentForm(st)}
        style={({ pressed }) => [s.row, pressed && { opacity: 0.7 }]}
      >
        <Avatar name={st.name} />
        <View style={{ flex: 1 }}>
          <Text style={s.name}>{st.name}</Text>
          <Text style={s.meta}>
            {t('common.roll', { n: st.rollNo })} · {workCount(n)}
          </Text>
        </View>
        {level ? <Text style={s.level}>{level}</Text> : null}
        <CircleBtn
          plain
          size={40}
          icon="dots-vertical"
          color={theme.color.textMuted}
          label={t('m.class.editStudent', { name: st.name })}
          onPress={() => openStudentForm(st)}
        />
      </Pressable>
    );
  };

  const studentTile = (st: RosterStudent) => {
    const page = latestPage(workOf(st.id));
    return (
      <Pressable
        key={st.id}
        accessibilityRole="button"
        onPress={() => onOpenStudent(st.id)}
        onLongPress={() => openStudentForm(st)}
        style={({ pressed }) => [s.tile, pressed && { opacity: 0.7 }]}
      >
        <ArtThumb height={108} {...(page ? { uri: page.uri } : {})} />
        <Text style={s.name} numberOfLines={1}>
          {st.name}
        </Text>
        <Text style={s.meta} numberOfLines={1}>
          {latestLevel(st.id) ?? t('common.roll', { n: st.rollNo })}
        </Text>
      </Pressable>
    );
  };

  const sectionHead = (title: string, toggle: boolean) => (
    <View style={s.sectionHead}>
      <Text style={s.sectionTitle} accessibilityRole="header">
        {title}
      </Text>
      {toggle ? <ViewToggle value={view} onChange={(v) => setPrefs({ studentView: v })} /> : null}
    </View>
  );

  const group = (title: string, list: RosterStudent[], toggle: boolean) =>
    list.length === 0 ? null : (
      <>
        <Band />
        {sectionHead(title, toggle)}
        {view === 'grid' ? (
          <View style={s.grid}>{list.map(studentTile)}</View>
        ) : (
          <View style={s.padded}>{list.map(studentRow)}</View>
        )}
      </>
    );

  const addButtons = (
    <View style={s.addRow}>
      <Btn
        flex
        small
        label={t('m.class.addStudent')}
        icon="account-plus-outline"
        kind="outline"
        onPress={() => openStudentForm()}
      />
      <Btn
        flex
        small
        label={t('m.ui.importShort')}
        icon="file-import-outline"
        kind="outline"
        onPress={() => void pickRoster()}
      />
    </View>
  );

  const fromMenu = (go: () => void) => () => {
    setMenu(false);
    go();
  };

  return (
    <View style={s.root}>
      <Header
        onBack={onBack}
        title={klass ? t('common.class', { label: classLabel(klass) }) : ''}
        right={
          <>
            <Pressable
              accessibilityRole="button"
              onPress={() => setExporting(true)}
              style={({ pressed }) => [s.share, pressed && { opacity: 0.6 }]}
            >
              <Icon name="export-variant" size={20} />
              <Text style={s.shareText}>{t('m.v2.shareReport')}</Text>
            </Pressable>
            <CircleBtn
              plain
              size={44}
              icon="dots-vertical"
              label={t('m.v2.more')}
              onPress={() => setMenu(true)}
            />
          </>
        }
      />
      <ScrollView contentContainerStyle={{ paddingBottom: theme.space.xl }}>
        <View style={s.summary}>
          <Text style={s.meta}>{klass?.assignment}</Text>
          {roster.length > 0 ? (
            <>
              <Text style={s.summaryText}>
                {t('m.ui.marked', { n: marked.length, m: roster.length })}
                {cls.overallMean === null
                  ? ''
                  : ` · ${t('m.v2.average', { avg: cls.overallMean.toFixed(1) })}`}
              </Text>
              <View style={s.track} accessibilityElementsHidden>
                <View style={[s.fill, { width: `${(marked.length / roster.length) * 100}%` }]} />
              </View>
            </>
          ) : null}
        </View>

        {data.sample ? (
          <View style={s.padded}>
            <Notice text={t('m.class.sampleBanner')} />
          </View>
        ) : null}

        {inbox.length > 0 && (
          <>
            <Band />
            <Pressable
              accessibilityRole="button"
              onPress={onOpenInbox}
              style={({ pressed }) => [
                s.inboxRow,
                pressed && { backgroundColor: theme.color.surface },
              ]}
            >
              <View style={s.dot} />
              <Text style={s.inboxText}>
                {inbox.length === 1 ? t('m.ui.inboxOne') : t('m.class.inbox', { n: inbox.length })}
              </Text>
              <Text style={s.link}>{t('m.v2.check')}</Text>
            </Pressable>
          </>
        )}

        {roster.length === 0 ? (
          <>
            <Band />
            <EmptyState
              icon="account-group-outline"
              title={t('m.ui.noStudents')}
              body={t('m.ui.noStudentsBody')}
            >
              {addButtons}
            </EmptyState>
          </>
        ) : (
          <>
            {waiting.length > 0 ? (
              <>
                <Band />
                {sectionHead(t('m.v2.secToMark', { n: waiting.length }), true)}
                {view === 'grid' ? (
                  <View style={s.grid}>
                    {waiting.map((sub) => (
                      <Pressable
                        key={sub.id}
                        accessibilityRole="button"
                        onPress={() => onOpenSubmission(sub.id)}
                        style={({ pressed }) => [s.tile, pressed && { opacity: 0.7 }]}
                      >
                        <ArtThumb
                          height={108}
                          {...(sub.pages[0] ? { uri: sub.pages[0].uri } : {})}
                        />
                        <Text style={s.name} numberOfLines={1}>
                          {studentOf(sub.studentId)?.name ?? '—'}
                        </Text>
                        <Text style={s.meta} numberOfLines={1}>
                          {t('common.roll', { n: studentOf(sub.studentId)?.rollNo ?? '' })} ·{' '}
                          {kinds.label(sub.kind)}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                ) : (
                  <View style={s.padded}>
                    {waiting.map((sub) => {
                      const st = studentOf(sub.studentId);
                      return (
                        <Pressable
                          key={sub.id}
                          accessibilityRole="button"
                          onPress={() => onOpenSubmission(sub.id)}
                          style={({ pressed }) => [s.row, pressed && { opacity: 0.7 }]}
                        >
                          <Avatar name={st?.name ?? '—'} />
                          <View style={{ flex: 1 }}>
                            <Text style={s.name}>{st?.name ?? '—'}</Text>
                            <Text style={s.meta}>
                              {t('common.roll', { n: st?.rollNo ?? '' })} · {kinds.label(sub.kind)}
                            </Text>
                          </View>
                          <View style={s.markPill}>
                            <Text style={s.link}>{t('m.v2.mark')}</Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </>
            ) : null}

            {group(t('m.v2.secMarked', { n: marked.length }), marked, waiting.length === 0)}
            {group(
              t('m.v2.secNoWork', { n: rest.length }),
              rest,
              waiting.length === 0 && marked.length === 0,
            )}
            <View style={[s.padded, { marginTop: theme.space.md }]}>{addButtons}</View>
          </>
        )}
      </ScrollView>

      <ActionBar>
        <View style={s.captureRow}>
          <Btn
            kind="outline"
            label={t('m.v2.gallery')}
            icon="image-multiple-outline"
            onPress={onGallery}
          />
          <Btn flex kind="ink" label={t('m.v2.scan')} icon="camera-outline" onPress={onCapture} />
        </View>
      </ActionBar>

      <Sheet visible={menu} onClose={() => setMenu(false)} title={t('m.v2.more')}>
        <Btn
          kind="outline"
          icon="pencil-outline"
          label={t('m.class.edit')}
          onPress={fromMenu(() => setEditingClass(true))}
        />
        <Btn
          kind="outline"
          icon="account-plus-outline"
          label={t('m.class.addStudent')}
          onPress={fromMenu(() => openStudentForm())}
        />
        <Btn
          kind="outline"
          icon="file-import-outline"
          label={t('m.ui.importShort')}
          onPress={fromMenu(() => void pickRoster())}
        />
        <Btn
          kind="outline"
          icon="tune-variant"
          label={t('m.ui.captureOptions')}
          onPress={fromMenu(() => setOptions(true))}
        />
      </Sheet>

      <Sheet visible={options} onClose={() => setOptions(false)} title={t('m.ui.captureOptions')}>
        {(['original', 'scan'] as const).map((mode) => (
          <OptionRow
            key={mode}
            icon={mode === 'scan' ? 'scanner' : 'image-outline'}
            label={t(mode === 'scan' ? 'm.cap.modeScan' : 'm.cap.modeOriginal')}
            detail={t(mode === 'scan' ? 'm.cap.modeScanHint' : 'm.cap.modeOriginalHint')}
            selected={prefs.captureMode === mode}
            onPress={() => {
              setPrefs({ captureMode: mode });
              setOptions(false);
            }}
          />
        ))}
      </Sheet>

      <ClassSheet
        visible={editingClass}
        editing={klass}
        onClose={() => setEditingClass(false)}
        onDeleted={onBack}
      />

      <ExportSheet
        visible={exporting}
        onClose={() => setExporting(false)}
        title={t('rep.exportClass')}
        build={() => classReport(data, klass!, makeEnv())}
      />

      <Sheet
        visible={!!studentForm}
        onClose={() => setStudentForm(null)}
        title={studentForm?.id ? t('m.class.editStudentTitle') : t('m.class.addStudentTitle')}
      >
        <Field
          label={t('m.class.namePh')}
          value={newName}
          onChangeText={setNewName}
          autoCapitalize="words"
        />
        <Field
          label={t('m.class.rollPh')}
          value={newRoll}
          onChangeText={setNewRoll}
          keyboardType="number-pad"
        />
        <Btn
          label={studentForm?.id ? t('m.class.saveStudent') : t('m.class.addStudent')}
          icon="check"
          disabled={!newName.trim() || !newRoll.trim()}
          onPress={saveStudent}
        />
        {studentForm?.id ? (
          <Btn
            label={t('m.home.delete')}
            icon="trash-can-outline"
            kind="outline"
            onPress={removeStudent}
          />
        ) : null}
      </Sheet>

      <Sheet
        visible={!!importing}
        onClose={() => setImporting(null)}
        title={t('m.imp.previewTitle')}
      >
        {importing && (
          <>
            <Text style={s.meta}>{importing.file}</Text>
            <Text style={s.name}>{t('m.imp.found', { n: importing.plan.add.length })}</Text>
            {importing.plan.add.slice(0, 8).map((a) => (
              <View key={a.rollNo + a.name} style={s.previewRow}>
                <Text style={s.previewRoll}>{a.rollNo}</Text>
                <Text style={s.name}>{a.name}</Text>
              </View>
            ))}
            {importing.plan.add.length > 8 && (
              <Text style={s.meta}>{t('m.imp.more', { n: importing.plan.add.length - 8 })}</Text>
            )}
            {importing.plan.duplicates.length > 0 && (
              <Text style={[s.meta, { color: theme.color.warning }]}>
                {t('m.imp.dups', { n: importing.plan.duplicates.length })}
              </Text>
            )}
            {importing.parsed.skipped > 0 && (
              <Text style={s.meta}>{t('m.imp.skipped', { n: importing.parsed.skipped })}</Text>
            )}
            {importing.parsed.students.some((x) => x.rollNo === null) && (
              <Text style={s.meta}>{t('m.imp.numbered')}</Text>
            )}
            <Btn
              label={t('m.imp.add', { n: importing.plan.add.length })}
              icon="check"
              disabled={importing.plan.add.length === 0}
              onPress={confirmImport}
            />
          </>
        )}
      </Sheet>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.canvas },
  padded: { paddingHorizontal: theme.gutter },
  share: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48 },
  shareText: { fontSize: theme.font.small, fontWeight: '800' },
  summary: { paddingHorizontal: theme.gutter, paddingBottom: 14, gap: 4 },
  summaryText: { fontSize: theme.font.support, fontWeight: '700' },
  track: { height: 6, borderRadius: 3, backgroundColor: theme.color.sunken, marginTop: 4 },
  fill: { height: 6, borderRadius: 3, backgroundColor: theme.color.level },
  inboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    paddingHorizontal: theme.gutter,
    paddingVertical: 10,
  },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: theme.color.dot },
  inboxText: { flex: 1, fontSize: theme.font.body, fontWeight: '700' },
  link: { fontSize: theme.font.support, fontWeight: '800', color: theme.color.primary },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    minHeight: 52,
    paddingHorizontal: theme.gutter,
    paddingTop: 8,
  },
  sectionTitle: { flex: 1, fontSize: theme.font.body, fontWeight: '800' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 72,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.color.border,
  },
  markPill: {
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: theme.radius.sm,
    borderWidth: 1.5,
    borderColor: theme.color.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  level: { fontSize: theme.font.small, fontWeight: '800', color: theme.color.success },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 16,
    paddingHorizontal: theme.gutter,
    paddingVertical: 8,
  },
  tile: { width: '48%', gap: 3 },
  addRow: { flexDirection: 'row', gap: 10 },
  captureRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { fontSize: theme.font.body, fontWeight: '700' },
  meta: { fontSize: theme.font.small, color: theme.color.textMuted },
  previewRow: { flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 36 },
  previewRoll: { width: 40, fontWeight: '700', color: theme.color.primary },
});
