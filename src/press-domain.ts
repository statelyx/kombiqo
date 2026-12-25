import { Category } from './domain';

export const STUDIO_URL = 'https://kombiqo-studio.statelyx.workers.dev/studio';
export const pressDisclosure = 'Ütüle dediğinde kıyafetin arka planı silinmiş, küçültülmüş görseli Kombiqo stüdyo servisine ve Cloudflare Workers AI üzerinde çalışan Black Forest Labs FLUX.2 yapay zekâ modeline gönderilir. Odan, gardırobun ve profilin gönderilmez. Kombiqo görseli saklamaz.';
const KINDS: Record<Category, string> = { 'Üstler': 'top', 'Altlar': 'bottom', 'Dış giyim': 'outerwear', 'Elbiseler': 'dress', 'Ayakkabılar': 'shoes', 'Çantalar': 'bag', 'Aksesuarlar': 'accessory' };
const MESSAGES: Record<string, string> = {
  'daily-limit': 'Bugünkü ücretsiz ütüleme hakkı doldu. Temizlenmiş fotoğrafınla devam edebilir, yarın tekrar deneyebilirsin.',
  'personal-limit': 'Bugünlük ütüleme hakkını kullandın. Temizlenmiş fotoğrafınla devam edebilir, yarın tekrar deneyebilirsin.',
  refused: 'Servis bu görseli ütülemedi. Bu genelde büyük marka logolarında olur. Temizlenmiş fotoğrafınla devam edebilirsin.',
};
export class PressError extends Error {
  /** The service would not draw this very item, mostly because of a large logo. A lookalike may still work. */
  constructor(message: string, readonly refused = false) { super(message); }
}
/** What a lookalike must share with the item when an exact picture is not possible. */
export type Similar = { subtype?: string; colorName: string };

/** Sends one cleaned garment picture and returns the pressed JPEG as a data URL. */
export async function requestPress(image: string, backdrop: string, category: Category, signal: AbortSignal, request: typeof fetch = fetch): Promise<string> {
  let response: Response, value: { image?: unknown; error?: unknown };
  try {
    response = await request(STUDIO_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: KINDS[category], backdrop, image }), signal });
    value = await response.json();
  } catch { throw new PressError('Ütüleme servisine ulaşılamadı. İnternetini kontrol edip tekrar dene.'); }
  if (!response.ok || typeof value?.image !== 'string' || !/^[A-Za-z0-9+/]{100,}={0,2}$/.test(value.image)) {
    throw new PressError(MESSAGES[String(value?.error)] ?? 'Ütüleme şu an yapılamadı. Biraz sonra tekrar dene.', value?.error === 'refused');
  }
  return `data:image/jpeg;base64,${value.image}`;
}
