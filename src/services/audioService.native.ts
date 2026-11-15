import { Audio } from 'expo-av';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { AudioAttachmentResult, AudioService } from './audioTypes';

const ROUTINES_AUDIO_DIR = `${FileSystem.documentDirectory ?? ''}routines/`;

async function ensureAudioDir(): Promise<void> {
  if (!FileSystem.documentDirectory) return;
  const info = await FileSystem.getInfoAsync(ROUTINES_AUDIO_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(ROUTINES_AUDIO_DIR, {
      intermediates: true,
    });
  }
}

class NativeAudioService implements AudioService {
  private recording: Audio.Recording | null = null;
  private sound: Audio.Sound | null = null;

  async startRecording(): Promise<void> {
    await this.stopPlayback();
    const perm = await Audio.requestPermissionsAsync();
    if (!perm.granted) {
      throw new Error('مجوز دسترسی به میکروفون داده نشد.');
    }

    await Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      playsInSilentModeIOS: true,
    });

    const { recording } = await Audio.Recording.createAsync(
      Audio.RecordingOptionsPresets.HIGH_QUALITY
    );
    this.recording = recording;
  }

  async stopRecording(): Promise<AudioAttachmentResult> {
    if (!this.recording) {
      throw new Error('ضبط فعالی وجود ندارد.');
    }
    await this.recording.stopAndUnloadAsync();
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      playsInSilentModeIOS: true,
    });

    const tempUri = this.recording.getURI();
    this.recording = null;

    if (!tempUri) {
      throw new Error('فایل صوتی ضبط‌شده یافت نشد.');
    }

    await ensureAudioDir();
    const ext = tempUri.split('.').pop() || 'm4a';
    const fileName = `voice_${Date.now()}.${ext}`;
    const destUri = `${ROUTINES_AUDIO_DIR}${fileName}`;

    await FileSystem.copyAsync({
      from: tempUri,
      to: destUri,
    });

    return {
      uri: destUri,
      label: `صدای ضبط‌شده (${fileName})`,
    };
  }

  async cancelRecording(): Promise<void> {
    if (!this.recording) return;
    try {
      await this.recording.stopAndUnloadAsync();
    } catch {
      // Ignore unload error
    }
    this.recording = null;
  }

  async pickAudioFile(): Promise<AudioAttachmentResult | null> {
    const result = await DocumentPicker.getDocumentAsync({
      type: 'audio/*',
      copyToCacheDirectory: true,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return null;
    }

    const asset = result.assets[0];
    await ensureAudioDir();
    const safeName = (asset.name || `audio_${Date.now()}.mp3`).replace(
      /[^a-zA-Z0-9._-]/g,
      '_'
    );
    const destUri = `${ROUTINES_AUDIO_DIR}${Date.now()}_${safeName}`;

    await FileSystem.copyAsync({
      from: asset.uri,
      to: destUri,
    });

    return {
      uri: destUri,
      label: asset.name || 'فایل صوتی انتخابی',
    };
  }

  async createSampleTone(): Promise<AudioAttachmentResult> {
    throw new Error('روی گوشی از دکمه ضبط میکروفون یا انتخاب فایل استفاده کنید.');
  }

  async playAudio(uri: string, onEnded?: () => void): Promise<void> {
    await this.stopPlayback();
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      playsInSilentModeIOS: true,
    });

    const { sound } = await Audio.Sound.createAsync(
      { uri },
      { shouldPlay: true }
    );
    this.sound = sound;

    sound.setOnPlaybackStatusUpdate((status) => {
      if (status.isLoaded && status.didJustFinish) {
        this.stopPlayback().catch(() => {});
        onEnded?.();
      }
    });
  }

  async stopPlayback(): Promise<void> {
    if (this.sound) {
      try {
        await this.sound.stopAsync();
        await this.sound.unloadAsync();
      } catch {
        // Ignore already unloaded sound
      }
      this.sound = null;
    }
  }

  async deleteAudioFile(uri: string): Promise<void> {
    if (!uri) return;
    try {
      const info = await FileSystem.getInfoAsync(uri);
      if (info.exists) {
        await FileSystem.deleteAsync(uri, { idempotent: true });
      }
    } catch {
      // Ignore deletion errors
    }
  }
}

export const audioService: AudioService = new NativeAudioService();
