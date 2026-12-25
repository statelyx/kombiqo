import { Category } from './domain';

export const STUDIO_URL = 'https://kombiqo-studio.statelyx.workers.dev/studio';
export const pressDisclosure = 'İzin verirsen eklediğin kıyafetlerin arka planı silinmiş, küçültülmüş görselleri, türü ve rengi Kombiqo stüdyo servisine ve Cloudflare Workers AI üzerinde çalışan Black Forest Labs FLUX.2 yapay zekâ modeline gönderilir; mağaza görünümü orada hazırlanır. Odan, gardırobun ve profilin gönderilmez. Kombiqo görseli saklamaz.';
const KINDS: Record<Category, string> = { 'Üstler': 'top', 'Altlar': 'bottom', 'Dış giyim': 'outerwear', 'Elbiseler': 'dress', 'Ayakkabılar': 'shoes', 'Çantalar': 'bag', 'Aksesuarlar': 'accessory' };
const MESSAGES: Record<string, string> = {
  'daily-limit': 'Bugünkü ücretsiz görsel hakkı doldu. Parçanı kaydet; mağaza görünümü hak yenilenince kendiliğinden hazırlanacak.',
  'personal-limit': 'Bugünlük görsel hakkını kullandın. Parçanı kaydet; mağaza görünümü hak yenilenince kendiliğinden hazırlanacak.',
  refused: 'Servis bu ürünün görselini hazırlamadı. Bu genelde büyük marka logolarında olur.',
};
export class PressError extends Error {
  /**
   * refused: the service would not draw this very item, mostly because of a large logo. A lookalike may still work.
   * spent: the free pictures of the day are used up. Any other error is worth another try later.
   */
  constructor(message: string, readonly refused = false, readonly spent = false) { super(message); }
}
/** What a lookalike must share with the item when an exact picture is not possible. */
export type Similar = { subtype?: string; colorName: string };

/** How the finished picture shows the item: clothes on a hanger, shoes from the side, the rest as it lies. */
export const showing = (category: Category) => category === 'Ayakkabılar' ? 'shoes' : category === 'Çantalar' || category === 'Aksesuarlar' ? 'loose' : 'hung';

export type PressRequest = { image: string; backdrop: string; category: Category; worn?: boolean; similar?: Similar };
/** Sends one cleaned garment picture and returns the pressed JPEG as a data URL. */
export async function requestPress({ image, backdrop, category, worn = false, similar }: PressRequest, signal: AbortSignal, request: typeof fetch = fetch): Promise<string> {
  let response: Response, value: { image?: unknown; error?: unknown };
  try {
    response = await request(STUDIO_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: KINDS[category], backdrop, image, shop: true, worn, ...(similar && { similar: { type: similar.subtype, colour: similar.colorName } }) }), signal });
    value = await response.json();
  } catch { throw new PressError('Stüdyoya ulaşılamadı. Parçanı kaydedebilirsin; bağlantı gelince mağaza görünümü hazırlanır.'); }
  if (!response.ok || typeof value?.image !== 'string' || !/^[A-Za-z0-9+/]{100,}={0,2}$/.test(value.image)) {
    throw new PressError(MESSAGES[String(value?.error)] ?? 'Mağaza görünümü şu an hazırlanamadı. Parçanı kaydedebilirsin; sonra yeniden denenir.', value?.error === 'refused', /-limit$/.test(String(value?.error)));
  }
  return `data:image/jpeg;base64,${value.image}`;
}
