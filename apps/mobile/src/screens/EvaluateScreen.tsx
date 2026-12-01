import { useEffect, useRef, useState } from 'react';
import { Alert, Image, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Audio } from 'expo-av';
import * as DocumentPicker from 'expo-document-picker';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import type { AnnotationTool, Language, PerformanceLevel } from '@progressflow/shared';
import { isSaved } from '../domain';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { levelLabel } from '@progressflow/shared';
import type { TKey } from '@progressflow/shared';
import { useLang } from '../lang';
import type { Attachment, Page, Submission } from '../domain';
import type { CriterionGuide } from '../rubricContent';
import { useAuth } from '../auth';
import { parseHttpUrl } from '../url';
import { newId, persistMedia, useStore } from '../store';
import { theme } from '../theme';
import { AnnotationCanvas } from '../components/AnnotationCanvas';
import { HintDiagram } from '../components/HintDiagram';
import {
  ActionBar,
  Band,
  Badge,
  Btn,
  CircleBtn,
  Field,
  Header,
  Icon,
  IconBtn,
  Segmented,
  Sheet,
} from '../components/ui';
import { Text } from '../components/Type';
import { KindPicker } from '../components/KindBar';
import { useRubric } from '../hooks';
import { pickFromGallery, scanPages } from '../capture/scan';
import { analyseCapture } from '../capture/quality';

const TOOLS: { tool: AnnotationTool; icon: string; label: string }[] = [
  { tool: 'circle', icon: 'circle-outline', label: 'Circle' },
  { tool: 'highlight', icon: 'marker', label: 'Highlight' },
  { tool: 'arrow', icon: 'arrow-top-right', label: 'Arrow' },
  { tool: 'freehand', icon: 'draw', label: 'Pen' },
];
const COLORS = ['#E53935', '#FBC02D', '#43A047', '#1E88E5'];
const LANGS: { code: Language; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'te', label: 'తెలుగు' },
];
const LEVELS: PerformanceLevel[] = [1, 2, 3, 4];
const BUILTIN_KEYS = ['composition', 'colour_theory', 'technical_skill', 'conceptual_depth'];
const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

const fmt = (ms: number) =>
  `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}`;

export function EvaluateScreen({
  submissionId,
  onBack,
  onNext,
  onStudent,
  onClassDone,
}: {
  submissionId: string;
  onBack: () => void;
  /** Open the next piece in this class that still needs marking. */
  onNext: (id: string) => void;
  onStudent: (id: string) => void;
  /** The last waiting piece in the class has just been saved. */
  onClassDone: (classId: string) => void;
}) {
  const { data, updateSubmission, completeSubmission, deleteSubmission } = useStore();
  const insets = useSafeAreaInsets();
  const sub = data.submissions.find((x) => x.id === submissionId);
  const student = data.students.find((x) => x.id === sub?.studentId);

  const [voiceSheet, setVoiceSheet] = useState(false);
  const [pageIdx, setPageIdx] = useState(0);
  const [showMarks, setShowMarks] = useState(true);
  const [drawing, setDrawing] = useState(false);
  const [tool, setTool] = useState<AnnotationTool>('circle');
  const [color, setColor] = useState(COLORS[0] ?? '#E53935');
  const [hint, setHint] = useState<CriterionGuide | null>(null);
  const { current: teacher } = useAuth();
  const { t, lang: uiLang, shortDate } = useLang();
  const guides = useRubric();
  const [lang, setLang] = useState<Language>(teacher?.language ?? 'en');
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [linkSheet, setLinkSheet] = useState(false);
  const [noteSheet, setNoteSheet] = useState(false);
  const [pageSheet, setPageSheet] = useState(false);
  const [draftA, setDraftA] = useState('');
  const [draftB, setDraftB] = useState('');
  const rec = useRef<Audio.Recording | null>(null);
  const sound = useRef<Audio.Sound | null>(null);

  useEffect(
    () => () => {
      void rec.current?.stopAndUnloadAsync().catch(() => {});
      void sound.current?.unloadAsync().catch(() => {});
    },
    [],
  );

  if (!sub || !student)
    return (
      <View style={{ flex: 1 }}>
        <Header title={t('m.ev.notFound')} onBack={onBack} />
      </View>
    );

  const edit = (fn: (s: Submission) => Submission) => updateSubmission(sub.id, fn);
  const page = sub.pages[Math.min(pageIdx, sub.pages.length - 1)];
  const strokes = page ? (sub.strokes[page.id] ?? []) : [];
  const keys = guides.map((g) => g.key);
  const scored = keys.filter((k) => sub.scores[k] !== undefined).length;
  const saved = isSaved(sub);

  // The next piece to mark in this class: roll-number order, carrying on from this student.
  const rollOf = (id: string) => {
    const st = data.students.find((x) => x.id === id);
    return st?.classId === student.classId ? parseInt(st.rollNo, 10) || 0 : null;
  };
  const waitingInClass = data.submissions
    .filter(
      (x) => x.id !== sub.id && x.pages.length > 0 && !isSaved(x) && rollOf(x.studentId) !== null,
    )
    .sort(
      (a, b) =>
        rollOf(a.studentId)! - rollOf(b.studentId)! || a.createdAt.localeCompare(b.createdAt),
    );
  const nextUp =
    waitingInClass.find((x) => rollOf(x.studentId)! >= rollOf(sub.studentId)!) ?? waitingInClass[0];

  function save() {
    const done = () => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      completeSubmission(sub!.id);
      if (nextUp) onNext(nextUp.id);
      else if (!sub!.completedAt && !(data.inbox ?? []).some((i) => i.classId === student!.classId))
        // Only for freshly marked work, and only if no scanned paper is still waiting for a name.
        onClassDone(student!.classId);
    };
    if (scored < guides.length) {
      Alert.alert(t('m.ev.unmarkedTitle', { n: guides.length - scored }), t('m.ev.unmarkedBody'), [
        { text: t('m.ev.keepMarking'), style: 'cancel' },
        { text: t('m.ev.saveAnyway'), onPress: done },
      ]);
      return;
    }
    done();
  }

  function remove() {
    Alert.alert(t('m.ev.deleteTitle'), t('m.ev.deleteBody', { name: student!.name }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('m.ev.delete'),
        style: 'destructive',
        onPress: () => {
          deleteSubmission(sub!.id);
          onBack();
        },
      },
    ]);
  }

  const previous = data.submissions
    .filter((x) => x.studentId === sub.studentId && x.id !== sub.id && x.createdAt < sub.createdAt)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  function setScore(key: string, level: PerformanceLevel) {
    void Haptics.selectionAsync().catch(() => {});
    edit((s) => ({ ...s, scores: { ...s.scores, [key]: level } }));
  }

  async function addPages(uris: string[]) {
    const added: Page[] = [];
    for (const raw of uris) {
      try {
        const a = await analyseCapture(raw);
        added.push({
          id: newId(),
          uri: await persistMedia(a.uri, 'artworks', 'jpg'),
          width: a.width,
          height: a.height,
          quality: a.quality,
        });
      } catch {
        Alert.alert(t('m.ev.readFail'), t('m.ev.tryAgain'));
      }
    }
    if (added.length) {
      edit((s) => ({ ...s, pages: [...s.pages, ...added] }));
      setPageIdx(sub?.pages.length ?? 0);
    }
  }

  async function startRec() {
    const perm = await Audio.requestPermissionsAsync();
    if (!perm.granted) return Alert.alert(t('m.ev.micTitle'), t('m.ev.micBody'));
    await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
    const { recording: r } = await Audio.Recording.createAsync(
      Audio.RecordingOptionsPresets.HIGH_QUALITY,
      (st) => setElapsed(st.durationMillis ?? 0),
    );
    rec.current = r;
    setElapsed(0);
    setRecording(true);
  }

  async function stopRec() {
    const r = rec.current;
    if (!r) return;
    setRecording(false);
    await r.stopAndUnloadAsync();
    const st = await r.getStatusAsync();
    const uri = r.getURI();
    rec.current = null;
    await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
    if (!uri) return;
    const saved = await persistMedia(uri, 'voice', 'm4a');
    edit((s) => ({
      ...s,
      voice: { uri: saved, durationMs: st.durationMillis ?? elapsed, language: lang },
    }));
  }

  async function togglePlay() {
    if (!sub?.voice) return;
    if (playing) {
      await sound.current?.stopAsync();
      return setPlaying(false);
    }
    await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true });
    await sound.current?.unloadAsync().catch(() => {});
    const { sound: snd } = await Audio.Sound.createAsync(
      { uri: sub.voice.uri },
      { shouldPlay: true },
      (st) => {
        if (st.isLoaded && st.didJustFinish) setPlaying(false);
      },
    );
    sound.current = snd;
    setPlaying(true);
  }

  function closeVoice() {
    if (recording) void stopRec();
    if (playing) void togglePlay();
    setVoiceSheet(false);
  }

  const addAttachment = (a: Omit<Attachment, 'id'>) =>
    edit((s) => ({ ...s, attachments: [...s.attachments, { ...a, id: newId() }] }));

  async function addReferenceImages() {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      quality: 0.8,
    });
    if (res.canceled) return;
    for (const a of res.assets)
      addAttachment({
        kind: 'image',
        title: a.fileName ?? t('m.ev.refImage'),
        uri: await persistMedia(a.uri, 'attachments', 'jpg'),
      });
  }

  async function addFiles() {
    const res = await DocumentPicker.getDocumentAsync({
      multiple: true,
      copyToCacheDirectory: true,
    });
    if (res.canceled) return;
    for (const f of res.assets) {
      const ext = f.name.split('.').pop() ?? 'bin';
      addAttachment({
        kind: 'file',
        title: f.name,
        uri: await persistMedia(f.uri, 'attachments', ext),
      });
    }
  }

  function saveLink() {
    const parsed = parseHttpUrl(draftB);
    if (!parsed || !parsed.host.includes('.')) {
      Alert.alert(t('m.ev.linkBadTitle'), t('m.ev.linkBadBody'));
      return;
    }
    addAttachment({ kind: 'link', title: draftA.trim() || parsed.host, url: parsed.url });
    setLinkSheet(false);
    setDraftA('');
    setDraftB('');
  }

  function saveNote() {
    const text = draftA.trim();
    if (!text) return;
    addAttachment({ kind: 'note', title: text.slice(0, 40), text });
    setNoteSheet(false);
    setDraftA('');
  }

  const status = saved
    ? t('m.ev.savedAt', { time: timeOf(sub.completedAt ?? sub.updatedAt) })
    : sub.completedAt
      ? t('m.ev.changed')
      : t('m.ev.notSaved');

  const allScored = scored === guides.length;
  const more = waitingInClass.length;

  return (
    <View style={s.root}>
      <Header
        title={student.name}
        subtitle={`${t('common.roll', { n: student.rollNo })} · ${
          more > 0 && !saved ? t('m.v2.moreToMark', { n: more }) : shortDate(sub.createdAt)
        }`}
        onBack={onBack}
        right={
          <>
            <CircleBtn
              plain
              size={44}
              icon="chart-line"
              label={t('m.ev.progress')}
              onPress={() => onStudent(student.id)}
            />
            {page ? (
              <Btn
                small
                kind={drawing ? 'ink' : 'outline'}
                label={drawing ? t('m.ev.done') : t('m.v2.draw')}
                icon={drawing ? 'check' : 'pencil-outline'}
                onPress={() => {
                  if (showMarks) setDrawing((d) => !d);
                  else Alert.alert(t('sub.markHidden'), t('m.ev.markHiddenBody'));
                }}
              />
            ) : null}
          </>
        }
      />

      {/* The child's work stays in view while marking. Nothing sits on top of it. */}
      <View>
        {page ? (
          <AnnotationCanvas
            uri={page.uri}
            imageWidth={page.width}
            imageHeight={page.height}
            height={drawing ? 340 : 232}
            strokes={strokes}
            visible={showMarks}
            drawing={drawing && showMarks}
            tool={tool}
            color={color}
            onAdd={(st) =>
              edit((x) => ({
                ...x,
                strokes: { ...x.strokes, [page.id]: [...(x.strokes[page.id] ?? []), st] },
              }))
            }
          />
        ) : (
          <View style={s.noPhoto}>
            <Icon name="image-off-outline" size={24} color={theme.color.textMuted} />
            <Text style={[s.meta, { flex: 1 }]}>{t('sub.noPhoto')}</Text>
            <Btn
              small
              kind="outline"
              label={t('m.ui.addPage')}
              icon="image-plus"
              onPress={() => setPageSheet(true)}
            />
          </View>
        )}

        {sub.pages.length > 1 && !drawing && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.thumbs}
          >
            {sub.pages.map((p, i) => (
              <Pressable
                key={p.id}
                onPress={() => setPageIdx(i)}
                style={[s.thumb, i === pageIdx && s.thumbSel]}
                accessibilityRole="button"
                accessibilityState={{ selected: i === pageIdx }}
                accessibilityLabel={t('m.ev.imageN', { n: i + 1 })}
              >
                <Image source={{ uri: p.uri }} style={{ flex: 1 }} />
              </Pressable>
            ))}
          </ScrollView>
        )}

        {drawing && (
          <View style={s.tools}>
            <View style={s.toolRow}>
              {TOOLS.map((tl) => (
                <IconBtn
                  key={tl.tool}
                  icon={tl.icon}
                  label={t(`m.ev.${tl.tool === 'freehand' ? 'pen' : tl.tool}` as TKey)}
                  active={tool === tl.tool}
                  onPress={() => setTool(tl.tool)}
                />
              ))}
            </View>
            <View style={s.toolRow}>
              <View style={s.colors}>
                {COLORS.map((c) => (
                  <Pressable
                    key={c}
                    onPress={() => setColor(c)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityState={{ selected: c === color }}
                    accessibilityLabel={t('m.ev.colour', { c })}
                    style={[s.dotRing, c === color && s.dotRingSel]}
                  >
                    <View style={[s.dot, { backgroundColor: c }]} />
                  </Pressable>
                ))}
              </View>
              <View style={{ flex: 1 }} />
              <IconBtn
                icon="undo"
                label={t('m.ev.undo')}
                disabled={!strokes.length}
                onPress={() =>
                  page &&
                  edit((x) => ({
                    ...x,
                    strokes: { ...x.strokes, [page.id]: strokes.slice(0, -1) },
                  }))
                }
              />
              <IconBtn
                icon="delete-sweep-outline"
                label={t('m.ev.clear')}
                disabled={!strokes.length}
                onPress={() =>
                  page && edit((x) => ({ ...x, strokes: { ...x.strokes, [page.id]: [] } }))
                }
              />
            </View>
          </View>
        )}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: theme.space.lg }}
      >
        <View style={s.pad}>
          {page && strokes.length > 0 ? (
            <Pressable
              accessibilityRole="switch"
              accessibilityState={{ checked: showMarks }}
              onPress={() => {
                if (showMarks) setDrawing(false);
                setShowMarks((v) => !v);
              }}
              style={s.marksRow}
            >
              <Icon name={showMarks ? 'eye-outline' : 'eye-off-outline'} size={20} />
              <Text style={s.marksText}>{t(showMarks ? 'm.ui.hideMarks' : 'm.ui.showMarks')}</Text>
            </Pressable>
          ) : null}

          <KindPicker line selected={sub.kind} onSelect={(k) => edit((x) => ({ ...x, kind: k }))} />

          {guides.map((g) => {
            const level = sub.scores[g.key];
            const prev = previous.find((p) => p.scores[g.key] !== undefined);
            const prevLevel = prev?.scores[g.key];
            const delta = level !== undefined && prevLevel !== undefined ? level - prevLevel : null;
            return (
              <View key={g.key} style={s.criterion}>
                <View style={s.cardHead}>
                  <Text style={s.cardTitle} accessibilityRole="header">
                    {g.name}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${t('rv.hint')}: ${g.name}`}
                    onPress={() => setHint(g)}
                    hitSlop={4}
                    style={({ pressed }) => [s.hintBtn, pressed && { opacity: 0.75 }]}
                  >
                    <Icon name="lightbulb-on-outline" size={18} color={theme.color.hintText} />
                    <Text style={s.hintText}>{t('rv.hint')}</Text>
                  </Pressable>
                </View>
                <View style={s.levels}>
                  {LEVELS.map((l) => {
                    const on = level === l;
                    // Steps below the chosen one are tinted, like the level mark.
                    const under = level !== undefined && l < level;
                    return (
                      <Pressable
                        key={l}
                        onPress={() => setScore(g.key, l)}
                        accessibilityRole="button"
                        accessibilityLabel={`${g.name} ${levelLabel(uiLang, l)}. ${g.levels[l]}`}
                        accessibilityState={{ selected: on }}
                        style={({ pressed }) => [
                          s.level,
                          l > 1 && s.levelEdge,
                          under && s.levelUnder,
                          on && s.levelOn,
                          pressed && { opacity: 0.7 },
                        ]}
                      >
                        <Text style={[s.levelNum, on && s.onLevel]}>{l}</Text>
                        <Text
                          style={[s.levelLabel, on && s.onLevel]}
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          minimumFontScale={0.85}
                        >
                          {levelLabel(uiLang, l)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Text style={level ? s.descriptor : s.meta}>
                  {level ? g.levels[level] : g.tagline}
                </Text>
                {delta !== null && prev && (
                  <Badge
                    tone={delta > 0 ? 'ok' : delta < 0 ? 'danger' : 'neutral'}
                    label={t('m.ev.since', {
                      delta:
                        delta > 0
                          ? `▲ +${delta}`
                          : delta < 0
                            ? `▼ ${delta}`
                            : `● ${t('m.ev.same')}`,
                      date: shortDate(prev.createdAt),
                    })}
                  />
                )}
              </View>
            );
          })}
        </View>

        <View style={{ marginTop: 4 }}>
          <Band />
        </View>

        <View style={[s.pad, s.feedback]}>
          <Text style={s.sectionTitle} accessibilityRole="header">
            {t('m.ev.tabFeedback')}
          </Text>
          <Field
            label={t('m.ev.yourNotes')}
            multiline
            value={sub.note}
            onChangeText={(text) => edit((x) => ({ ...x, note: text }))}
            placeholder={t('m.ev.notesPh')}
          />

          <Text style={s.name}>{t('m.ev.attachTitle')}</Text>
          <View style={s.attachBtns}>
            <IconBtn
              icon="image-multiple-outline"
              label={t('m.ev.image')}
              onPress={() => void addReferenceImages()}
            />
            <IconBtn
              icon="file-document-outline"
              label={t('m.ev.file')}
              onPress={() => void addFiles()}
            />
            <IconBtn
              icon="link-variant"
              label={t('m.ev.link')}
              onPress={() => {
                setDraftA('');
                setDraftB('');
                setLinkSheet(true);
              }}
            />
            <IconBtn
              icon="note-text-outline"
              label={t('m.ev.note')}
              onPress={() => {
                setDraftA('');
                setNoteSheet(true);
              }}
            />
          </View>
          {sub.attachments.length === 0 && <Text style={s.meta}>{t('m.ev.nothing')}</Text>}
          {sub.attachments.map((a) => (
            <View key={a.id} style={s.attRow}>
              {a.kind === 'image' && a.uri ? (
                <Image source={{ uri: a.uri }} style={s.attThumb} />
              ) : (
                <View style={[s.attThumb, s.attIcon]}>
                  <Icon
                    name={
                      a.kind === 'link'
                        ? 'link-variant'
                        : a.kind === 'note'
                          ? 'note-text-outline'
                          : 'file-document-outline'
                    }
                  />
                </View>
              )}
              <Pressable
                style={{ flex: 1 }}
                onPress={() => a.url && void Linking.openURL(a.url)}
                disabled={!a.url}
              >
                <Text style={[s.name, a.url && { color: theme.color.primary }]} numberOfLines={1}>
                  {a.title}
                </Text>
                <Text style={s.meta} numberOfLines={2}>
                  {a.url ?? a.text ?? a.kind}
                </Text>
              </Pressable>
              <CircleBtn
                plain
                size={40}
                icon="close"
                label={t('m.ev.remove')}
                onPress={() =>
                  edit((x) => ({
                    ...x,
                    attachments: x.attachments.filter((y) => y.id !== a.id),
                  }))
                }
              />
            </View>
          ))}

          {page ? (
            <Btn
              kind="outline"
              icon="image-plus"
              label={t('m.ui.addPage')}
              onPress={() => setPageSheet(true)}
            />
          ) : null}
        </View>

        {/* Away from the thumb's resting place, so it is never pressed by accident. */}
        <Pressable onPress={remove} style={s.deleteRow} accessibilityRole="button">
          <Icon name="trash-can-outline" size={18} color={theme.color.danger} />
          <Text style={s.deleteText}>{t('m.ui.deletePiece')}</Text>
        </Pressable>
      </ScrollView>

      <ActionBar>
        <View style={s.progressRow}>
          <View
            style={s.steps}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {guides.map((g) => (
              <View key={g.key} style={[s.step, sub.scores[g.key] !== undefined && s.stepOn]} />
            ))}
          </View>
          <Text style={s.progressText}>{t('m.ui.marked', { n: scored, m: guides.length })}</Text>
        </View>
        <Text style={[s.status, { color: saved ? theme.color.success : theme.color.warning }]}>
          {saved ? '✓ ' : ''}
          {status}
        </Text>
        <View style={s.saveRow}>
          <Btn
            kind="outline"
            icon={sub.voice ? 'microphone-message' : 'microphone-outline'}
            label={
              sub.voice
                ? `${t('m.v2.voiceNote')} · ${fmt(sub.voice.durationMs)}`
                : t('m.v2.voiceNote')
            }
            onPress={() => setVoiceSheet(true)}
          />
          {saved ? (
            <Btn flex label={t('m.ev.savedBtn')} icon="check" kind="outline" onPress={onBack} />
          ) : (
            <Btn
              flex
              kind={allScored ? 'primary' : 'link'}
              label={t(!allScored ? 'm.v2.save' : nextUp ? 'm.ev.saveNext' : 'm.ev.saveBtn')}
              onPress={save}
            />
          )}
        </View>
      </ActionBar>

      <Sheet visible={voiceSheet} onClose={closeVoice} title={t('sub.voice')}>
        <Text style={s.meta}>{t('m.ui.voiceLangShort')}</Text>
        <Segmented
          options={LANGS.map((l) => ({ id: l.code, label: l.label }))}
          value={sub.voice?.language ?? lang}
          onChange={(code) => {
            setLang(code);
            if (sub.voice)
              edit((x) => ({ ...x, voice: x.voice ? { ...x.voice, language: code } : null }));
          }}
        />
        {recording ? (
          <Btn
            label={t('m.ev.stop', { t: fmt(elapsed) })}
            icon="stop-circle-outline"
            kind="danger"
            onPress={() => void stopRec()}
          />
        ) : sub.voice ? (
          <View style={{ gap: 8 }}>
            <Btn
              label={
                playing
                  ? t('m.ev.stop', { t: fmt(sub.voice.durationMs) })
                  : t('m.ev.play', { t: fmt(sub.voice.durationMs) })
              }
              icon={playing ? 'stop' : 'play'}
              onPress={() => void togglePlay()}
            />
            <Btn
              label={t('m.ev.rerecord')}
              icon="microphone"
              kind="outline"
              onPress={() => void startRec()}
            />
            <Btn
              small
              kind="ghost"
              label={t('m.ev.deleteVoice')}
              onPress={() => edit((x) => ({ ...x, voice: null }))}
            />
          </View>
        ) : (
          <Btn label={t('m.ev.record')} icon="microphone" onPress={() => void startRec()} />
        )}
        <Text style={s.meta}>{t('m.ev.voiceSaved')}</Text>
      </Sheet>

      <Sheet visible={pageSheet} onClose={() => setPageSheet(false)} title={t('m.ui.addPage')}>
        <Btn
          label={t('m.ev.scan')}
          icon="camera-plus-outline"
          onPress={() => {
            setPageSheet(false);
            void scanPages().then(addPages);
          }}
        />
        <Btn
          label={t('m.ev.galleryBtn')}
          icon="image-multiple-outline"
          kind="outline"
          onPress={() => {
            setPageSheet(false);
            void pickFromGallery().then(addPages);
          }}
        />
      </Sheet>

      <Sheet visible={!!hint} onClose={() => setHint(null)} title={hint?.name ?? ''}>
        {hint && (
          <>
            {BUILTIN_KEYS.includes(hint.key) && <HintDiagram kind={hint.key} />}
            <Text style={s.descriptor}>{hint.tagline}</Text>
            {hint.lookFor.length > 0 && <Text style={s.sheetH}>{t('m.ev.lookFor')}</Text>}
            {hint.lookFor.map((l) => (
              <View key={l.title} style={{ flexDirection: 'row', gap: 10 }}>
                <Icon name="eye-outline" color={theme.color.textMuted} size={20} />
                <Text style={[s.descriptor, { flex: 1 }]}>
                  <Text style={{ fontWeight: '700' }}>{l.title}. </Text>
                  {l.text}
                </Text>
              </View>
            ))}
            {hint.askStudent ? (
              <View style={s.ask}>
                <Text style={s.askHead}>{t('m.ev.askStudent')}</Text>
                <Text style={s.askText}>“{hint.askStudent}”</Text>
              </View>
            ) : null}
            <Text style={s.sheetH}>{t('m.ev.levelsLook')}</Text>
            {LEVELS.map((l) => (
              <View key={l} style={[s.hintLevel, sub.scores[hint.key] === l && s.hintLevelOn]}>
                <Text style={s.hintLevelNum}>{l}</Text>
                <Text style={[s.descriptor, { flex: 1 }]}>
                  <Text style={{ fontWeight: '700' }}>{levelLabel(uiLang, l)}. </Text>
                  {hint.levels[l]}
                </Text>
              </View>
            ))}
            {BUILTIN_KEYS.includes(hint.key) && <Text style={s.meta}>{t('m.ev.draftNote')}</Text>}
          </>
        )}
      </Sheet>

      <Sheet visible={linkSheet} onClose={() => setLinkSheet(false)} title={t('m.ev.addLink')}>
        <Field label={t('m.ev.titlePh')} value={draftA} onChangeText={setDraftA} />
        <Field
          value={draftB}
          onChangeText={setDraftB}
          placeholder="https://…"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
        <Btn
          label={t('m.ev.addLinkBtn')}
          icon="link-variant-plus"
          onPress={saveLink}
          disabled={!draftB.trim()}
        />
      </Sheet>

      <Sheet visible={noteSheet} onClose={() => setNoteSheet(false)} title={t('m.ev.addNote')}>
        <Field multiline value={draftA} onChangeText={setDraftA} placeholder={t('m.ev.notePh')} />
        <Btn
          label={t('m.ev.addNoteBtn')}
          icon="note-plus-outline"
          onPress={saveNote}
          disabled={!draftA.trim()}
        />
      </Sheet>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.canvas },
  noPhoto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: theme.gutter,
    paddingVertical: 12,
    backgroundColor: theme.color.paper,
  },
  thumbs: { gap: 8, paddingHorizontal: theme.gutter, paddingTop: 8 },
  thumb: {
    width: 48,
    height: 56,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: theme.color.paper,
  },
  thumbSel: { borderColor: theme.color.ink },
  tools: { paddingHorizontal: theme.gutter, paddingVertical: 8, gap: 6 },
  toolRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  colors: { flexDirection: 'row', gap: 12 },
  dotRing: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotRingSel: { borderColor: theme.color.text },
  dot: { width: 26, height: 26, borderRadius: 13 },
  pad: { paddingHorizontal: theme.gutter },
  marksRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48 },
  marksText: { fontSize: theme.font.support, fontWeight: '700' },
  criterion: {
    gap: 8,
    paddingTop: 10,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: theme.color.border,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { flex: 1, fontSize: 17, fontWeight: '800' },
  hintBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.color.hintBg,
  },
  hintText: { fontSize: theme.font.support, fontWeight: '800', color: theme.color.hintText },
  meta: { fontSize: theme.font.support, color: theme.color.textMuted },
  levels: {
    flexDirection: 'row',
    borderRadius: theme.radius.sm,
    borderWidth: 1.5,
    borderColor: theme.color.control,
    overflow: 'hidden',
  },
  // Android draws square corners if a background is added after mount, so start with a clear one.
  level: {
    flex: 1,
    minHeight: 58,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  levelEdge: { borderLeftWidth: 1, borderLeftColor: theme.color.control },
  levelUnder: { backgroundColor: theme.color.levelSoft },
  levelOn: { backgroundColor: theme.color.level },
  onLevel: { color: theme.color.onPrimary },
  levelNum: { fontSize: 17, fontWeight: '800' },
  levelLabel: {
    fontSize: theme.font.small,
    fontWeight: '600',
    color: theme.color.text,
    paddingHorizontal: 2,
  },
  descriptor: { fontSize: theme.font.support, color: theme.color.text, lineHeight: 23 },
  feedback: { gap: 12, paddingTop: 14 },
  sectionTitle: { fontSize: theme.font.title, fontWeight: '800' },
  attachBtns: { flexDirection: 'row', justifyContent: 'space-between' },
  attRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56 },
  attThumb: { width: 48, height: 48, borderRadius: theme.radius.picture },
  attIcon: { alignItems: 'center', justifyContent: 'center', backgroundColor: theme.color.paper },
  name: { fontSize: theme.font.body, fontWeight: '700' },
  deleteRow: {
    flexDirection: 'row',
    alignSelf: 'center',
    alignItems: 'center',
    gap: 6,
    minHeight: 48,
    paddingHorizontal: 16,
    marginTop: 16,
  },
  deleteText: { fontSize: theme.font.support, fontWeight: '700', color: theme.color.danger },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  steps: { flex: 1, flexDirection: 'row', gap: 4 },
  step: { flex: 1, height: 6, borderRadius: 3, backgroundColor: theme.color.sunken },
  stepOn: { backgroundColor: theme.color.level },
  progressText: { fontSize: theme.font.small, fontWeight: '700' },
  status: { fontSize: theme.font.small, fontWeight: '600', marginTop: -4 },
  saveRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sheetH: { fontSize: theme.font.support, fontWeight: '800', marginTop: 6 },
  ask: {
    gap: 2,
    padding: 14,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.color.paper,
  },
  askHead: { fontSize: theme.font.small, fontWeight: '800', color: theme.color.textSoft },
  askText: { fontSize: theme.font.body, fontWeight: '700', lineHeight: 24 },
  hintLevel: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
    borderRadius: theme.radius.sm,
    borderWidth: 2,
    borderColor: theme.color.border,
    backgroundColor: 'transparent',
  },
  hintLevelOn: { borderColor: theme.color.level, backgroundColor: theme.color.levelSoft },
  hintLevelNum: { fontSize: 17, fontWeight: '800' },
});
