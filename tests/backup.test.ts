import { describe, expect, it, vi } from 'vitest';
import { backupFileName, saveBackup, type BackupDeps } from '../src/ui/backup';

function deps(native: boolean, share?: BackupDeps['share']): BackupDeps & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    isNative: () => native,
    writeCacheFile: vi.fn(async (name: string, text: string) => {
      calls.push(`write ${name} (${text.length} chars)`);
      return `file:///cache/${name}`;
    }),
    share: share ?? vi.fn(async (uri: string) => void calls.push(`share ${uri}`)),
    download: vi.fn((name: string) => void calls.push(`download ${name}`)),
  };
}

describe('backup', () => {
  it('names the file by date', () => {
    expect(backupFileName(new Date('2026-12-02T22:00:00Z'))).toBe('ev-training-ledger-backup-2026-12-02.json');
  });

  it('in the browser, downloads the file', async () => {
    const d = deps(false);
    expect(await saveBackup('{}', 'b.json', d)).toBe('saved');
    expect(d.calls).toEqual(['download b.json']);
  });

  it('in the Android app, writes the file and opens the share sheet (WebView ignores downloads)', async () => {
    const d = deps(true);
    expect(await saveBackup('{"a":1}', 'b.json', d)).toBe('saved');
    expect(d.calls).toEqual(['write b.json (7 chars)', 'share file:///cache/b.json']);
  });

  it('closing the share sheet without picking an app is not an error', async () => {
    const d = deps(true, async () => {
      throw new Error('Share canceled');
    });
    expect(await saveBackup('{}', 'b.json', d)).toBe('canceled');
  });

  it('other share errors are reported', async () => {
    const d = deps(true, async () => {
      throw new Error('No app can handle this');
    });
    await expect(saveBackup('{}', 'b.json', d)).rejects.toThrow('No app can handle this');
  });
});
