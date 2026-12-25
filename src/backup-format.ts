import { AppData, Garment, createBackup } from './domain';

// A device backup is a text file read line by line, so a large wardrobe never has to fit in memory.
// Line 1: the backup record, kept ASCII-only. Every following line: photo file name, tab, base64 bytes.

const PHOTO_FIELDS = ['image', 'originalImage', 'secondImage', 'secondOriginal'] as const;

export function photosOf(data: AppData): string[] {
  return [...new Set(data.items.flatMap(item => PHOTO_FIELDS.map(field => item[field])).filter((image): image is string => !!image))];
}

// Points every photo at its new location. A photo that cannot be resolved is dropped instead of
// leaving a broken reference: the garment falls back to its original photo, then to its drawing.
export function replacePhotos(data: AppData, resolve: (image: string) => string | undefined): { data: AppData; missing: number } {
  const resolved = new Map(photosOf(data).map(image => [image, resolve(image)]));
  const lookup = (image?: string) => image ? resolved.get(image) : undefined;
  const items = data.items.map(item => {
    if (!PHOTO_FIELDS.some(field => item[field])) return item;
    const next: Garment = { ...item };
    for (const field of PHOTO_FIELDS) if (item[field]) next[field] = lookup(item[field]);
    if (item.image && !next.image) { next.image = next.originalImage; next.cutout = false; next.studio = false; next.similar = false; next.brush = undefined; }
    if (item.secondImage && !next.secondImage) { next.secondImage = next.secondOriginal; next.secondCutout = false; }
    if (!next.secondImage) next.preferredAngle = 'main';
    return next;
  });
  return { data: { ...data, items }, missing: [...resolved.values()].filter(value => !value).length };
}

export function backupHeader(data: AppData, photos: number): string {
  const record = { ...JSON.parse(createBackup(data)), photos };
  return JSON.stringify(record).replace(/[\u007f-\uffff]/g, char => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`);
}

export function photoCount(header: string): number {
  const count = JSON.parse(header).photos;
  return Number.isSafeInteger(count) && count > 0 ? count : 0;
}

export function parsePhotoLine(line: string): { name: string; type: 'png' | 'jpeg'; base64: string } {
  const match = /^([a-zA-Z0-9-]+\.(jpg|png))\t([A-Za-z0-9+/]+={0,2})$/.exec(line);
  if (!match) throw new Error('Yedekteki bir fotoğraf okunamadı. Gardırobun değiştirilmedi.');
  return { name: match[1], type: match[2] === 'png' ? 'png' : 'jpeg', base64: match[3] };
}

const SLICE = 8192;
export function* readLines(read: (length: number) => Uint8Array, chunkSize = 262144): Generator<string> {
  let parts: string[] = [];
  for (let bytes = read(chunkSize); bytes.length; bytes = read(chunkSize)) {
    let text = '';
    for (let start = 0; start < bytes.length; start += SLICE) text += String.fromCharCode(...bytes.subarray(start, start + SLICE));
    const pieces = text.split('\n');
    for (const piece of pieces.slice(0, -1)) { parts.push(piece); yield parts.join(''); parts = []; }
    parts.push(pieces[pieces.length - 1]);
  }
  const rest = parts.join('');
  if (rest) yield rest;
}
