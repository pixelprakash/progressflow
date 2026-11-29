import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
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
  Btn,
  Card,
  CircleBtn,
  EmptyState,
  Field,
  Header,
  PageTitle,
  IconDisc,
  ListRow,
  Notice,
  OptionRow,
  Segmented,
  Sheet,
  Stats,
} from '../components/ui';
import { Text } from '../components/Type';
import { ClassSheet } from '../components/ClassSheet';
import { LevelMark } from '../components/Level';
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
  const { t, shortDate } = useLang();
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
  const [picked, setPicked] = useState<'students' | 'waiting' | null>(null);
  const nameOf = (id: string) => data.students.find((s) => s.id === id)?.name ?? '—';
  const rosterIds = new Set(roster.map((st) => st.id));
  const keys = criteria.map((g) => g.key);
  const toScore = data.submissions
    .filter((s) => rosterIds.has(s.studentId))
    .filter((s) => s.pages.length > 0 && !isSaved(s))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const inbox = (data.inbox ?? []).filter((i) => i.classId === classId);
  const view = picked ?? (toScore.length > 0 ? 'waiting' : 'students');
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

  return (
    <View style={s.root}>
      <Header
        onBack={onBack}
        right={
          <>
            <CircleBtn
              icon="file-export-outline"
              label={t('m.class.report')}
              onPress={() => setExporting(true)}
            />
            <CircleBtn
              icon="pencil-outline"
              label={t('m.class.edit')}
              onPress={() => setEditingClass(true)}
            />
          </>
        }
      />
      <ScrollView contentContainerStyle={s.content}>
        <PageTitle
          title={klass ? t('common.class', { label: classLabel(klass) }) : ''}
          subtitle={klass?.assignment}
        />
        {data.sample ? <Notice text={t('m.class.sampleBanner')} /> : null}

        <Stats
          items={[
            { label: t('m.ui.statStudents'), value: String(roster.length) },
            {
              label: t('m.ui.statToMark'),
              value: String(toScore.length),
              ...(toScore.length ? { tone: 'warn' as const } : {}),
            },
            {
              label: t('m.ui.statLevel'),
              value: cls.overallMean === null ? '–' : cls.overallMean.toFixed(1),
            },
          ]}
        />

        {inbox.length > 0 && (
          <Card flush>
            <ListRow
              leading={<IconDisc name="tray-full" />}
              title={
                inbox.length === 1 ? t('m.ui.inboxOne') : t('m.class.inbox', { n: inbox.length })
              }
              detail={t('m.class.inboxHint')}
              chevron
              onPress={onOpenInbox}
            />
          </Card>
        )}

        <Segmented
          options={[
            { id: 'waiting', label: t('m.ui.statToMark'), count: toScore.length },
            { id: 'students', label: t('m.ui.statStudents'), count: roster.length },
          ]}
          value={view}
          onChange={setPicked}
        />

        {view === 'waiting' ? (
          toScore.length === 0 ? (
            <EmptyState icon="check" title={t('m.ui.noWaiting')} />
          ) : (
            <Card flush>
              {toScore.map((sub, i) => (
                <ListRow
                  key={sub.id}
                  divider={i > 0}
                  leading={<IconDisc name={kinds.icon(sub.kind)} tone="warn" />}
                  title={nameOf(sub.studentId)}
                  detail={`${kinds.label(sub.kind)} · ${t('sub.images', { n: sub.pages.length })} · ${shortDate(sub.createdAt)}`}
                  chevron
                  onPress={() => onOpenSubmission(sub.id)}
                />
              ))}
            </Card>
          )
        ) : roster.length === 0 ? (
          <EmptyState
            icon="account-group-outline"
            title={t('m.ui.noStudents')}
            body={t('m.ui.noStudentsBody')}
          >
            {addButtons}
          </EmptyState>
        ) : (
          <>
            {addButtons}
            <Card flush>
              {roster.map((st, i) => {
                const subs = data.submissions
                  .filter((x) => x.studentId === st.id)
                  .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
                const latest = subs[subs.length - 1];
                const avg = latest ? compositeScore(latest.scores, keys) : null;
                return (
                  <View key={st.id} style={[s.studentRow, i > 0 && s.divider]}>
                    <View style={{ flex: 1 }}>
                      <ListRow
                        leading={<Avatar name={st.name} />}
                        title={st.name}
                        detail={`${t('common.roll', { n: st.rollNo })} · ${
                          subs.length === 0
                            ? t('m.class.noWork')
                            : subs.length === 1
                              ? t('m.class.sub1', { n: 1 })
                              : t('m.class.subs', { n: subs.length })
                        }`}
                        trailing={
                          avg !== null ? (
                            <View style={s.level}>
                              <Text style={s.avg}>{avg.toFixed(1)}</Text>
                              <LevelMark value={avg} />
                            </View>
                          ) : undefined
                        }
                        onPress={() => onOpenStudent(st.id)}
                      />
                    </View>
                    <View style={{ paddingRight: 6 }}>
                      <CircleBtn
                        plain
                        size={40}
                        icon="dots-vertical"
                        color={theme.color.textMuted}
                        label={t('m.class.editStudent', { name: st.name })}
                        onPress={() => openStudentForm(st)}
                      />
                    </View>
                  </View>
                );
              })}
            </Card>
          </>
        )}
      </ScrollView>

      <ActionBar>
        <View style={s.captureRow}>
          <CircleBtn
            size={52}
            icon="image-multiple-outline"
            label={t('m.class.gallery')}
            onPress={onGallery}
          />
          <Btn
            flex
            label={t('m.class.capture')}
            icon={prefs.captureMode === 'original' ? 'camera-burst' : 'scanner'}
            onPress={onCapture}
          />
          <CircleBtn
            size={52}
            icon="tune-variant"
            label={t('m.ui.captureOptions')}
            onPress={() => setOptions(true)}
          />
        </View>
      </ActionBar>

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
  content: { padding: theme.gutter, gap: 12, paddingBottom: theme.space.xl },
  addRow: { flexDirection: 'row', gap: 10 },
  studentRow: { flexDirection: 'row', alignItems: 'center' },
  divider: { borderTopWidth: 1, borderTopColor: theme.color.border },
  level: { alignItems: 'flex-end', gap: 4 },
  avg: { fontSize: 17, fontWeight: '700' },
  captureRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { fontSize: theme.font.body, fontWeight: '600' },
  meta: { fontSize: theme.font.support, color: theme.color.textMuted },
  previewRow: { flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 36 },
  previewRoll: { width: 40, fontWeight: '700', color: theme.color.primary },
});
