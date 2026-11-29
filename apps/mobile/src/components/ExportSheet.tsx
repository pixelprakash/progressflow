import { useState } from 'react';
import { Alert, StyleSheet } from 'react-native';
import { LANGUAGE_NAMES } from '@progressflow/shared';
import type { TKey } from '@progressflow/shared';
import { useAuth } from '../auth';
import { useKinds, useRubric } from '../hooks';
import { useLang } from '../lang';
import { theme } from '../theme';
import { exportReport } from '../reports/share';
import type { ReportDoc, ReportEnv } from '../reports/model';
import type { ReportFormat } from '../reports/render';
import { Btn, OptionRow, Sheet } from './ui';
import { Text } from './Type';

const FORMATS: { id: ReportFormat; icon: string; name: TKey; hint: TKey }[] = [
  { id: 'pdf', icon: 'file-pdf-box', name: 'rep.fmt.pdf', hint: 'rep.fmt.pdfHint' },
  { id: 'docx', icon: 'file-word-outline', name: 'rep.fmt.docx', hint: 'rep.fmt.docxHint' },
  { id: 'xlsx', icon: 'file-excel-outline', name: 'rep.fmt.xlsx', hint: 'rep.fmt.xlsxHint' },
  { id: 'csv', icon: 'file-delimited-outline', name: 'rep.fmt.csv', hint: 'rep.fmt.csvHint' },
];

/** Everything a report builder needs from the app's current language, rubric and teacher. */
export function useReportEnv(): () => ReportEnv {
  const { t, lang } = useLang();
  const criteria = useRubric();
  const kinds = useKinds();
  const { current } = useAuth();
  return () => ({
    t,
    lang,
    criteria,
    kindLabel: kinds.label,
    fmtDate: (iso) =>
      new Date(iso).toLocaleDateString(
        lang === 'en' ? 'en-IN' : lang === 'hi' ? 'hi-IN' : 'te-IN',
        {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        },
      ),
    teacher: current ? { name: current.name, school: current.school } : null,
    now: new Date(),
  });
}

/** Choose a file format, then save or share the class or student report. */
export function ExportSheet({
  visible,
  onClose,
  title,
  build,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  build: () => ReportDoc;
}) {
  const { t, lang } = useLang();
  const [format, setFormat] = useState<ReportFormat>('pdf');
  const [busy, setBusy] = useState(false);

  async function go() {
    setBusy(true);
    try {
      await exportReport(build(), format, lang, title);
      onClose();
    } catch {
      Alert.alert(t('rep.failTitle'), t('rep.failBody'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      <Text style={s.meta}>{t('rep.chooseFormat')}</Text>
      {FORMATS.map((f) => (
        <OptionRow
          key={f.id}
          icon={f.icon}
          label={t(f.name)}
          detail={t(f.hint)}
          selected={format === f.id}
          onPress={() => setFormat(f.id)}
        />
      ))}
      <Text style={s.meta}>{t('rep.inLanguage', { lang: LANGUAGE_NAMES[lang] })}</Text>
      <Btn
        label={busy ? t('rep.preparing') : t('rep.share')}
        icon="share-variant-outline"
        onPress={() => void go()}
        disabled={busy}
      />
    </Sheet>
  );
}

const s = StyleSheet.create({
  meta: { fontSize: theme.font.support, color: theme.color.textMuted },
});
