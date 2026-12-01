import { moveMedia, newId, useStore } from '../store';
import { sizeOf, toFileUri } from './quality';

/**
 * Puts photos (from the camera, the document scanner or the gallery) into a
 * class's inbox. The image file is kept exactly as received.
 */
export function useIntake(classId: string) {
  const intake = useIntakeFor();
  return (uris: string[]) => intake(classId, uris);
}

/** The same, when the class is only known once the teacher picks it. */
export function useIntakeFor() {
  const { addInbox } = useStore();
  return async function intake(classId: string, uris: string[]): Promise<number> {
    const now = new Date().toISOString();
    const items = [];
    for (const raw of uris) {
      try {
        const src = toFileUri(raw);
        const { width, height } = await sizeOf(src);
        const uri = await moveMedia(src, 'inbox', 'jpg');
        items.push({ id: newId(), classId, uri, width, height, createdAt: now });
      } catch {
        // An unreadable file is skipped; the rest still go in.
      }
    }
    if (items.length) addInbox(items);
    return items.length;
  };
}
