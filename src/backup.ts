import type { AppData } from './domain';

// Browser preview: no access to the device file system, so the clipboard carries the backup text.
// The app offers clipboard based backup and restore whenever this flag is false.

export const backupFilesAvailable = false;
export type PickedBackup = { data: AppData; restore: () => Promise<{ data: AppData; missing: number }> };

export async function shareBackupFile(_data: AppData, _stamp: string): Promise<{ missing: number }> {
  throw new Error('Tarayıcı önizlemesinde yedek dosyası oluşturulamaz. Yedeği panoya kopyalayabilirsin.');
}

export async function pickBackup(): Promise<PickedBackup | null> {
  throw new Error('Tarayıcı önizlemesinde yedek dosyası seçilemez. Panodaki yedekle geri yükleyebilirsin.');
}

export function clearBackupFiles(): void {}
