import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { APP_NAME } from '../appInfo';

/** Platform calls used to save a backup; injectable for tests. */
export interface BackupDeps {
  isNative: () => boolean;
  /** Writes a text file to the app's cache folder and returns its URI. */
  writeCacheFile: (name: string, text: string) => Promise<string>;
  /** Opens Android's share sheet for a file. */
  share: (uri: string) => Promise<void>;
  /** Browser download. */
  download: (name: string, text: string) => void;
}

export function backupFileName(now = new Date()): string {
  return `ev-training-ledger-backup-${now.toISOString().slice(0, 10)}.json`;
}

const defaultDeps: BackupDeps = {
  isNative: () => Capacitor.isNativePlatform(),
  async writeCacheFile(name, text) {
    const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    return uri;
  },
  async share(uri) {
    await Share.share({ title: `${APP_NAME} backup`, dialogTitle: 'Save or send the backup', files: [uri] });
  },
  download(name, text) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  },
};

/**
 * Saves a backup file. In the browser it downloads; in the Android app, whose
 * WebView ignores downloads, it writes the file and opens the share sheet
 * (Drive, Files, email...). Resolves 'canceled' if the share sheet was closed.
 */
export async function saveBackup(json: string, name: string, deps: BackupDeps = defaultDeps): Promise<'saved' | 'canceled'> {
  if (!deps.isNative()) {
    deps.download(name, json);
    return 'saved';
  }
  const uri = await deps.writeCacheFile(name, json);
  try {
    await deps.share(uri);
  } catch (e) {
    if (/cancel/i.test((e as Error).message ?? '')) return 'canceled';
    throw e;
  }
  return 'saved';
}
