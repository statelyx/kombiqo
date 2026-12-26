import type { Ref } from 'react';
import type { OrderEntry } from './order-read';
import { PageFacts } from './product-link';

// A shop's page can only be opened inside the iPhone and Android app.
export const linkAvailable = false;
export type LinkViewProps = { url: string; onFacts: (facts: PageFacts) => void; onLoading: (loading: boolean) => void; onFail: () => void };
export function LinkView(_props: LinkViewProps) { return null; }
export async function downloadPicture(_url: string): Promise<string> { throw new Error('Görsel bu cihazda indirilemez.'); }
export type ShopHandle = { read: () => void; back: () => void };
export type ShopViewProps = { ref?: Ref<ShopHandle>; url: string; onEntries: (entries: OrderEntry[]) => void; onPlace: (url: string) => void; onLoading: (loading: boolean) => void; onFail: () => void };
export function ShopView(_props: ShopViewProps) { return null; }
