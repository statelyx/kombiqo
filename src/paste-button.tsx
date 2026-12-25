import React from 'react';
import { Platform, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Big } from './page-ui';
import { C, T } from './theme';

export type Pasted = { image?: string; text?: string };
// Apple's own button: pressing it is the permission, so iPhone does not ask again.
const NATIVE = Platform.OS === 'ios' && Clipboard.isPasteButtonAvailable;

/** Pastes a copied picture, or the link of a product. */
export function PasteButton({ onPaste, disabled = false }: { onPaste: (pasted: Pasted) => void; disabled?: boolean }) {
  async function read() {
    try {
      const image = await Clipboard.getImageAsync({ format: 'png' }).catch(() => null);
      if (image?.data) { onPaste({ image: image.data }); return; }
      onPaste({ text: await Clipboard.getStringAsync().catch(() => '') });
    } catch { onPaste({}); }
  }
  if (!NATIVE) return <Big secondary label="Yapıştır" icon="clipboard-outline" disabled={disabled} onPress={() => { void read(); }} />;
  return <View pointerEvents={disabled ? 'none' : 'auto'} style={{ opacity: disabled ? .45 : 1 }}><Clipboard.ClipboardPasteButton accessibilityLabel="Kopyaladığın görseli veya linki yapıştır" acceptedContentTypes={['image', 'url', 'plain-text']} imageOptions={{ format: 'png' }} displayMode="iconAndLabel" cornerStyle="large" backgroundColor={C.ink} foregroundColor={C.white}
    onPress={data => onPaste(data.type === 'image' ? { image: data.data } : { text: data.text })} style={{ width: '100%', height: 50, borderRadius: T.r(15) } as object} /></View>;
}
