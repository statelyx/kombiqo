// Kombiqo studio: turns one badly taken garment photo into a pressed product picture.
// Runs on Cloudflare Workers Free: when the free daily allocation ends, the model call fails
// and the app keeps its on-device result. No photo is stored or logged here.
const MODEL = '@cf/black-forest-labs/flux-2-klein-4b';
const PER_CLIENT_PER_DAY = 20; // About 85 pictures a day fit the free allocation for everyone together.
const MAX_BODY = 900000;

// Only these fixed words reach the prompt; the app never sends free text.
const GARMENTS = { top: 'top', bottom: 'pair of trousers, jeans, shorts or skirt', outerwear: 'jacket or coat', dress: 'dress', shoes: 'pair of shoes', bag: 'bag', accessory: 'accessory' };
// The app removes this flat colour afterwards (modules/kombiqo-cutout/ios/GarmentPixels.swift).
const BACKDROPS = { green: 'chroma key green #00c850', blue: 'chroma key blue #1e50e6', magenta: 'chroma key magenta #e628c8', grey: 'light grey #d2d2d2' };
// `shop` pictures follow an online store: clothes on a real hanger, shoes from the side. It is opt-in, so app versions that draw their own hanger keep getting a picture without one.
const WOOD = 'It hangs on a slim wooden shop hanger that is inside it and narrower than its shoulders: the shoulders cover both hanger arms completely, and only the whole metal hook and the middle of the hanger show in the neck opening.';
const CLIPS = 'It hangs full length from a black shop trouser hanger: two metal clips hold the waistband, with the whole metal hook above it.';
// For a look-alike the app names the kind and colour it recognised; names outside these lists are refused.
const TYPES = { 'Tişört': 't-shirt', Polo: 'polo shirt with a collar and a short button placket', Bluz: 'blouse', 'Gömlek': 'button-up shirt', Triko: 'knit sweater', 'Hırka': 'cardigan', Sweatshirt: 'sweatshirt', Tunik: 'tunic', Pantolon: 'pair of trousers', Jean: 'pair of jeans', Etek: 'skirt', 'Şort': 'pair of shorts', Tayt: 'pair of leggings', 'Eşofman altı': 'pair of sweatpants', Ceket: 'jacket', Blazer: 'blazer', Mont: 'jacket', Kaban: 'wool coat', 'Trençkot': 'trench coat', Sneaker: 'pair of sneakers', Topuklu: 'pair of heeled shoes', Babet: 'pair of ballet flats', Loafer: 'pair of loafers', Bot: 'pair of boots', Sandalet: 'pair of sandals', Elbise: 'dress', Tulum: 'jumpsuit' };
const COLOURS = { Ekru: 'off-white', Lacivert: 'navy blue', Gri: 'grey', Siyah: 'black', Mavi: 'blue', Kahve: 'brown', 'Yeşil': 'green', Beyaz: 'white', Pembe: 'pink', Bordo: 'burgundy', 'Kırmızı': 'red', Turuncu: 'orange', 'Sarı': 'yellow', Mor: 'purple' };
/**
 * @param {string} kind
 * @param {string} backdrop
 * @param {{ shop?: boolean, worn?: boolean, similar?: { type?: string, colour: string } }} [options]
 */
export function studioPrompt(kind, backdrop, { shop = false, worn = false, similar } = {}) {
  const soft = !['shoes', 'bag', 'accessory'].includes(kind), scene = `The background is one flat uniform ${BACKDROPS[backdrop]}, without shadow, and does not tint the item.`;
  const what = similar ? `${COLOURS[similar.colour]} ${Object.hasOwn(TYPES, similar.type) ? TYPES[similar.type] : GARMENTS[kind]}` : GARMENTS[kind];
  const same = similar ? `Professional online fashion store product photo of a plain new ${what} that resembles the one in the photo: the same shade of colour, the same fabric or material, the same pattern, a similar cut, the same kind of neckline or collar and the same length of sleeves or legs, so short stays short. Without any logo, badge, embroidery or text. ` : `Professional online fashion store product photo of this exact ${what}. Keep identical colour, pattern, print, logo, fabric and details: denim stays denim, knit stays knit, leather stays leather. `;
  if (shop && kind === 'shoes') return same + `Clean and new. Exact side profile as in a product listing: the camera is at ground level at 90 degrees to the shoes, which stand flat on the ground with their toes pointing left, the second shoe directly behind the first and mostly covered by it. No front view, no shoe leans, no sole is visible. Complete the parts that are hidden in the photo in the same design. Soft even studio light. ${scene} Both shoes visible and centred, with space around them. No person, no legs, no text.`;
  if (shop && soft) return same + (similar ? '' : 'The neckline, collar, buttons, zips, pockets, sleeve length and hem stay the same. ')
    + (worn ? 'It was cut out of a photo of a person wearing it: show it empty and new, and complete the parts that were hidden by the body, hands or other clothes in the same design. ' : '')
    + `Neatly ironed, front view, straight and symmetrical${kind === 'bottom' ? '' : ', any sleeves hanging straight down at the sides; a sleeveless item stays sleeveless, short sleeves stay short and no sleeves are added'}. ${kind === 'bottom' ? `${similar ? '' : 'This is the front: the waist button and fly are in the middle, as worn, and any zip seen in the photo stays in its place. '}${CLIPS}` : WOOD} Remove any price tag, paper swing tag or barcode sticker. Soft even studio light. ${scene} Whole item and whole hook visible and centred, with space around them. No person.`;
  return `${soft ? 'Iron' : 'Clean and tidy'} this ${GARMENTS[kind]}. Keep it the very same item: identical colour, identical pattern, print, text, logo, `
    + `${soft ? 'neckline, collar, buttons, pockets, sleeve length and hem' : 'shape, material, stitching and details'}. Do not add details that are not in the photo. `
    + (soft ? 'Only remove the wrinkles, creases and folds, straighten it so it hangs upright and symmetrical, front view, with soft even light. ' : 'Only remove dust and marks, same viewing angle, with soft even light. ')
    + `${scene} Whole item visible and centred. No person, no hanger.`;
}

const reply = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const day = () => new Date().toISOString().slice(0, 10);

// The free Cache API keeps a hashed per-day counter; nothing identifies the visitor afterwards.
async function counterKey(ip) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`studio-2:${day()}:${ip}`));
  const hex = [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join('');
  return `https://studio-limit.invalid/${day()}/${hex}`;
}
async function used(key) {
  const hit = await caches.default.match(key);
  return hit ? Number(await hit.text()) || 0 : 0;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname === '/health') return reply({ ok: true, version: 'studio-1' });
    if (request.method !== 'POST' || url.pathname !== '/studio') return new Response('Not found', { status: 404 });
    const origin = request.headers.get('Origin');
    if (origin && origin !== url.origin) return new Response('Forbidden', { status: 403 });
    if (!request.headers.get('Content-Type')?.startsWith('application/json')) return new Response('Unsupported format', { status: 415 });
    if (!(Number(request.headers.get('Content-Length')) <= MAX_BODY)) return new Response('Too large', { status: 413 });

    let bytes, kind, backdrop, options;
    try {
      const text = await request.text();
      if (text.length > MAX_BODY) return new Response('Too large', { status: 413 });
      const body = JSON.parse(text);
      kind = body.kind; backdrop = body.backdrop; options = { shop: body.shop === true, worn: body.worn === true, similar: body.similar };
      if (!Object.hasOwn(GARMENTS, kind) || !Object.hasOwn(BACKDROPS, backdrop) || typeof body.image !== 'string' || (body.similar && !Object.hasOwn(COLOURS, body.similar.colour))) throw new Error('invalid');
      bytes = Uint8Array.from(atob(body.image), c => c.charCodeAt(0));
      if (bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255) throw new Error('invalid');
    } catch { return new Response('Invalid image', { status: 400 }); }

    const key = await counterKey(request.headers.get('CF-Connecting-IP') ?? 'unknown');
    const count = await used(key);
    if (count >= PER_CLIENT_PER_DAY) return reply({ error: 'personal-limit' }, 429);

    try {
      const form = new FormData();
      form.append('prompt', studioPrompt(kind, backdrop, options));
      form.append('input_image_0', new Blob([bytes], { type: 'image/jpeg' }), 'garment.jpg');
      form.append('width', '832');
      form.append('height', '1024');
      const packed = new Response(form);
      const result = await env.AI.run(MODEL, { multipart: { body: packed.body, contentType: packed.headers.get('content-type') } });
      if (typeof result?.image !== 'string') throw new Error('empty');
      await caches.default.put(key, new Response(String(count + 1), { headers: { 'Cache-Control': 'max-age=86400' } }));
      return reply({ image: result.image });
    } catch (error) {
      // 3036/4006: the free daily allocation is used up. Do not expose provider text.
      // 3030: the model's own content filter, mostly large brand logos.
      if (/\b3030\b|flagged/i.test(String(error?.message))) return reply({ error: 'refused' }, 422);
      const spent = /\b(3036|4006)\b|neurons|allocation/i.test(String(error?.message));
      return reply({ error: spent ? 'daily-limit' : 'unavailable' }, spent ? 429 : 502);
    }
  },
};
