export interface BackupFileService {
  exportJsonFile(fileName: string, jsonContent: string): Promise<boolean>;
  pickJsonFile(): Promise<{ fileName: string; content: string } | null>;
  copyToClipboard(text: string): Promise<boolean>;
}
