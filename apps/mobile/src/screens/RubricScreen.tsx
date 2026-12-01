import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { levelLabel } from '@progressflow/shared';
import type { CriterionGuide, PerformanceLevel } from '@progressflow/shared';
import { useRubric } from '../hooks';
import { useLang } from '../lang';
import { newId, useStore } from '../store';
import { theme } from '../theme';
import {
  Btn,
  Card,
  CircleBtn,
  Field,
  Header,
  PageTitle,
  Icon,
  IconDisc,
  Sheet,
} from '../components/ui';
import { Text } from '../components/Type';

const ICONS = [
  'grid',
  'palette-outline',
  'brush',
  'lightbulb-on-outline',
  'shape-outline',
  'format-color-fill',
  'pencil-ruler',
  'image-filter-center-focus',
  'cube-outline',
  'layers-outline',
  'star-outline',
  'heart-outline',
  'puzzle-outline',
  'book-open-variant',
  'hand-back-right-outline',
  'clock-outline',
  'target',
  'flower-outline',
];
const LEVELS: PerformanceLevel[] = [1, 2, 3, 4];
const MAX = 8;

const blank = (): CriterionGuide => ({
  key: `c_${newId().slice(0, 8).replace(/-/g, '')}`,
  name: '',
  icon: 'star-outline',
  // Kept because the stored and synced rubric has a colour; the interface no longer uses it.
  color: '#2340B0',
  tagline: '',
  lookFor: [],
  askStudent: '',
  levels: { 1: '', 2: '', 3: '', 4: '' },
});

/** The teacher's rubric: add, rename, reorder and remove criteria, and write what each level looks like. */
export function RubricScreen({ onBack }: { onBack?: () => void }) {
  const { data, setRubric } = useStore();
  const { t, lang } = useLang();
  const rubric = useRubric();
  const [editing, setEditing] = useState<CriterionGuide | null>(null);
  const [isNew, setIsNew] = useState(false);

  const customised = !!data.rubric;
  const used = (key: string) => data.submissions.filter((x) => x.scores[key] !== undefined).length;

  function move(i: number, by: -1 | 1) {
    const j = i + by;
    if (j < 0 || j >= rubric.length) return;
    const next = [...rubric];
    [next[i], next[j]] = [next[j]!, next[i]!];
    setRubric(next);
  }

  function remove(g: CriterionGuide) {
    if (rubric.length <= 1) return Alert.alert(t('rb.lastTitle'), t('rb.lastBody'));
    const n = used(g.key);
    Alert.alert(
      t('rb.removeTitle', { name: g.name }),
      n ? t('rb.removeBodyUsed', { n }) : t('rb.removeBody'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('rb.remove'),
          style: 'destructive',
          onPress: () => setRubric(rubric.filter((x) => x.key !== g.key)),
        },
      ],
    );
  }

  function save() {
    if (!editing) return;
    const g: CriterionGuide = {
      ...editing,
      name: editing.name.trim(),
      tagline: editing.tagline.trim(),
      askStudent: editing.askStudent.trim(),
      levels: Object.fromEntries(LEVELS.map((l) => [l, editing.levels[l].trim()])) as Record<
        PerformanceLevel,
        string
      >,
    };
    if (!g.name) return Alert.alert(t('rb.needName'));
    if (rubric.some((x) => x.key !== g.key && x.name.toLowerCase() === g.name.toLowerCase()))
      return Alert.alert(t('rb.dupName', { name: g.name }));
    setRubric(isNew ? [...rubric, g] : rubric.map((x) => (x.key === g.key ? g : x)));
    setEditing(null);
  }

  const patch = (p: Partial<CriterionGuide>) => setEditing((e) => (e ? { ...e, ...p } : e));

  return (
    <View style={s.root}>
      <Header {...(onBack ? { onBack } : {})} />
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <PageTitle title={t('rb.title')} subtitle={t('rb.sub', { n: rubric.length })} />
        <Text style={s.meta}>{t('rb.intro')}</Text>
        {rubric.map((g, i) => (
          <Card key={g.key} flush>
            <Pressable
              onPress={() => {
                setIsNew(false);
                setEditing(g);
              }}
              accessibilityRole="button"
              accessibilityLabel={`${t('rb.edit')}: ${g.name}`}
              style={({ pressed }) => [s.card, pressed && { backgroundColor: theme.color.surface }]}
            >
              <IconDisc name={g.icon} />
              <View style={{ flex: 1 }}>
                <Text style={s.name}>{g.name}</Text>
                <Text style={s.meta} numberOfLines={2}>
                  {g.tagline || t('rb.noTagline')}
                </Text>
              </View>
              <Icon name="pencil-outline" size={20} color={theme.color.textMuted} />
            </Pressable>
            <View style={s.actions}>
              <CircleBtn
                plain
                size={44}
                icon="arrow-up"
                label={`${t('kinds.up')}: ${g.name}`}
                disabled={i === 0}
                onPress={() => move(i, -1)}
              />
              <CircleBtn
                plain
                size={44}
                icon="arrow-down"
                label={`${t('kinds.down')}: ${g.name}`}
                disabled={i === rubric.length - 1}
                onPress={() => move(i, 1)}
              />
              <View style={{ flex: 1 }} />
              <CircleBtn
                plain
                size={44}
                icon="trash-can-outline"
                color={theme.color.danger}
                label={`${t('rb.remove')}: ${g.name}`}
                onPress={() => remove(g)}
              />
            </View>
          </Card>
        ))}
        <Btn
          label={t('rb.add')}
          icon="plus"
          kind="outline"
          disabled={rubric.length >= MAX}
          onPress={() => {
            setIsNew(true);
            setEditing(blank());
          }}
        />
        {rubric.length >= MAX && <Text style={s.meta}>{t('rb.max', { n: MAX })}</Text>}
        {customised && (
          <Btn
            label={t('rb.reset')}
            icon="restore"
            kind="ghost"
            onPress={() =>
              Alert.alert(t('rb.resetTitle'), t('rb.resetBody'), [
                { text: t('common.cancel'), style: 'cancel' },
                { text: t('rb.reset'), style: 'destructive', onPress: () => setRubric(null) },
              ])
            }
          />
        )}
      </ScrollView>

      <Sheet
        visible={!!editing}
        onClose={() => setEditing(null)}
        title={isNew ? t('rb.addTitle') : t('rb.editTitle')}
      >
        {editing && (
          <>
            <Field
              label={t('rb.name')}
              value={editing.name}
              onChangeText={(name) => patch({ name })}
              placeholder={t('rb.namePh')}
              maxLength={40}
            />
            <Field
              label={t('rb.tagline')}
              value={editing.tagline}
              onChangeText={(tagline) => patch({ tagline })}
              placeholder={t('rb.taglinePh')}
              maxLength={80}
            />

            <Text style={s.label}>{t('rb.icon')}</Text>
            <View style={s.grid}>
              {ICONS.map((ic) => (
                <Pressable
                  key={ic}
                  onPress={() => patch({ icon: ic })}
                  style={[
                    s.pick,
                    editing.icon === ic && {
                      borderColor: theme.color.primary,
                      backgroundColor: theme.color.surface,
                    },
                  ]}
                  accessibilityLabel={ic}
                  accessibilityState={{ selected: editing.icon === ic }}
                >
                  <Icon
                    name={ic}
                    color={editing.icon === ic ? theme.color.primary : theme.color.textMuted}
                  />
                </Pressable>
              ))}
            </View>

            <Text style={s.label}>{t('rb.levels')}</Text>
            {LEVELS.map((l) => (
              <Field
                key={l}
                label={`${l} · ${levelLabel(lang, l)}`}
                multiline
                maxLength={400}
                value={editing.levels[l]}
                onChangeText={(x) => patch({ levels: { ...editing.levels, [l]: x } })}
                placeholder={t('rb.levelPh')}
              />
            ))}
            <Field
              label={t('rb.ask')}
              value={editing.askStudent}
              onChangeText={(askStudent) => patch({ askStudent })}
              placeholder={t('rb.askPh')}
            />
            <Btn label={t('rb.save')} icon="check" onPress={save} />
          </>
        )}
      </Sheet>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.canvas },
  content: { padding: theme.gutter, gap: 12, paddingBottom: theme.space.xl },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: theme.space.md },
  name: { fontSize: theme.font.body, fontWeight: '700' },
  meta: { fontSize: theme.font.support, color: theme.color.textMuted },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    borderTopWidth: 1,
    borderTopColor: theme.color.border,
  },
  label: { fontSize: theme.font.support, fontWeight: '600', color: theme.color.textSoft },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pick: {
    width: 48,
    height: 48,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: theme.color.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
