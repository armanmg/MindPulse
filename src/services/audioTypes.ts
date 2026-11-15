export interface AudioAttachmentResult {
  uri: string;
  label: string;
}

export interface AudioService {
  startRecording(): Promise<void>;
  stopRecording(): Promise<AudioAttachmentResult>;
  cancelRecording(): Promise<void>;
  pickAudioFile(): Promise<AudioAttachmentResult | null>;
  createSampleTone(): Promise<AudioAttachmentResult>;
  playAudio(uri: string, onEnded?: () => void): Promise<void>;
  stopPlayback(): Promise<void>;
  deleteAudioFile(uri: string): Promise<void>;
}

export function extractAudioLabel(uri: string | null): string {
  if (!uri) return '';
  if (uri.startsWith('idb://')) {
    const parts = uri.slice('idb://'.length).split('|');
    return parts[1] || 'فایل صوتی پیوست‌شده';
  }
  const fileName = uri.split('/').pop() || 'فایل صوتی';
  return fileName;
}
