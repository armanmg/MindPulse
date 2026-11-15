import { AudioAttachmentResult, AudioService } from './audioTypes';

const IDB_NAME = 'mindpulse_audio_db';
const IDB_STORE = 'audio_blobs';

function openAudioIDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB در این مرورگر پشتیبانی نمی‌شود.'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveBlobToIDB(key: string, blob: Blob): Promise<void> {
  const db = await openAudioIDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(blob, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getBlobFromIDB(key: string): Promise<Blob | null> {
  const db = await openAudioIDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const req = tx.objectStore(IDB_STORE).get(key);
    req.onsuccess = () => resolve((req.result as Blob) ?? null);
    req.onerror = () => reject(req.error);
  });
}

async function deleteBlobFromIDB(key: string): Promise<void> {
  const db = await openAudioIDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Generates a gentle 2.5-second calming chime WAV Blob for effortless web preview testing.
 */
function buildCalmingChimeWav(): Blob {
  const sampleRate = 22050;
  const durationSec = 2.4;
  const numSamples = Math.floor(sampleRate * durationSec);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i += 1) {
      view.setUint8(offset + i, s.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  // Soft C5 + E5 + G5 harmonic bell
  for (let i = 0; i < numSamples; i += 1) {
    const t = i / sampleRate;
    const envelope = Math.exp(-1.6 * t) * Math.min(1, t * 25);
    const wave =
      0.5 * Math.sin(2 * Math.PI * 523.25 * t) +
      0.3 * Math.sin(2 * Math.PI * 659.25 * t) +
      0.2 * Math.sin(2 * Math.PI * 783.99 * t);
    const sample = Math.max(-1, Math.min(1, wave * envelope * 0.55));
    view.setInt16(44 + i * 2, sample * 0x7fff, true);
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

class WebAudioService implements AudioService {
  private mediaRecorder: MediaRecorder | null = null;
  private mediaStream: MediaStream | null = null;
  private chunks: BlobPart[] = [];
  private activeAudio: HTMLAudioElement | null = null;
  private activeObjectUrl: string | null = null;

  async startRecording(): Promise<void> {
    await this.stopPlayback();
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      throw new Error(
        'میکروفون در این پیش‌نمایش در دسترس نیست — از «آپلود فایل صوتی» یا «نمونه صدای تستی» استفاده کنید.'
      );
    }

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.mediaStream = stream;
    this.chunks = [];

    const recorder = new MediaRecorder(stream);
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        this.chunks.push(e.data);
      }
    };
    recorder.start();
    this.mediaRecorder = recorder;
  }

  async stopRecording(): Promise<AudioAttachmentResult> {
    if (!this.mediaRecorder) {
      throw new Error('ضبط فعالی وجود ندارد.');
    }

    const recorder = this.mediaRecorder;
    const blob: Blob = await new Promise((resolve) => {
      recorder.onstop = () => {
        const mime = recorder.mimeType || 'audio/webm';
        resolve(new Blob(this.chunks, { type: mime }));
      };
      recorder.stop();
    });

    this.cleanupStream();
    this.mediaRecorder = null;

    const key = `voice_${Date.now()}`;
    await saveBlobToIDB(key, blob);
    return {
      uri: `idb://${key}|صدای ضبط‌شده`,
      label: 'صدای ضبط‌شده',
    };
  }

  async cancelRecording(): Promise<void> {
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      try {
        this.mediaRecorder.stop();
      } catch {
        // Ignore
      }
    }
    this.mediaRecorder = null;
    this.chunks = [];
    this.cleanupStream();
  }

  private cleanupStream(): void {
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((t) => t.stop());
      this.mediaStream = null;
    }
  }

  async pickAudioFile(): Promise<AudioAttachmentResult | null> {
    if (typeof document === 'undefined') return null;

    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'audio/*';
      input.style.display = 'none';
      document.body.appendChild(input);

      input.onchange = async () => {
        const file = input.files?.[0];
        document.body.removeChild(input);
        if (!file) {
          resolve(null);
          return;
        }
        const key = `upload_${Date.now()}`;
        await saveBlobToIDB(key, file);
        resolve({
          uri: `idb://${key}|${file.name}`,
          label: file.name,
        });
      };

      input.oncancel = () => {
        document.body.removeChild(input);
        resolve(null);
      };

      input.click();
    });
  }

  async createSampleTone(): Promise<AudioAttachmentResult> {
    const wavBlob = buildCalmingChimeWav();
    const key = `sample_${Date.now()}`;
    await saveBlobToIDB(key, wavBlob);
    return {
      uri: `idb://${key}|زنگ آرامش‌بخش (نمونه تستی)`,
      label: 'زنگ آرامش‌بخش (نمونه تستی)',
    };
  }

  async playAudio(uri: string, onEnded?: () => void): Promise<void> {
    await this.stopPlayback();
    let playUrl = uri;

    if (uri.startsWith('idb://')) {
      const raw = uri.slice('idb://'.length);
      const key = raw.split('|')[0];
      const blob = await getBlobFromIDB(key);
      if (!blob) {
        throw new Error('فایل صوتی در حافظه مرورگر یافت نشد.');
      }
      playUrl = URL.createObjectURL(blob);
      this.activeObjectUrl = playUrl;
    }

    const audio = new window.Audio(playUrl);
    this.activeAudio = audio;
    audio.onended = () => {
      this.stopPlayback().catch(() => {});
      onEnded?.();
    };
    await audio.play();
  }

  async stopPlayback(): Promise<void> {
    if (this.activeAudio) {
      try {
        this.activeAudio.pause();
        this.activeAudio.currentTime = 0;
      } catch {
        // Ignore
      }
      this.activeAudio = null;
    }
    if (this.activeObjectUrl) {
      URL.revokeObjectURL(this.activeObjectUrl);
      this.activeObjectUrl = null;
    }
  }

  async deleteAudioFile(uri: string): Promise<void> {
    if (uri.startsWith('idb://')) {
      const key = uri.slice('idb://'.length).split('|')[0];
      try {
        await deleteBlobFromIDB(key);
      } catch {
        // Ignore
      }
    }
  }
}

export const audioService: AudioService = new WebAudioService();
