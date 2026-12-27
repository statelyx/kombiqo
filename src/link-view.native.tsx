import React, { useImperativeHandle, useRef } from 'react';
import { File, Paths } from 'expo-file-system';
import { WebView, WebViewProps } from 'react-native-webview';
import type { LinkViewProps, ShopRead, ShopViewProps } from './link-view';
import { OrderEntry, READ_ORDERS } from './order-read';
import { readImage } from './photo-input';
import { PageFacts, pageFacts, readPage } from './product-link';
import { C } from './theme';

export const linkAvailable = true;
const list = (value: unknown) => Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : [];
const message = (data: string) => { try { return JSON.parse(data); } catch { return undefined; } };
const COMMON: WebViewProps = { setSupportMultipleWindows: false, allowsInlineMediaPlayback: true, mediaPlaybackRequiresUserAction: true, allowsBackForwardNavigationGestures: true, geolocationEnabled: false, originWhitelist: ['https://*', 'about:*'] };
/** One question to the page. The answer is undefined when the page stays silent. */
function useAnswer<A>(patience: number) {
  const waiting = useRef<(answer?: A) => void>(undefined);
  return useRef({
    ask: (question: () => void) => new Promise<A | undefined>(resolve => {
      waiting.current?.();
      const timer = setTimeout(() => waiting.current?.(), patience);
      waiting.current = answer => { clearTimeout(timer); waiting.current = undefined; resolve(answer); };
      question();
    }),
    answer: (value: A) => { const open = !!waiting.current; waiting.current?.(value); return open; },
  }).current;
}

/** The shop's own page, in sight of the person who opened it. What it publishes about the product is read once it is there. */
export function LinkView({ ref, url, pass, onPlace, onFacts, onLoading, onFail }: LinkViewProps) {
  const view = useRef<WebView>(null), place = useRef(url), page = useAnswer<PageFacts>(5000);
  useImperativeHandle(ref, () => ({ read: () => page.ask(() => view.current?.injectJavaScript(readPage(true))), back: () => view.current?.goBack(), forward: () => view.current?.goForward() }), []);
  const look = () => view.current?.injectJavaScript(readPage(false));
  return <WebView {...COMMON} ref={view} source={{ uri: url }} style={{ flex: 1, backgroundColor: C.panel }}
    // Links that would open another app stay closed.
    // What a page embeds is part of it; only where the person goes is looked at.
    onShouldStartLoadWithRequest={request => /^(https:|about:)/.test(request.url) && (request.isTopFrame === false || pass(request.url))}
    onLoadStart={() => onLoading(true)}
    onLoadEnd={() => { onLoading(false); look(); }}
    // Many shops change the product without loading a new page.
    onNavigationStateChange={state => { if (/^https:/.test(state.url)) onPlace(state.url, state.canGoBack, state.canGoForward); if (state.url === place.current) return; place.current = state.url; if (!state.loading) look(); }}
    onError={onFail} onContentProcessDidTerminate={onFail}
    onMessage={event => { const facts = pageFacts(message(event.nativeEvent.data)); if (facts && !page.answer(facts)) onFacts(facts); }} />;
}

/**
 * A shop the person signs in to. The session lives only as long as this view, passwords stay between them and the shop,
 * and the page is read only when `read` is called.
 */
export function ShopView({ ref, url, onPlace, onLoading, onFail }: ShopViewProps) {
  const view = useRef<WebView>(null), page = useAnswer<PageFacts>(5000), orders = useAnswer<OrderEntry[]>(4000);
  useImperativeHandle(ref, () => ({
    read: async (): Promise<ShopRead | undefined> => {
      const facts = await page.ask(() => view.current?.injectJavaScript(readPage(true)));
      const entries = await orders.ask(() => view.current?.injectJavaScript(READ_ORDERS));
      return facts || entries ? { facts, entries: entries ?? [] } : undefined;
    },
    back: () => view.current?.goBack(),
  }), []);
  return <WebView {...COMMON} ref={view} source={{ uri: url }} style={{ flex: 1, backgroundColor: C.panel }} incognito
    onShouldStartLoadWithRequest={request => /^(https:|about:|blob:|data:)/.test(request.url)}
    onNavigationStateChange={state => { if (/^https:/.test(state.url)) onPlace(state.url); }}
    onLoadStart={() => onLoading(true)} onLoadEnd={() => onLoading(false)} onError={onFail} onContentProcessDidTerminate={onFail}
    onMessage={event => {
      const value = message(event.nativeEvent.data), facts = pageFacts(value);
      if (facts) { page.answer(facts); return; }
      if (value?.kombiqo !== 'orders' || !Array.isArray(value.entries)) return;
      orders.answer(value.entries.slice(0, 80).filter((entry: any): entry is OrderEntry => entry && typeof entry.image === 'string' && /^https:/.test(entry.image) && typeof entry.ratio === 'number').map((entry: OrderEntry) => ({ image: entry.image, alt: String(entry.alt ?? ''), lines: list(entry.lines), link: String(entry.link ?? ''), ratio: entry.ratio })));
    }} />;
}

export async function downloadPicture(url: string): Promise<string> {
  const target = new File(Paths.cache, `urun-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  try {
    const file = await File.downloadFileAsync(url, target, { idempotent: true });
    const { image, width, height } = await readImage(file.uri);
    if (Math.min(width, height) < 200) throw new Error('Bu görsel çok küçük. Başka bir görsel seç.');
    return image;
  } finally { if (target.exists) target.delete(); }
}
