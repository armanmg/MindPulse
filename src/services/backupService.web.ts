import { BackupFileService } from './backupTypes';

class WebBackupFileService implements BackupFileService {
  async exportJsonFile(
    fileName: string,
    jsonContent: string
  ): Promise<boolean> {
    if (typeof document === 'undefined') return false;
    try {
      const blob = new Blob([jsonContent], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      return true;
    } catch {
      return false;
    }
  }

  async pickJsonFile(): Promise<{ fileName: string; content: string } | null> {
    if (typeof document === 'undefined') return null;

    return new Promise((resolve, reject) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json,application/json,text/plain';
      input.style.display = 'none';
      document.body.appendChild(input);

      let settled = false;
      const cleanup = () => {
        if (input.parentNode) {
          input.parentNode.removeChild(input);
        }
      };

      input.onchange = async () => {
        settled = true;
        const file = input.files?.[0];
        cleanup();
        if (!file) {
          resolve(null);
          return;
        }
        try {
          const text = await file.text();
          resolve({ fileName: file.name, content: text });
        } catch (err) {
          reject(err);
        }
      };

      input.oncancel = () => {
        if (!settled) {
          settled = true;
          cleanup();
          resolve(null);
        }
      };

      input.click();
    });
  }

  async copyToClipboard(text: string): Promise<boolean> {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
      if (typeof document !== 'undefined') {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
      }
    } catch {
      return false;
    }
    return false;
  }
}

export const backupFileService: BackupFileService = new WebBackupFileService();
