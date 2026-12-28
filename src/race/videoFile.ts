import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

const file = () => new File(Paths.document, 'mission-mailand-the-race.mp4');

export const hasVideo = () => file().exists;

/** Legt das fertige Video in der App ab, bis die Spieldaten gelöscht werden. */
export async function saveVideo(chunks: string[]) {
  const target = file();
  if (target.exists) target.delete();
  for (const chunk of chunks) await target.write(chunk, { encoding: 'base64', append: target.exists });
}

/** Öffnet das Teilen-Menü; dort steht „Video sichern“. */
export const shareVideo = () => Sharing.shareAsync(file().uri, { mimeType: 'video/mp4', UTI: 'public.mpeg-4' });

export function deleteVideo() {
  const target = file();
  if (target.exists) target.delete();
}
