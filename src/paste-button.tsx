import React, { useRef, useState } from 'react';
import { Platform } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Big } from './page-ui';

/** `unread`: a picture was copied, but the phone did not hand it over. */
export type Pasted = { image?: string; text?: string; unread?: boolean };
export const UNREAD = 'Kopyaladığın görseli okuyamadım. iPhone sorarsa “Yapıştırmaya İzin Ver”i seç. Yine olmazsa görseli galerine kaydedip oradan seç.';

export async function readClipboard(): Promise<Pasted> {
  const image = await Clipboard.getImageAsync({ format: 'png' }).catch(() => null);
  if (image?.data) return { image: image.data };
  const text = await Clipboard.getStringAsync().catch(() => '') || (Platform.OS === 'ios' ? await Clipboard.getUrlAsync().catch(() => null) : null) || '';
  return { text, unread: !text && await Clipboard.hasImageAsync().catch(() => false) };
}

/**
 * Pastes a copied picture, or the link of a product. Always our own button: Apple's paste control saves the permission
 * question, but iOS decides whether to draw it, and on an iPhone it left an empty place on this screen.
 */
export function PasteButton({ onPaste, disabled = false }: { onPaste: (pasted: Pasted) => void; disabled?: boolean }) {
  const reading = useRef(false), [waits, setWaits] = useState(false);
  async function read() {
    if (reading.current) return;
    reading.current = true; setWaits(true);
    try { onPaste(await readClipboard()); } finally { reading.current = false; setWaits(false); }
  }
  return <Big secondary label={waits ? 'Yapıştırılıyor…' : 'Yapıştır'} icon="clipboard-outline" disabled={disabled || waits} onPress={() => { void read(); }} />;
}
