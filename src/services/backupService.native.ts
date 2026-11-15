import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { BackupFileService } from './backupTypes';

class NativeBackupFileService implements BackupFileService {
  async exportJsonFile(
    fileName: string,
    jsonContent: string
  ): Promise<boolean> {
    const dir = FileSystem.cacheDirectory || FileSystem.documentDirectory;
    if (!dir) {
      throw new Error('مسیر ذخیره‌سازی فایل در دستگاه یافت نشد.');
    }

    const fileUri = `${dir}${fileName}`;
    await FileSystem.writeAsStringAsync(fileUri, jsonContent, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(fileUri, {
        mimeType: 'application/json',
        dialogTitle: 'ذخیره یا ارسال فایل پشتیبان نبض ذهن',
        UTI: 'public.json',
      });
      return true;
    }
    return false;
  }

  async pickJsonFile(): Promise<{ fileName: string; content: string } | null> {
    const res = await DocumentPicker.getDocumentAsync({
      type: ['application/json', 'text/plain', '*/*'],
      copyToCacheDirectory: true,
      multiple: false,
    });

    if (res.canceled || !res.assets || res.assets.length === 0) {
      return null;
    }

    const asset = res.assets[0];
    const content = await FileSystem.readAsStringAsync(asset.uri, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    return {
      fileName: asset.name || 'backup.json',
      content,
    };
  }

  async copyToClipboard(_text: string): Promise<boolean> {
    return false;
  }
}

export const backupFileService: BackupFileService =
  new NativeBackupFileService();
