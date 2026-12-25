// Kombiqo studio: turns one badly taken garment photo into a pressed product picture.
// Runs on Cloudflare Workers Free: when the free daily allocation ends, the model call fails
// and the app keeps its on-device result. No photo is stored or logged here.
const MODEL = '@cf/black-forest-labs/flux-2-klein-4b';
const PER_CLIENT_PER_DAY = 20; // About 85 pictures a day fit the free allocation for everyone together.
const MAX_BODY = 900000;

// Only these fixed words reach the prompt; the app never sends free text.
const GARMENTS = { top: 'top', bottom: 'pair of trousers, shorts or skirt', outerwear: 'jacket or coat', dress: 'dress', shoes: 'pair of shoes', bag: 'bag', accessory: 'accessory' };
// The app removes this flat colour afterwards (modules/kombiqo-cutout/ios/GarmentPixels.swift).
const BACKDROPS = { green: 'chroma key green #00c850', blue: 'chroma key blue #1e50e6', magenta: 'chroma key magenta #e628c8' };
// How a shop would hang each kind. Shoes, bags and accessories are never hung.
const HANGERS = { top: 'a slim wooden shop hanger that is inside it and narrower than its shoulders: the shoulders cover both hanger arms completely, and only the metal hook and the middle of the hanger show in the neck opening', bottom: 'a real shop trouser hanger: two metal clips hold the waistband and the metal hook is above it' };
HANGERS.outerwear = HANGERS.dress = HANGERS.top;
// `hanger` is opt-in, so app versions that draw their own hanger keep getting a picture without one.
export function studioPrompt(kind, backdrop, hanger = false) {
  const soft = !['shoes', 'bag', 'accessory'].includes(kind), hung = hanger && Object.hasOwn(HANGERS, kind);
  return `${soft ? 'Iron' : 'Clean and tidy'} this ${GARMENTS[kind]}. Keep it the very same item: identical colour, identical pattern, print, text, logo, `
    + `${soft ? 'neckline, collar, buttons, pockets, sleeve length and hem' : 'shape, material, stitching and details'}. Do not add details that are not in the photo. ${hung ? 'Remove any price tag, paper swing tag or barcode sticker and show the plain fabric under it; keep sewn-in labels. ' : ''}`
    + (soft ? 'Only remove the wrinkles, creases and folds, straighten it so it hangs upright and symmetrical, front view, with soft even light. ' : 'Only remove dust and marks, same viewing angle, with soft even light. ')
    + `The background is one flat uniform ${BACKDROPS[backdrop]}, without shadow, and does not tint the item. Whole item${hung ? ' and the whole hook' : ''} visible and centred. `
    + (hung ? `It hangs on ${HANGERS[kind]}. No person.` : 'No person, no hanger.');
}

const reply = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const day = () => new Date().toISOString().slice(0, 10);

// The free Cache API keeps a hashed per-day counter; nothing identifies the visitor afterwards.
async function counterKey(ip) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`studio-1:${day()}:${ip}`));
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

    let bytes, kind, backdrop, hanger;
    try {
      const text = await request.text();
      if (text.length > MAX_BODY) return new Response('Too large', { status: 413 });
      const body = JSON.parse(text);
      kind = body.kind; backdrop = body.backdrop; hanger = body.hanger === true;
      if (!Object.hasOwn(GARMENTS, kind) || !Object.hasOwn(BACKDROPS, backdrop) || typeof body.image !== 'string') throw new Error('invalid');
      bytes = Uint8Array.from(atob(body.image), c => c.charCodeAt(0));
      if (bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255) throw new Error('invalid');
    } catch { return new Response('Invalid image', { status: 400 }); }

    const key = await counterKey(request.headers.get('CF-Connecting-IP') ?? 'unknown');
    const count = await used(key);
    if (count >= PER_CLIENT_PER_DAY) return reply({ error: 'personal-limit' }, 429);

    try {
      const form = new FormData();
      form.append('prompt', studioPrompt(kind, backdrop, hanger));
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
