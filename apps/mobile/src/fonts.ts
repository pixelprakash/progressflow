import { useFonts } from 'expo-font';
import { Manrope_400Regular } from '@expo-google-fonts/manrope/400Regular';
import { Manrope_500Medium } from '@expo-google-fonts/manrope/500Medium';
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { Manrope_800ExtraBold } from '@expo-google-fonts/manrope/800ExtraBold';
import { NotoSansDevanagari_400Regular } from '@expo-google-fonts/noto-sans-devanagari/400Regular';
import { NotoSansDevanagari_500Medium } from '@expo-google-fonts/noto-sans-devanagari/500Medium';
import { NotoSansDevanagari_600SemiBold } from '@expo-google-fonts/noto-sans-devanagari/600SemiBold';
import { NotoSansDevanagari_700Bold } from '@expo-google-fonts/noto-sans-devanagari/700Bold';
import { NotoSansDevanagari_800ExtraBold } from '@expo-google-fonts/noto-sans-devanagari/800ExtraBold';
import { NotoSansTelugu_400Regular } from '@expo-google-fonts/noto-sans-telugu/400Regular';
import { NotoSansTelugu_500Medium } from '@expo-google-fonts/noto-sans-telugu/500Medium';
import { NotoSansTelugu_600SemiBold } from '@expo-google-fonts/noto-sans-telugu/600SemiBold';
import { NotoSansTelugu_700Bold } from '@expo-google-fonts/noto-sans-telugu/700Bold';
import { NotoSansTelugu_800ExtraBold } from '@expo-google-fonts/noto-sans-telugu/800ExtraBold';

/**
 * One sans family, drawn for each script: Manrope for English, Noto Sans for Hindi and Telugu,
 * picked by the app's language. No serif. Characters a family lacks (a Telugu name while the
 * app is in English) fall back to the phone's own fonts.
 */
export function useLoadFonts(): boolean {
  const [loaded, error] = useFonts({
    'ui-en-400': Manrope_400Regular,
    'ui-en-500': Manrope_500Medium,
    'ui-en-600': Manrope_600SemiBold,
    'ui-en-700': Manrope_700Bold,
    'ui-en-800': Manrope_800ExtraBold,
    'ui-hi-400': NotoSansDevanagari_400Regular,
    'ui-hi-500': NotoSansDevanagari_500Medium,
    'ui-hi-600': NotoSansDevanagari_600SemiBold,
    'ui-hi-700': NotoSansDevanagari_700Bold,
    'ui-hi-800': NotoSansDevanagari_800ExtraBold,
    'ui-te-400': NotoSansTelugu_400Regular,
    'ui-te-500': NotoSansTelugu_500Medium,
    'ui-te-600': NotoSansTelugu_600SemiBold,
    'ui-te-700': NotoSansTelugu_700Bold,
    'ui-te-800': NotoSansTelugu_800ExtraBold,
  });
  // A font that fails to load must never keep the teacher out of the app.
  return loaded || !!error;
}

/** Headings are the same family, only heavier. */
export function useDisplayFont() {
  return { fontWeight: '800' as const };
}
