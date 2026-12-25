import React, { useRef } from 'react';
import { File, Paths } from 'expo-file-system';
import { WebView } from 'react-native-webview';
import { PageFacts, READ_PAGE } from './product-link';
import type { LinkViewProps } from './link-view';
import { readImage } from './photo-input';

export const linkAvailable = true;
const list = (value: unknown) => Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : [];

/** The shop's own page, in sight of the person who opened it. What it publishes about the product is read once it is there. */
export function LinkView({ url, onFacts, onLoading, onFail }: LinkViewProps) {
  const view = useRef<WebView>(null);
  return <WebView ref={view} source={{ uri: url }} style={{ flex: 1 }} originWhitelist={['https://*', 'about:*']} setSupportMultipleWindows={false} allowsInlineMediaPlayback mediaPlaybackRequiresUserAction allowsBackForwardNavigationGestures geolocationEnabled={false}
    // Links that would open another app stay closed.
    onShouldStartLoadWithRequest={request => /^(https:|about:)/.test(request.url)}
    onLoadStart={() => onLoading(true)}
    onLoadEnd={() => { onLoading(false); view.current?.injectJavaScript(READ_PAGE); }}
    onError={onFail} onContentProcessDidTerminate={onFail}
    onMessage={event => {
      try {
        const value = JSON.parse(event.nativeEvent.data);
        if (!value || typeof value.url !== 'string' || !/^https:/.test(value.url)) return;
        const facts: PageFacts = { url: value.url, title: String(value.title ?? ''), refused: value.refused === true, meta: value.meta && typeof value.meta === 'object' ? Object.fromEntries(Object.entries(value.meta).filter((entry): entry is [string, string] => typeof entry[1] === 'string')) : {}, data: list(value.data), pictures: list(value.pictures) };
        onFacts(facts);
      } catch { /* Messages of the page itself are not ours. */ }
    }} />;
}

export async function downloadPicture(url: string): Promise<string> {
  const target = new File(Paths.cache, `urun-${Date.now()}`);
  try {
    const file = await File.downloadFileAsync(url, target, { idempotent: true });
    const { image, width, height } = await readImage(file.uri);
    if (Math.min(width, height) < 200) throw new Error('Bu görsel çok küçük. Başka bir görsel seç.');
    return image;
  } finally { if (target.exists) target.delete(); }
}
