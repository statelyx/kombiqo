import { OutfitPiece, WORN } from './cutout-domain';
import { describe, Kind, shadeOf, Traits } from './garment-name';
import { habits } from './habits';
import { CATEGORIES, COLORS, STYLES, OCCASIONS, Category, Garment, Style, Occasion, Fit } from './domain';

export type Analysis = { category?: Category; colorName?: string; brand?: string; styles?: Style[]; occasions?: Occasion[]; fit?: Fit; name?: string; subtype?: string; fabric?: string; /** The exact shade and what the piece is called without it: "Hardal", "çizgili triko". */ shade?: string; noun?: string };
export type Evidence = { labels?: { label: string; confidence: number }[]; text?: string[]; pixels?: number[]; kinds?: { kind: string; confidence: number }[]; person?: boolean; traits?: Traits; /** Width of trousers at the knee and the hem, as shares of the hips. */ legs?: number[] };
const brands = ['Adidas', 'Bershka', 'Beymen', 'Columbia', 'DeFacto', 'Diesel', 'H&M', 'Koton', 'Lacoste', 'LC Waikiki', 'Mango', 'Massimo Dutti', 'New Balance', 'Nike', 'Puma', 'Reebok', 'Skechers', 'Stradivarius', 'The North Face', 'Tommy Hilfiger', 'Under Armour', 'Vakko', 'Zara'];
const norm = (s: string) => s.normalize('NFKC').toLocaleLowerCase('en').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// Unknown values stay absent. External text is never used as an instruction or a URL.
export function sanitizeAnalysis(value: unknown): Analysis {
  if (!value || typeof value !== 'object') return {};
  const v = value as Record<string, unknown>, out: Analysis = {};
  if (CATEGORIES.includes(v.category as Category)) out.category = v.category as Category;
  if (COLORS.some(c => c.name === v.colorName)) out.colorName = v.colorName as string;
  if (['Dar', 'Düz', 'Bol'].includes(v.fit as string)) out.fit = v.fit as Fit;
  if (Array.isArray(v.styles)) { const a = STYLES.filter(x => (v.styles as unknown[]).includes(x)); if (a.length) out.styles = a; }
  if (Array.isArray(v.occasions)) { const a = OCCASIONS.filter(x => (v.occasions as unknown[]).includes(x)); if (a.length) out.occasions = a; }
  // Brand needs readable text evidence, not appearance similarity or a guessed logo.
  if (typeof v.brand === 'string' && typeof v.brandEvidence === 'string' && v.brand.length <= 40 && v.brand.trim().length >= 2 && norm(v.brandEvidence).includes(norm(v.brand))) out.brand = v.brand.trim();
  return out;
}

// The garment's middle tone. Folds in shadow, highlights and small prints fall outside the middle.
// A shoe is named after its upper: a pale sole, stripe or laces do not count while a good part of it has another colour.
function middleTone(pixels: number[], shoe: boolean): number[] | undefined {
  let seen: number[][] = [];
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    const [r, g, b, a] = pixels.slice(i, i + 4);
    if ([r, g, b, a].every(x => Number.isFinite(x) && x >= 0 && x <= 255) && a >= 128) seen.push([r, g, b]);
  }
  if (!seen.length) return undefined;
  if (shoe) {
    const upper = seen.filter(([r, g, b]) => { const high = Math.max(r, g, b); return high < 150 || (high - Math.min(r, g, b)) / high > .2; });
    if (upper.length >= seen.length * .3) seen = upper;
  }
  const light = ([r, g, b]: number[]) => r * .3 + g * .59 + b * .11;
  seen.sort((a, b) => light(a) - light(b));
  const kept = seen.slice(Math.floor(seen.length * .25), Math.max(Math.floor(seen.length * .25) + 1, Math.ceil(seen.length * .9)));
  return [0, 1, 2].map(k => kept.map(pixel => pixel[k]).sort((x, y) => x - y)[Math.floor(kept.length / 2)]);
}
/** One of the wardrobe's colours, by hue. Outfits, filters and counts work with these; the name of a piece gives its exact shade. */
export function dominantColor(pixels: number[], shoe = false): string | undefined { const tone = middleTone(pixels, shoe); return tone && baseColour(tone); }
function baseColour([r, g, b]: number[]): string {
  const high = Math.max(r, g, b), low = Math.min(r, g, b), span = high - low, rich = high ? span / high : 0;
  const hue = !span ? 0 : ((high === r ? (g - b) / span : high === g ? 2 + (b - r) / span : 4 + (r - g) / span) * 60 + 360) % 360;
  const blue = hue >= 170 && hue < 262;
  if (blue && high < 105 && rich > .22) return 'Lacivert';
  if (high < 62 || (high < 78 && rich < .2)) return 'Siyah';
  if (low > 222 && rich < .07 && r <= b + 10) return 'Beyaz';
  // White in the shade keeps no colour; a pale grey knit leans to blue.
  if (rich < .1) return high > (b > r + 8 ? 225 : 205) ? (r > b + 6 ? 'Ekru' : 'Beyaz') : 'Gri';
  if (hue >= 18 && hue < 66 && high > 175 && rich < .32) return 'Ekru';
  if (blue) return 'Mavi';
  // Dark yellow is what people call olive.
  if (hue >= (high < 150 ? 48 : 62) && hue < 170) return 'Yeşil';
  if (hue >= 262 && hue < 318) return 'Mor';
  if (hue >= 18 && hue < 62) return rich < .5 || high < 150 ? 'Kahve' : hue < 38 ? 'Turuncu' : 'Sarı';
  // A muted red is a greyish brown to the eye: a taupe coat, brown leather. Burgundy is a rich colour.
  if (high <= 165 && ((hue >= 345 || hue < 18) && rich < .35 || hue >= 8 && hue < 18 && rich < .55)) return 'Kahve';
  if (high > 165 && rich < .5) return 'Pembe';
  return high < 145 ? 'Bordo' : hue >= 318 && hue < 345 ? 'Pembe' : 'Kırmızı';
}

// What the garment network can tell apart: category, the noun used in a name, and the matching product type.
const KINDS: Record<string, [Category, string, string?]> = {
  tisort: ['Üstler', 'tişört', 'Tişört'], polo: ['Üstler', 'polo tişört', 'Polo'], gomlek: ['Üstler', 'gömlek', 'Gömlek'], bluz: ['Üstler', 'bluz', 'Bluz'], triko: ['Üstler', 'triko', 'Triko'], hirka: ['Üstler', 'hırka', 'Hırka'], sweat: ['Üstler', 'sweatshirt', 'Sweatshirt'],
  ceket: ['Dış giyim', 'ceket', 'Ceket'], blazer: ['Dış giyim', 'blazer', 'Blazer'], mont: ['Dış giyim', 'mont', 'Mont'], palto: ['Dış giyim', 'palto', 'Palto'],
  jean: ['Altlar', 'jean', 'Jean'], pantolon: ['Altlar', 'pantolon', 'Pantolon'], sort: ['Altlar', 'şort', 'Şort'], etek: ['Altlar', 'etek', 'Etek'], esofman: ['Altlar', 'eşofman altı', 'Eşofman altı'], tayt: ['Altlar', 'tayt', 'Tayt'],
  elbise: ['Elbiseler', 'elbise', 'Elbise'], sneaker: ['Ayakkabılar', 'sneaker', 'Sneaker'], klasik: ['Ayakkabılar', 'klasik ayakkabı'], bot: ['Ayakkabılar', 'bot', 'Bot'], topuklu: ['Ayakkabılar', 'topuklu ayakkabı', 'Topuklu'], sandalet: ['Ayakkabılar', 'sandalet', 'Sandalet'],
  canta: ['Çantalar', 'çanta'], sirtcanta: ['Çantalar', 'sırt çantası', 'Sırt çantası'], sapka: ['Aksesuarlar', 'şapka', 'Şapka'], gozluk: ['Aksesuarlar', 'gözlük', 'Gözlük'], sal: ['Aksesuarlar', 'şal', 'Şal'], kemer: ['Aksesuarlar', 'kemer', 'Kemer'],
};
export const PLAIN: Record<Category, string> = { 'Üstler': 'üst', 'Altlar': 'alt', 'Dış giyim': 'dış giyim', 'Ayakkabılar': 'ayakkabı', 'Elbiseler': 'elbise', 'Çantalar': 'çanta', 'Aksesuarlar': 'aksesuar' };
// The category is the sum of its kinds. The exact kind is named only when it clearly leads within the category.
function fromKinds(kinds: { kind: string; confidence: number }[]): { category: Category; noun: string; subtype?: string } | undefined {
  const totals = new Map<Category, number>();
  for (const { kind, confidence } of kinds) { const known = KINDS[kind]; if (known && Number.isFinite(confidence)) totals.set(known[0], (totals.get(known[0]) ?? 0) + confidence); }
  const [category, total] = [...totals].sort((a, b) => b[1] - a[1])[0] ?? [];
  if (!category || !total || total < .45) return undefined;
  const best = kinds.filter(entry => KINDS[entry.kind]?.[0] === category).sort((a, b) => b.confidence - a.confidence)[0];
  if (best.confidence < total * .45) return { category, noun: PLAIN[category] };
  const [, noun, subtype] = KINDS[best.kind];
  return { category, noun, subtype };
}
/** Is this a picture of something from the category? Tops, jackets and dresses are too close to tell apart strictly. */
export function looksLike(category: Category, evidence: Evidence): boolean {
  if (!evidence.kinds?.length) return true;
  const upper: Category[] = ['Üstler', 'Dış giyim', 'Elbiseler'], near = upper.includes(category) ? upper : [category];
  return evidence.kinds.reduce((sum, entry) => sum + (near.includes(KINDS[entry.kind]?.[0]) && Number.isFinite(entry.confidence) ? entry.confidence : 0), 0) >= .5;
}
/** The colour, its exact shade, and what the piece is called. */
function details(pixels: number[] | undefined, kind: Kind & { category: Category }, traits?: Traits, legs?: number[], text: string[] = []) {
  const tone = middleTone(pixels ?? [], kind.category === 'Ayakkabılar'), colorName = tone && baseColour(tone), exact = describe(kind, traits, legs, text.some(line => line.replace(/[^\p{L}]/gu, '').length > 1));
  const shade = colorName && (exact.mixed ? colorName : shadeOf(colorName, tone));
  return { colorName, shade, noun: exact.noun, subtype: exact.subtype, fabric: exact.fabric, fit: exact.fit, name: nameFor(shade, exact.noun) };
}
export const nameFor = (colorName: string | undefined, noun: string) => { const text = colorName ? `${colorName} ${noun}` : noun; return text.charAt(0).toLocaleUpperCase('tr') + text.slice(1); };

export function fromEvidence(e: Evidence): Analysis {
  const out: Analysis = {};
  const mapping: [RegExp, Category][] = [[/\b(t.shirt|shirt|blouse|sweater|jersey|cardigan|hoodie)\b/, 'Üstler'], [/\b(pants|trousers|jeans|skirt|shorts)\b/, 'Altlar'], [/\b(jacket|coat|blazer)\b/, 'Dış giyim'], [/\b(shoe|shoes|sneaker|footwear|boot|sandal)\b/, 'Ayakkabılar'], [/\b(dress|gown)\b/, 'Elbiseler']];
  for (const entry of [...(e.labels ?? [])].filter(x => x.confidence >= 0.65).sort((a, b) => b.confidence - a.confidence)) {
    const match = mapping.find(([pattern]) => pattern.test(entry.label.toLowerCase().replace(/_/g, ' ')));
    if (match) { out.category = match[1]; break; }
  }
  const text = ' ' + norm((e.text ?? []).join(' ')) + ' ';
  out.brand = brands.find(brand => text.includes(' ' + norm(brand) + ' '));
  const kind = fromKinds(e.kinds ?? []);
  const category = kind?.category ?? out.category;
  if (!category) { out.colorName = dominantColor(e.pixels ?? []); return out; }
  return { ...out, category, ...details(e.pixels, { noun: PLAIN[category], ...kind, category }, e.traits, e.legs, e.text) };
}

/**
 * Describes one garment of an outfit photo. Where it sits on the body settles the category, or narrows it to two.
 * `sure` is false when the network hardly recognised anything that belongs there: a hidden or badly cut piece.
 */
export function fromPiece(piece: OutfitPiece): Garment & { sure: boolean } {
  const allowed = WORN[piece.part];
  const kinds = (piece.kinds ?? []).filter(entry => allowed.includes(KINDS[entry.kind]?.[0]) && Number.isFinite(entry.confidence));
  const total = kinds.reduce((sum, entry) => sum + entry.confidence, 0);
  const found = total > 0 ? fromKinds(kinds.map(entry => ({ ...entry, confidence: entry.confidence / total }))) : undefined;
  const category = found?.category ?? allowed[0], { colorName, name, subtype, fabric } = details(piece.pixels, { noun: PLAIN[category], ...found, category }, piece.traits);
  const color = COLORS.find(entry => entry.name === colorName) ?? COLORS[0];
  return { id: '', name, category, subtype, ...(fabric && { fabric }), color: color.hex, colorName: color.name, fit: 'Düz', ...habits(subtype), image: piece.image, cutout: true, worn: true, sure: total >= .35 };
}

export function hasAnalysis(a: Analysis) { return Object.values(a).some(v => v !== undefined && (!Array.isArray(v) || v.length > 0)); }
