// Nur für die Entwicklungsvorschau im Browser: Video als Download.
let blob: Blob | null = null;

export const hasVideo = () => blob !== null;
export async function saveVideo(chunks: string[]) {
  blob = new Blob(chunks.map((c) => Uint8Array.from(atob(c), (x) => x.charCodeAt(0))), { type: 'video/mp4' });
}
export async function shareVideo() {
  if (!blob) return;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'mission-mailand-the-race.mp4';
  link.click();
}
export const deleteVideo = () => {
  blob = null;
};
