import { useFonts } from 'expo-font';
import { AnekLatin_400Regular } from '@expo-google-fonts/anek-latin/400Regular';
import { AnekLatin_500Medium } from '@expo-google-fonts/anek-latin/500Medium';
import { AnekLatin_600SemiBold } from '@expo-google-fonts/anek-latin/600SemiBold';
import { AnekLatin_700Bold } from '@expo-google-fonts/anek-latin/700Bold';
import { AnekDevanagari_400Regular } from '@expo-google-fonts/anek-devanagari/400Regular';
import { AnekDevanagari_500Medium } from '@expo-google-fonts/anek-devanagari/500Medium';
import { AnekDevanagari_600SemiBold } from '@expo-google-fonts/anek-devanagari/600SemiBold';
import { AnekDevanagari_700Bold } from '@expo-google-fonts/anek-devanagari/700Bold';
import { AnekTelugu_400Regular } from '@expo-google-fonts/anek-telugu/400Regular';
import { AnekTelugu_500Medium } from '@expo-google-fonts/anek-telugu/500Medium';
import { AnekTelugu_600SemiBold } from '@expo-google-fonts/anek-telugu/600SemiBold';
import { AnekTelugu_700Bold } from '@expo-google-fonts/anek-telugu/700Bold';
import { TiroDevanagariHindi_400Regular } from '@expo-google-fonts/tiro-devanagari-hindi';
import { TiroTelugu_400Regular } from '@expo-google-fonts/tiro-telugu';
import { useLang } from './lang';

/**
 * The same families as the web: Anek for the interface, Tiro for headings, picked by the app's
 * language. Characters a family lacks (a Telugu name while the app is in English) fall back to
 * the phone's own fonts.
 */
export function useLoadFonts(): boolean {
  const [loaded, error] = useFonts({
    'anek-en-400': AnekLatin_400Regular,
    'anek-en-500': AnekLatin_500Medium,
    'anek-en-600': AnekLatin_600SemiBold,
    'anek-en-700': AnekLatin_700Bold,
    'anek-hi-400': AnekDevanagari_400Regular,
    'anek-hi-500': AnekDevanagari_500Medium,
    'anek-hi-600': AnekDevanagari_600SemiBold,
    'anek-hi-700': AnekDevanagari_700Bold,
    'anek-te-400': AnekTelugu_400Regular,
    'anek-te-500': AnekTelugu_500Medium,
    'anek-te-600': AnekTelugu_600SemiBold,
    'anek-te-700': AnekTelugu_700Bold,
    TiroDevanagariHindi: TiroDevanagariHindi_400Regular,
    TiroTelugu: TiroTelugu_400Regular,
  });
  // A font that fails to load must never keep the teacher out of the app.
  return loaded || !!error;
}

export function useDisplayFont() {
  const { lang } = useLang();
  return { fontFamily: lang === 'te' ? 'TiroTelugu' : 'TiroDevanagariHindi' };
}
