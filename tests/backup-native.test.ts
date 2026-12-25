import { beforeEach, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ files: new Map<string, string>(), picked: '', shared: '' }));
vi.mock('expo-sharing', () => ({ isAvailableAsync: async () => true, shareAsync: async (uri: string) => { state.shared = uri; } }));
vi.mock('expo-file-system', () => {
  const join = (parts: any[]) => parts.map(part => part.uri ?? part).join('/');
  class Directory {
    uri: string; constructor(...parts: any[]) { this.uri = join(parts); }
    exists = true; create() {}
    delete() { for (const key of state.files.keys()) if (key.startsWith(`${this.uri}/`)) state.files.delete(key); }
  }
  class File {
    uri: string; constructor(...parts: any[]) { this.uri = join(parts); }
    static async pickFileAsync() { return { canceled: false, result: new File(state.picked) }; }
    get exists() { return state.files.has(this.uri); }
    create() { state.files.set(this.uri, ''); }
    write(value: string, options?: any) { state.files.set(this.uri, (options?.append ? state.files.get(this.uri) : '') + value); }
    delete() { state.files.delete(this.uri); }
    async base64() { return state.files.get(this.uri)!; }
    async text() { return state.files.get(this.uri)!; }
    open() {
      const bytes = new TextEncoder().encode(state.files.get(this.uri)!); let offset = 0;
      return { readBytes: (length: number) => { const part = bytes.slice(offset, offset + length); offset += part.length; return part; }, close() {} };
    }
  }
  return { Directory, File, FileMode: { ReadOnly: 'r' }, Paths: { document: 'file:///documents', cache: 'file:///cache' } };
});
import { clearBackupFiles, pickBackup, shareBackupFile } from '../src/backup.native';
import { photoUri } from '../src/photos.native';
import { DEMO_ITEMS, createBackup, emptyData } from '../src/domain';

const JPG = 'YWJj', PNG = 'ZGVm'.repeat(100000);
const item = { ...DEMO_ITEMS[0], id: 'mine', name: 'Çizgili gömlek İ', image: 'kombiqo-photo:cut.png', originalImage: 'kombiqo-photo:orig.jpg', cutout: true };
const wardrobe = { ...emptyData(), items: [item, DEMO_ITEMS[3]] };
beforeEach(() => {
  state.files.clear();
  state.files.set('file:///documents/kombiqo-photos/cut.png', PNG);
  state.files.set('file:///documents/kombiqo-photos/orig.jpg', JPG);
});
const photoFiles = () => [...state.files.keys()].filter(key => key.includes('/kombiqo-photos/'));
async function backupText() { await shareBackupFile(wardrobe, '2026-12-25'); return state.files.get(state.shared)!; }

it('brings photos back on a phone that has none of them', async () => {
  const text = await backupText();
  state.files.clear(); state.files.set('picked', text); state.picked = 'picked';
  const picked = (await pickBackup())!;
  expect(picked.data.items[0].name).toBe(item.name);
  expect(photoFiles()).toEqual([]);
  const { data, missing } = await picked.restore();
  expect(missing).toBe(0);
  expect(state.files.get(photoUri(data.items[0].image!))).toBe(PNG);
  expect(state.files.get(photoUri(data.items[0].originalImage!))).toBe(JPG);
  expect(data.items[0]).toMatchObject({ id: 'mine', cutout: true });
  expect(data.items[1]).toEqual(DEMO_ITEMS[3]);
});
it('refuses a cut-off file and leaves no stray photos', async () => {
  const text = await backupText();
  state.files.clear(); state.picked = 'picked';
  for (const damaged of [text.split('\n').slice(0, 2).join('\n'), text.replace(`orig.jpg\t${JPG}`, 'orig.jpg\t!!')]) {
    state.files.set('picked', damaged);
    await expect((await pickBackup())!.restore()).rejects.toThrow('değiştirilmedi');
    expect(photoFiles()).toEqual([]);
  }
});
it('still opens older backups, keeping photos that exist and dropping broken references', async () => {
  state.files.delete('file:///documents/kombiqo-photos/cut.png');
  state.files.set('picked', createBackup(wardrobe)); state.picked = 'picked';
  const { data, missing } = await (await pickBackup())!.restore();
  expect(missing).toBe(1);
  expect(data.items[0]).toMatchObject({ image: 'kombiqo-photo:orig.jpg', cutout: false });
});
it('rejects a file that is not a backup', async () => {
  state.files.set('picked', '{"photos":2}\n'); state.picked = 'picked';
  await expect(pickBackup()).rejects.toThrow();
});
it('clears every local backup copy without touching wardrobe photos', async () => {
  await backupText();
  state.files.set('file:///documents/kombiqo-yedekler/old.json', '{}');
  clearBackupFiles();
  expect([...state.files.keys()].filter(key => key.includes('yedek'))).toEqual([]);
  expect(photoFiles()).toHaveLength(2);
});
