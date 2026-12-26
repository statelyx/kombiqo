import { CALM, Direction, DIRECTIONS, Formula, Kind, MOMENTS, STRONG } from './style-library';
import { remembered, textOf } from './ahead';
import { available } from './wardrobe-tools';
import { heard, suitOf } from './colouring';
import { Category, Feedback, Garment, Occasion, Outfit, outfitId, Preferences, Profile, styleAffinity } from './domain';

// The stylist: what a piece is, which looks it can be part of, and why a combination works.
// Everything runs on the phone. Sources and the reasoning behind the rules: docs/stylist.md.

export { DIRECTIONS, MOMENTS } from './style-library';
type Fabric = 'deri' | 'süet' | 'denim' | 'yün' | 'örgü' | 'saten' | 'keten' | 'kadife' | 'teknik kumaş' | 'pamuk' | 'kumaş';
type Traits = { kind: Kind; fabric: Fabric; colour: string; light: number; volume: number; formal: number; warm: number; pattern: string; text: string; strong: typeof STRONG };

const NAMES: Partial<Record<Category, [RegExp, Kind][]>> = {
  'Üstler': [[/balıkçı|boğazlı/, 'balikci'], [/kapüşon|kapşon|hoodie/, 'kapsonlu'], [/body|badi/, 'body'], [/atlet|askılı|büstiyer|crop/, 'atlet'], [/polo/, 'polo'], [/hırka/, 'hirka'], [/yelek|süveter/, 'yelek'], [/sweat/, 'sweat'], [/gömlek/, 'gomlek'], [/triko|kazak/, 'triko'], [/bluz|tunik/, 'bluz']],
  'Altlar': [[/tayt/, 'tayt'], [/kargo/, 'kargo'], [/eşofman|jogger/, 'esofman'], [/şort|bermuda/, 'sort'], [/etek/, 'etek'], [/jean|kot|denim/, 'jean']],
  'Dış giyim': [[/şişme|puf/, 'sisme'], [/trençkot|pardösü/, 'trenckot'], [/yağmurluk|rüzgarlık|rüzgârlık/, 'yagmurluk'], [/polar/, 'polar'], [/blazer/, 'blazer'], [/kaban|palto|kaşe/, 'kaban'], [/bomber|kolej/, 'bomber'], [/deri/, 'deri'], [/denim|kot|jean/, 'denim'], [/mont|parka/, 'sisme']],
  'Ayakkabılar': [[/ugg|kürklü bot|koyun derisi/, 'ugg'], [/çizme/, 'cizme'], [/postal|bağcıklı (deri |süet )?bot|asker[iî] bot/, 'postal'], [/topuklu|stiletto/, 'topuklu'], [/loafer|makosen/, 'loafer'], [/babet/, 'babet'], [/sandalet|terlik/, 'sandalet'], [/klasik|bağcıklı|oxford|derby/, 'klasik'], [/bot(?!e)|ugg/, 'bot']],
  Elbiseler: [[/tulum/, 'tulum']],
};
const PLAIN: Record<Category, Kind> = { 'Üstler': 'tisort', 'Altlar': 'kumas', 'Dış giyim': 'ceket', 'Ayakkabılar': 'sneaker', Elbiseler: 'elbise', 'Çantalar': 'ek', Aksesuarlar: 'ek' };
const FORMAL: Record<Kind, number> = { tisort: 1, body: 1.6, atlet: 1.2, bluz: 2.5, gomlek: 2.9, polo: 2.1, triko: 2.3, balikci: 2.8, hirka: 2, sweat: .7, kapsonlu: .6, yelek: 2.2, jean: 1.5, kumas: 3, kargo: .8, esofman: .3, tayt: 1.1, etek: 2.5, sort: .8, deri: 1.6, denim: 1.1, blazer: 3.3, bomber: 1.1, sisme: .9, kaban: 3, trenckot: 2.9, yagmurluk: .8, polar: .5, ceket: 1.6, sneaker: 1, loafer: 2.9, klasik: 3.7, bot: 2, postal: 1.4, cizme: 2.5, topuklu: 3.5, ugg: .8, babet: 2.5, sandalet: 1.2, elbise: 2.7, tulum: 2.4, ek: 2 };
const WARM: Partial<Record<Kind, number>> = { sisme: 3.6, kaban: 3.2, polar: 2.2, deri: 2, bomber: 1.9, ceket: 1.7, trenckot: 1.7, blazer: 1.4, denim: 1.3, yagmurluk: 1.2, balikci: 2, triko: 1.7, kapsonlu: 1.6, hirka: 1.4, sweat: 1.4, yelek: 1, gomlek: .8, polo: .6, elbise: .8, bot: .5, ugg: 1.2, cizme: .6, postal: .5, sandalet: -.8, sort: -.8, atlet: .2 };
const WOMENS = new Set<Kind>(['body', 'bluz', 'tayt', 'etek', 'cizme', 'topuklu', 'babet', 'elbise']);
const LAYERED = new Set<Kind>(['body', 'atlet', 'tayt']);

const seen = new WeakMap<Garment, Traits>();
const lower = (text: string) => text.toLocaleLowerCase('tr');
const lightness = (hex: string) => /^#[0-9a-f]{6}$/i.test(hex) ? [1, 3, 5].reduce((sum, at, i) => sum + parseInt(hex.slice(at, at + 2), 16) * [.299, .587, .114][i], 0) / 2.55 : 50;
export function traits(item: Garment): Traits {
  const known = seen.get(item);
  if (known) return known;
  // The product type was chosen or confirmed by the person, but the name can be more exact: "Jean" and "kargo jean", "Bot" and "topuklu bot".
  const text = lower(`${item.name} ${item.subtype ?? ''}`), kind = NAMES[item.category]?.find(([pattern]) => pattern.test(text))?.[1] ?? PLAIN[item.category];
  const fabric: Fabric = /süet|nubuk/.test(text) || kind === 'ugg' ? 'süet' : /kadife/.test(text) ? 'kadife' : /saten|ipek/.test(text) ? 'saten' : /keten/.test(text) ? 'keten'
    : kind === 'jean' || kind === 'denim' || /denim/.test(text) ? 'denim' : kind === 'deri' || /deri/.test(text) || ['loafer', 'klasik', 'bot', 'postal', 'cizme', 'topuklu', 'babet', 'sandalet'].includes(kind) ? 'deri'
      : kind === 'kaban' || /yün|kaşe|kaşmir|tüvit/.test(text) ? 'yün' : ['triko', 'balikci', 'hirka', 'yelek'].includes(kind) || /triko|örgü/.test(text) ? 'örgü'
        : ['sisme', 'yagmurluk', 'polar', 'bomber'].includes(kind) ? 'teknik kumaş' : ['kumas', 'blazer', 'trenckot', 'etek'].includes(kind) ? 'kumaş' : 'pamuk';
  const pattern = text.match(/çizgili|ekose|kareli|oduncu|çiçekli|leopar|desenli|baskılı|puantiyeli|baklava|jakar/)?.[0] ?? '';
  const cut = { Dar: 0, 'Düz': 1, Bol: 2 }[item.fit] ?? 1;
  const made: Traits = {
    kind, fabric, pattern, text, strong: STRONG.filter(entry => entry.marks.test(text)), colour: item.colorName, light: lightness(item.color), formal: FORMAL[kind], volume: LAYERED.has(kind) ? 0 : ['sisme', 'kaban'].includes(kind) ? Math.max(1.5, cut) : cut,
    warm: Math.max(-1, (WARM[kind] ?? .4) + (item.warmth === 'Sıcak' ? .5 : item.warmth === 'Hafif' && item.category !== 'Ayakkabılar' ? -.4 : 0)),
  };
  seen.set(item, made);
  return made;
}

const alike = (item: Garment) => `${traits(item).kind}|${item.colorName}`;
// --- Judging an outfit ------------------------------------------------------

/** `under` is what shows beneath a vest, cardigan or knit: the middle layer makes the difference between dressed and layered. */
type Slots = { top?: Garment; under?: Garment; bottom?: Garment; dress?: Garment; shoes: Garment; outer?: Garment };
export type Conditions = { temperature: number; rain?: boolean; wind?: number };
type Judged = { /** What there is to look at, from `interest`. */ seen: number; slots: Slots; parts: Garment[]; score: number; direction?: Direction; line: string; plain: boolean; other: () => string };
const NEUTRAL = new Set(CALM), NEVER = -100;
const FRIENDS = ['Bordo|Pembe', 'Mavi|Yeşil', 'Kırmızı|Mavi', 'Bordo|Yeşil', 'Turuncu|Yeşil', 'Mavi|Turuncu', 'Bordo|Mavi', 'Mavi|Pembe', 'Mor|Pembe', 'Mavi|Sarı', 'Pembe|Yeşil', 'Kırmızı|Pembe', 'Bordo|Sarı', 'Pembe|Sarı'];
/** Colour pairs that carry the outfits people pin and copy now; sources in docs/stylist.md. The first that is there counts. */
const STORIES: [string[], string[], number, string][] = [
  [['Kırmızı', 'Bordo'], ['Gri'], 3, 'Koyu kırmızı, grinin yanında en iyi yerini buluyor.'], [['Kırmızı', 'Bordo'], ['Pembe'], 3, 'Pembe ile bordo aynı rengin açığı ve koyusu.'], [['Kırmızı'], ['Kahve'], 3, 'Kırmızı, kahvenin yanında bağırmadan öne çıkıyor.'],
  [['Turuncu'], ['Mavi', 'Lacivert'], 3, 'Kiremit ile mavi karşıt renkler, birbirini canlandırıyor.'], [['Turuncu'], ['Ekru', 'Kahve'], 2.5, 'Kiremit, toprak tonlarının en canlısı.'], [['Sarı'], ['Mavi', 'Lacivert'], 3, 'Yumuşak sarı, mavinin yanında ışık gibi.'], [['Sarı'], ['Kahve', 'Gri'], 2.5, 'Yumuşak sarı koyu tonu hafifletiyor.'],
  [['Pembe'], ['Gri', 'Kahve'], 3, 'Pembe, ağırbaşlı bir rengin yanında tatlı durmuyor.'], [['Yeşil'], ['Ekru', 'Kahve'], 2.5, 'Zeytin ile toprak tonları aynı yerden geliyor.'], [['Mavi', 'Lacivert'], ['Kahve'], 3, 'Mavi ile kahve, siyahtan daha yumuşak bir karşıtlık.'],
  [['Kahve'], ['Ekru'], 2.5, 'Kahve ile ekru arasında sert bir geçiş yok.'], [['Siyah'], ['Ekru'], 2.5, 'Ekru, siyahı beyazdan daha yumuşak açıyor.'], [['Kahve'], ['Gri', 'Siyah'], 2.5, 'Kahve, griyle siyahın soğukluğunu alıyor.'], [['Lacivert'], ['Gri'], 2, 'Lacivert ile gri, siyahsız bir koyu ikili.']];
const FAMILIES = [['Ekru', 'Kahve', 'Beyaz'], ['Siyah', 'Gri'], ['Mavi', 'Lacivert'], ['Bordo', 'Pembe', 'Kırmızı'], ['Gri', 'Beyaz', 'Ekru']];
const ONE_COLOUR = [['Gri'], ['Mavi', 'Lacivert'], ['Ekru', 'Beyaz'], ['Ekru', 'Kahve'], ['Pembe', 'Bordo'], ['Yeşil'], ['Kahve'], ['Bordo', 'Kırmızı']];
const TARGET: Record<Occasion, number> = { 'Günlük': 1.8, 'İş': 2.8, 'Dışarıda': 2.2, Davet: 3.1, Spor: .6 };
const listed = (kinds: Kind[] | undefined, item: Garment | undefined) => !!item && !!kinds?.includes(traits(item).kind);
const capital = (text: string) => text.charAt(0).toLocaleUpperCase('tr') + text.slice(1);
const list = (words: string[]) => words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} ve ${words[words.length - 1]}`;

function clash({ top, under, bottom, dress, shoes, outer }: Slots): boolean {
  const t = top && traits(top), b = bottom && traits(bottom), s = traits(shoes), o = outer && traits(outer), coat = !!o && ['kaban', 'sisme'].includes(o.kind);
  const dressy = ['loafer', 'klasik', 'topuklu', 'babet'].includes(s.kind);
  // A knitted vest goes over a shirt; only a close waistcoat is worn on its own.
  return (t?.kind === 'yelek' && !under && t.volume > 0) || (b?.kind === 'esofman' && (dressy || t?.kind === 'gomlek' || o?.kind === 'blazer')) || (b?.kind === 'kumas' && s.kind === 'cizme') || (b?.fabric === 'saten' && (!!t?.pattern || !!under && !!traits(under).pattern || s.kind === 'sneaker')) || (b?.kind === 'kargo' && ['klasik', 'babet'].includes(s.kind))
    || (b?.kind === 'sort' && (coat || ['klasik', 'cizme'].includes(s.kind) || t?.kind === 'balikci')) || (s.kind === 'sandalet' && (!!o && o.kind !== 'blazer' && o.kind !== 'denim' || t?.kind === 'balikci' || t?.kind === 'kapsonlu'))
    || (['kapsonlu', 'sweat'].includes(t?.kind ?? '') && ['klasik', 'topuklu'].includes(s.kind)) || (b?.kind === 'jean' && o?.kind === 'denim' && Math.abs(b.light - o.light) < 22)
    || (t?.kind === 'kapsonlu' && dressy && ['sisme', 'bomber', 'polar', 'yagmurluk'].includes(o?.kind ?? ''))
    // Leggings are a base layer: something has to cover them.
    || (b?.kind === 'tayt' && (dressy || !(o && ['kaban', 'sisme', 'trenckot', 'blazer', 'deri'].includes(o.kind)) && !(t && t.volume >= 2) && s.kind !== 'sneaker'))
    || (/koşu|running/.test(s.text) && (b?.kind === 'kumas' || ['kaban', 'blazer'].includes(o?.kind ?? '')))
    || (['bomber', 'yagmurluk', 'polar', 'sisme'].includes(o?.kind ?? '') && ['klasik', 'topuklu'].includes(s.kind)) || (o?.kind === 'blazer' && b?.kind === 'sort' && o.volume < 2) || (!!dress && ['polar', 'yagmurluk'].includes(o?.kind ?? ''));
}
/** Black tee, blue jeans, leather jacket, white sneakers: nothing wrong with it, but nobody needs an app for it. */
function everyday({ top, bottom, shoes, outer }: Slots): boolean {
  if (!top || !bottom) return false;
  const t = traits(top), b = traits(bottom), s = traits(shoes), o = outer && traits(outer);
  const basic = ['tisort', 'sweat'].includes(t.kind), short = !o || ['deri', 'denim', 'ceket', 'sisme', 'bomber', 'polar'].includes(o.kind), accent = [t, s, ...(o ? [o] : [])].some(piece => !NEUTRAL.has(piece.colour));
  const shaped = t.volume >= 1.5 && b.volume >= 1.5;
  // Boots under a leather jacket with dark jeans are a look of their own.
  if (o?.kind === 'deri' && ['bot', 'postal'].includes(s.kind) && b.colour !== 'Mavi') return false;
  return basic && short && !shaped && !accent && ['jean', 'esofman'].includes(b.kind) && s.kind !== 'cizme' || basic && !o && !shaped && !accent && ['kumas', 'jean', 'kargo'].includes(b.kind) && ['sneaker', 'bot'].includes(s.kind);
}
const CALM_COLOURS = new Set(['Siyah', 'Beyaz', 'Gri', 'Lacivert', 'Mavi']), RICH = new Set<Fabric>(['süet', 'kadife', 'saten', 'keten']);
/**
 * What there is to look at in an outfit, counted: a colour that is not black, white, grey or denim, a print, a visible layer, a long line, a wide cut,
 * a rich fabric, a matching set. Pieces that go together but bring none of this are the uniform everybody already wears (leather jacket, grey knit,
 * blue jeans, black boots). Below two it is never offered as a look, whatever name would fit it.
 */
export function interest(slots: Slots): number {
  const { top, under, bottom, dress, shoes, outer } = slots, clothes = [outer, top, under, dress, bottom].filter((item): item is Garment => !!item), all = clothes.map(traits), s = traits(shoes), o = outer && traits(outer), b = bottom && traits(bottom), t = top && traits(top);
  const colours = new Set(all.filter(piece => piece.fabric !== 'denim').map(piece => piece.colour)), hues = [...colours].filter(name => !CALM_COLOURS.has(name));
  let count = Math.min(2, hues.length);
  // Real blue or navy next to something that is not denim is a colour too, only a quieter one.
  if (!hues.length && [...colours].some(name => name === 'Mavi' || name === 'Lacivert')) count += .5;
  if (!CALM_COLOURS.has(s.colour)) count += .5;
  if (all.some(piece => piece.pattern)) count += 1;
  if (under) count += 1;
  if (dress) count += 1;
  if (o && ['kaban', 'trenckot', 'blazer'].includes(o.kind)) count += 1;
  if (b && b.volume >= 2 || b?.kind === 'etek' || t && b && t.volume < 1 && b.volume >= 1) count += .5;
  if ([...all, s].some(piece => RICH.has(piece.fabric))) count += .5;
  if (matching(slots)) count += 1;
  if (all.length > 1 && all.every(piece => piece.colour === 'Siyah') && new Set([...all, s].map(piece => piece.fabric)).size >= 4) count += 1.5;
  if (b?.kind === 'jean' && ['Mavi', 'Siyah', 'Lacivert'].includes(b.colour) && (!o || ['deri', 'denim', 'bomber', 'sisme', 'ceket'].includes(o.kind))) count -= 1;
  return count;
}
/** Top or jacket and bottom of one colour, worn as a set. Black on black and denim on denim are looks of their own. */
function matching({ top, bottom, outer }: Slots): boolean {
  if (!bottom) return false;
  const b = traits(bottom);
  return b.colour !== 'Siyah' && b.fabric !== 'denim' && [top, outer].some(item => item && traits(item).colour === b.colour && traits(item).fabric !== 'denim' && Math.abs(traits(item).light - b.light) < 22);
}
const UNDER: Partial<Record<Kind, Kind[]>> = { yelek: ['gomlek', 'balikci'], hirka: ['tisort', 'gomlek', 'balikci', 'body', 'atlet'], triko: ['gomlek'], gomlek: ['tisort'] }, BELOW = new Set<Kind>(Object.values(UNDER).flat());
const NOTHING = () => '';
function colours(slots: Slots, parts: Garment[]): { score: number; say: () => string } {
  const all = parts.map(traits), clothes = parts.filter(item => item !== slots.shoes).map(traits), names = [...new Set(clothes.map(piece => piece.colour))];
  // Oxblood leather goes with everything, as brown and black shoes do.
  const accents = [...new Set(all.filter((piece, at) => !NEUTRAL.has(piece.colour) && piece.fabric !== 'denim' && !(parts[at] === slots.shoes && piece.colour === 'Bordo' && piece.fabric === 'deri')).map(piece => piece.colour))];
  if (accents.length === 2) accents.sort((a, b) => a.localeCompare(b, 'tr'));
  const depths = clothes.map(piece => piece.light), range = Math.max(...depths) - Math.min(...depths), fabrics = new Set(all.map(piece => piece.fabric)).size, shoe = traits(slots.shoes);
  if (new Set(clothes.map(piece => piece.pattern).filter(Boolean)).size > 1) return { score: -5, say: NOTHING };
  if (accents.length > 2 || (accents.length === 2 && !FRIENDS.includes(accents.join('|')))) return { score: -7, say: NOTHING };
  if (clothes.length > 1 && clothes.every(piece => piece.colour === 'Siyah')) return fabrics < 3 ? { score: -4, say: NOTHING } : shoe.colour !== 'Siyah' ? { score: 3, say: () => `Siyahın içinde tek kırılma ${lower(shoe.colour)} ayakkabı.` } : { score: 3, say: () => `Baştan aşağı siyah; farkı ${list([...new Set(all.map(piece => piece.fabric))])} dokusu yapıyor.` };
  if (accents.length === 1 && all.filter(piece => piece.colour === accents[0]).length === 1) return { score: 4, say: () => `Tek canlı renk ${lower(accents[0])}, gerisi sakin kalıyor.` };
  if (clothes.length > 1 && range > 18 && FAMILIES.some(family => names.every(name => family.includes(name)))) return { score: 4.5, say: () => names.length > 1 ? `${capital(list(names.map(lower)))} aynı aileden, açıktan koyuya kat kat.` : `Tek renk, açık ve koyu tonuyla kat kat.` };
  const middle = slots.bottom && traits(slots.bottom), above = (slots.outer ?? slots.top) && traits((slots.outer ?? slots.top)!);
  if (middle && above && above.colour === shoe.colour && middle.colour !== shoe.colour) return { score: 3, say: () => `Üstteki ${lower(shoe.colour)} ayakkabıda tekrar ediyor, araya ${lower(middle.colour)} giriyor.` };
  if (accents.length === 2) return { score: 1.5, say: () => `${accents[0]} ile ${lower(accents[1])} yan yana iyi durur, gerisi sakin.` };
  return { score: range > 25 ? 1 : -1.5, say: NOTHING };
}
/** What the colours say together, on top of whether they agree: a known pair, a shoe that repeats a colour, a shoe that belongs to another outfit. */
function story(slots: Slots, parts: Garment[]): { score: number; say: string } {
  const clothes = new Set(parts.filter(item => item !== slots.shoes).map(item => item.colorName)), shoe = traits(slots.shoes), tale = STORIES.find(([one, other]) => one.some(name => clothes.has(name)) && other.some(name => clothes.has(name)));
  const repeats = !['Beyaz', 'Ekru'].includes(shoe.colour) && clothes.has(shoe.colour), stray = shoe.colour === 'Siyah' && !['Siyah', 'Gri', 'Lacivert'].some(name => clothes.has(name)) ? clothes.has('Kahve') ? 5 : 1.5 : shoe.colour === 'Kahve' && [...clothes].every(name => name === 'Siyah') ? 2.5 : 0;
  // Black, grey and white on their own are safe and forgettable; all black is a look of its own.
  const flat = !tale && clothes.size > 1 && [...clothes].every(name => ['Siyah', 'Gri', 'Beyaz'].includes(name)) ? 4 : 0;
  return { score: (tale?.[2] ?? 0) - flat + (repeats && !NEUTRAL.has(shoe.colour) ? 2.5 : repeats && shoe.colour !== 'Siyah' ? 1 : 0) - stray, say: tale?.[3] ?? '' };
}
/** A jumper with trousers and shoes is dressed, not styled: until it is really warm something goes over or under the top. */
function depth(slots: Slots, temperature: number): number {
  const layers = [slots.outer, slots.top ?? slots.dress, slots.under].filter(Boolean).length;
  return layers >= 3 ? temperature < 14 ? 2.5 : 1 : layers === 2 ? 2 : temperature < 21 ? -8 : -1;
}
function shape(slots: Slots): { score: number; say: () => string } {
  if (slots.dress) return slots.outer ? { score: 1.5, say: NOTHING } : { score: 0, say: NOTHING };
  const top = traits(slots.top!), bottom = traits(slots.bottom!), outer = slots.outer && traits(slots.outer), above = Math.max(top.volume, outer?.volume ?? 0);
  if (top.volume < 1 && bottom.volume >= 2) return { score: 3.5, say: () => 'Oturan üst, bol paçayı dengeliyor.' };
  if (bottom.volume < 1) return above >= 1.5 ? { score: 3, say: () => 'Dar alt, üstteki hacmi taşıyor.' } : { score: -3, say: NOTHING };
  if (top.volume >= 2 && bottom.volume >= 2) return { score: 1.5, say: () => 'Üst ve alt aynı bollukta, siluet bilinçli.' };
  if (top.volume >= 2) return { score: 2, say: () => 'Bol üst, düz altla dengeleniyor.' };
  if (bottom.volume >= 2) return { score: 2, say: () => 'Bol paça sade üstün yanında öne çıkıyor.' };
  return outer && outer.volume >= 1.5 ? { score: 1, say: NOTHING } : { score: 0, say: NOTHING };
}
/** Pieces nobody would put on in this weather, however well they match. */
export function unwearable(item: Garment, { temperature, rain }: Conditions): boolean {
  const { kind, warm, text } = traits(item);
  return temperature < 16 && /keten/.test(text) || temperature >= 24 && /süet|nubuk|kadife|fitilli|tüvit|yün/.test(text) && item.category !== 'Ayakkabılar'
    || temperature >= 26 && (item.category === 'Dış giyim' || ['triko', 'balikci', 'kapsonlu', 'sweat', 'hirka', 'yelek', 'bot', 'cizme', 'postal', 'ugg', 'tayt'].includes(kind) || /\bbot\b/.test(lower(item.name)))
    || temperature >= 21 && (['kaban', 'sisme', 'polar', 'balikci', 'cizme', 'ugg'].includes(kind) || warm >= 2.2) || temperature >= 17 && kind === 'sisme'
    || temperature < 14 && (['sandalet', 'sort', 'atlet'].includes(kind)) || temperature < 9 && kind === 'babet' || temperature < 6 && ['denim', 'blazer'].includes(kind) || !!rain && ['sandalet', 'ugg'].includes(kind);
}
export const suitsWeather = (item: Garment, weather: Conditions) => !unwearable(item, weather);
function comfort(slots: Slots, parts: Garment[], { temperature, rain, wind = 0 }: Conditions): number {
  const felt = temperature - (wind >= 8 ? 3 : 0), need = felt < 3 ? 6 : felt < 8 ? 5 : felt < 13 ? 4 : felt < 18 ? 2.8 : felt < 23 ? 1.6 : 1;
  const have = parts.reduce((sum, item) => sum + traits(item).warm, 0), off = have - need, kind = traits(slots.shoes).kind;
  let score = off < 0 ? off * 2.6 : -Math.max(0, off - 1) * 2.2;
  if (slots.outer && felt >= 24) score -= 8;
  if (!slots.outer && felt < 14) score -= 9;
  if (felt < 12 && ['sandalet', 'babet'].includes(kind)) score -= 9;
  if (felt >= 23 && ['bot', 'cizme', 'postal'].includes(kind)) score -= 6;
  if (felt < 7 && kind === 'sneaker') score -= slots.bottom && traits(slots.bottom).kind === 'etek' || slots.dress ? 5 : 3;
  if (felt < 6 && ['loafer', 'klasik'].includes(kind)) score -= 2;
  if (felt < 6 && slots.outer && traits(slots.outer).kind === 'deri') score -= 4;
  if (felt >= 16 && slots.outer && traits(slots.outer).kind === 'kaban') score -= 6;
  if (rain) for (const item of [slots.shoes, ...(slots.outer ? [slots.outer] : [])]) score += item.rainReady === true ? 4 : item.rainReady === false || traits(item).fabric === 'süet' ? -5 : ['bot', 'cizme', 'postal', 'trenckot', 'yagmurluk'].includes(traits(item).kind) ? 1.5 : 0;
  if (rain && slots.outer && ['kaban', 'blazer', 'denim'].includes(traits(slots.outer).kind)) score -= 2;
  return score;
}
const patterns = new Map<string, RegExp>();
const pattern = (marks: string) => { let made = patterns.get(marks); if (!made) patterns.set(marks, made = new RegExp(marks)); return made; };
function fits(formula: Formula, slots: Slots, parts: Garment[], felt: number): boolean {
  if (formula.warm && felt < 20) return false;
  if (formula.dress ? !slots.dress : !listed(formula.top, slots.top) || !listed(formula.bottom, slots.bottom)) return false;
  if (!listed(formula.shoes, slots.shoes)) return false;
  if (slots.outer ? formula.layer === 'never' || !listed(formula.outer, slots.outer) : formula.layer === 'must') return false;
  if (formula.palette && !parts.every(item => formula.palette!.includes(item.colorName) || traits(item).fabric === 'denim')) return false;
  if (formula.loose && (traits(slots.top!).volume < formula.loose[0] || traits(slots.bottom!).volume < formula.loose[1])) return false;
  if (formula.under && !listed(formula.under, slots.under)) return false;
  if (formula.covered && parts.some(item => item.coverage === 'Açık' || item.category !== 'Ayakkabılar' && traits(item).volume < 1 || /mini|kısa|crop/.test(traits(item).text))) return false;
  if (formula.noTee && parts.some(item => traits(item).kind === 'tisort')) return false;
  if (formula.trim && slots.bottom && traits(slots.bottom).volume > 1) return false;
  const all = parts.map(traits), clothes = parts.filter(item => item !== slots.shoes).map(traits), lights = clothes.map(piece => piece.light), average = lights.reduce((sum, light) => sum + light, 0) / lights.length;
  if (formula.slim && slots.top && (traits(slots.top).volume > 1 || (formula.loose && traits(slots.top).kind === 'tisort' && traits(slots.top).volume > 0))) return false;
  if (formula.outerLoose && !(slots.outer && traits(slots.outer).volume >= 2)) return false;
  if (formula.tones && new Set(all.map(piece => piece.colour)).size > formula.tones) return false;
  if (formula.light !== undefined && average < formula.light || formula.dark !== undefined && average > formula.dark) return false;
  const black = clothes.every(piece => piece.colour === 'Siyah');
  if (formula.notBlack && black || formula.tone === 'black' && !all.every(piece => piece.colour === 'Siyah')) return false;
  if (formula.tone === 'one' && (black || clothes.length < 2 || Math.max(...lights) - Math.min(...lights) < 5 || !ONE_COLOUR.some(family => clothes.every(piece => family.includes(piece.colour))))) return false;
  if (formula.marks && !all.some(piece => pattern(formula.marks!).test(piece.text))) return false;
  return !formula.fabrics || new Set(all.map(piece => piece.fabric)).size >= formula.fabrics;
}

/** How much of what people know a look by is there. */
const known = (entry: Direction, parts: Garment[]) => Math.min(12, parts.reduce((sum, item) => sum + (entry.core.includes(traits(item).kind) ? 2 : 0) + (entry.prize && pattern(entry.prize).test(traits(item).text) ? 2.5 : 0), 0));
/** A typical day of the month in Türkiye, used only when there is no forecast. */
export const usual = (date: Date): Conditions => ({ temperature: [6, 7, 10, 14, 19, 24, 27, 27, 23, 17, 12, 8][date.getMonth()] });

export type StylistOptions = { pinned?: string; profile?: Profile; itemBonus?: (item: Garment) => number; weather?: Conditions; date?: Date; /** Also use pieces the person only wants to buy. */ wanted?: boolean; /** A situation from MOMENTS, such as a rainy day or the airport. */ moment?: string };

type Asked = [items: Garment[], preferences: Preferences, occasion: Occasion, saved: Outfit[], rejected: string[], feedback: Feedback[], brands: string[], options: StylistOptions];
/** Each `yield` is a place where the phone may turn to something else; see ahead.ts. */
function* rank(...[items, preferences, occasion, saved, rejected, feedback, brands, options]: Asked) {
  const learned = styleAffinity(feedback), hidden = new Set(rejected), moment = MOMENTS.find(entry => entry.id === options.moment), weather = options.weather ?? moment?.weather ?? usual(options.date ?? new Date()), chosen = new Set(preferences.directions ?? []);
  const liked = new Map<string, number>();
  saved.forEach(outfit => outfit.itemIds.forEach(id => liked.set(id, (liked.get(id) ?? 0) + 1)));
  const owned = items.filter(item => !item.laundry && item.occasions.includes(occasion) && (item.id === options.pinned || (available(item, options.profile) && (!item.wanted || options.wanted))));
  const worn = owned.filter(item => item.id === options.pinned || !unwearable(item, weather)), covers = (list: Garment[]) => list.some(item => item.category === 'Ayakkabılar') && (list.some(item => item.category === 'Elbiseler') || (list.some(item => item.category === 'Üstler') && list.some(item => item.category === 'Altlar')));
  const usable = covers(worn) ? worn : owned;
  const women = options.profile?.collections?.length ? options.profile.collections.includes('Kadın') : options.profile?.gender === 'Kadın' || (options.profile?.gender !== 'Erkek' && usable.some(item => WOMENS.has(traits(item).kind)));
  const men = !options.profile?.collections?.length || options.profile.collections.includes('Erkek');
  const own = new Map(usable.map(item => [item, item.styles.reduce((sum, style) => sum + (preferences.styles.includes(style) ? 1 : 0) + (learned[style] ?? 0) * .8, 0)
    + (item.category === 'Ayakkabılar' || preferences.fits.includes(item.fit) ? .7 : 0) + Math.min(liked.get(item.id) ?? 0, 3) * .4 + (item.brand && brands.includes(item.brand) ? 1.5 : 0) + (options.itemBonus?.(item) ?? 0)]));
  // Colours that suit the person's face: enough to choose between two good outfits, never enough to save a bad one.
  const reading = heard(options.profile), face = new Map(reading ? usable.map(item => [item, suitOf(item, reading)]) : []), facing = (item?: Garment) => item && face.get(item) || 0;
  const flatter = (slots: Slots, parts: Garment[]) => {
    if (!reading) return 0;
    const lights = parts.filter(item => item !== slots.shoes).map(item => traits(item).light), range = Math.max(...lights) - Math.min(...lights);
    return facing(slots.top ?? slots.dress) * 3 + facing(slots.under) + facing(slots.outer) * 1.2 + (reading.contrast > 0 && range > 45 || reading.contrast < 0 && range < 35 ? .8 : 0);
  };
  const pin = usable.find(item => item.id === options.pinned), of = (category: Category) => pin?.category === category ? [pin] : usable.filter(item => item.category === category);
  const extra = pin && ['Çantalar', 'Aksesuarlar'].includes(pin.category) ? pin : undefined;

  const open = DIRECTIONS.filter(entry => entry.for === 'Kadın' ? women : !entry.for || men || !women);
  type Candidate = { entry: Direction; formulas: Formula[] };
  /** The looks a top and bottom can still become; checked once, not again for every pair of shoes. */
  const candidatesFor = (base: Pick<Slots, 'top' | 'bottom' | 'dress'>): Candidate[] => open.flatMap(entry => { const formulas = entry.formulas.filter(formula => formula.dress ? !!base.dress : listed(formula.top, base.top) && listed(formula.bottom, base.bottom)); return formulas.length ? [{ entry, formulas }] : []; });
  function judge(slots: Slots, candidates: Candidate[]): Judged | undefined {
    const parts = [slots.outer, slots.top, slots.under, slots.dress, slots.bottom, slots.shoes].filter((item): item is Garment => !!item);
    if (clash(slots)) return;
    const levels = parts.map(item => traits(item).formal), spread = Math.max(...levels) - Math.min(...levels), fabrics = new Set(parts.map(item => traits(item).fabric)).size;
    const colour = colours(slots, parts), cut = shape(slots), tale = story(slots, parts);
    const strong = parts.flatMap(item => traits(item).strong), promised = !!moment && (moment.sign ?? []).every(group => parts.some(item => group.includes(traits(item).kind))) && (!moment.under || !!slots.under);
    let direction: Direction | undefined, line = '', best = 0;
    for (const { entry, formulas } of candidates) {
      const formula = formulas.find(option => fits(option, slots, parts, weather.temperature));
      if (!formula) continue;
      const voice = strong.filter(({ only, not }) => only ? !only.includes(entry.id) : not!.includes(entry.id)).length;
      const value = 8 + (chosen.has(entry.id) ? 18 : 0) + entry.styles.filter(style => preferences.styles.includes(style)).length * 4 + (formula.palette ? .6 : 0) + (formula.loose ? 1 : 0) + (formula.fabrics ? .8 : 0) + (formula.layer === 'must' ? .5 : 0) + (formula.marks ? chosen.has(entry.id) ? 2 : .5 : 0) - (occasion === 'İş' && !chosen.has(entry.id) && entry.styles.includes('Sokak stili') ? 6 : 0) + (formula.tone ? 1.5 : 0) + (moment?.suits?.includes(entry.id) ? 6 : 0) - voice * 6 + known(entry, parts);
      if (value > best) { best = value; direction = entry; line = formula.line; }
    }
    // In the heat there is nothing to layer, so less is asked. A look the person chose, or a situation, sets its own rules.
    const enough = weather.temperature >= 24 ? .5 : 2, seen = occasion === 'Spor' ? enough : interest(slots), asked = !!direction && (chosen.has(direction.id) || promised), dull = seen < enough, free = !chosen.size && !moment;
    const plain = everyday(slots) || !direction || dull && !asked;
    const score = best + colour.score + cut.score + (colour.score < -3 ? 0 : tale.score * (chosen.size || moment ? .5 : 1)) + depth(slots, weather.temperature) + (fabrics - 2) * 1.2 - (spread > 2.4 ? (spread - 2.4) * 4 : 0) - Math.abs(levels.reduce((sum, level) => sum + level, 0) / levels.length - TARGET[occasion]) * 2.2
      + comfort(slots, parts, weather) + (free ? Math.min(seen, 4) * 1.5 - (dull ? 5 : 0) + (matching(slots) ? 2 : 0) : 0) + flatter(slots, parts) + (!slots.under ? 0 : traits(slots.top!).kind === 'triko' ? -.5 : .5) + (promised && (moment!.sign || moment!.under) ? 7 : 0) - (slots.top && traits(slots.top).kind === 'tisort' && weather.temperature < 20 ? 4 : 0) - (weather.temperature >= 25 && slots.top && traits(slots.top).colour === 'Siyah' && slots.bottom && traits(slots.bottom).colour === 'Siyah' ? 4 : 0) + (slots.outer && traits(slots.outer).kind === 'kaban' ? 1.2 : 0) - (everyday(slots) ? 16 : 0) + (moment ? parts.reduce((sum, item) => sum + (moment.prefer.includes(traits(item).kind) ? 1.6 : moment.avoid.includes(traits(item).kind) ? -5 : 0), 0) : 0) + parts.reduce((sum, item) => sum + (own.get(item) ?? 0), 0) / parts.length * 2;
    return { slots, parts, score, seen, direction: plain ? undefined : direction, plain, line: promised ? moment!.line : line, other: () => tale.say || colour.say() || cut.say() || line };
  }

  const picked = DIRECTIONS.filter(entry => chosen.has(entry.id)), favourites = picked.flatMap(entry => entry.formulas);
  const called = (item: Garment) => favourites.reduce((most, formula) => Math.max(most, (listed(formula.shoes, item) || listed(formula.outer, item) ? 3 : 0) + (formula.marks && pattern(formula.marks).test(traits(item).text) ? 3 : 0)), 0) + (picked.length ? Math.max(...picked.map(entry => known(entry, [item]))) : 0) + (moment?.prefer.includes(traits(item).kind) ? 2 : 0) + (moment?.sign?.some(group => group.includes(traits(item).kind)) ? 3 : 0);
  // The pairs that can still become a look go first; only they are tried with every pair of shoes and every coat.
  const shades = (formula: Formula, pair: Garment[]) => (!formula.palette || pair.every(item => formula.palette!.includes(item.colorName) || traits(item).fabric === 'denim')) && (formula.tone !== 'one' || ONE_COLOUR.some(family => pair.every(item => family.includes(item.colorName)))) && (formula.tone !== 'black' || pair.every(item => item.colorName === 'Siyah'));
  const rough = (top: Garment, bottom: Garment) => { const t = traits(top).kind, b = traits(bottom).kind; const fit = open.filter(entry => entry.formulas.some(formula => formula.top?.includes(t) && formula.bottom?.includes(b) && shades(formula, [top, bottom]))); return called(top) + called(bottom) + Math.min(fit.length, 6) + (fit.some(entry => chosen.has(entry.id)) ? 20 : 0) + (fit.some(entry => moment?.suits?.includes(entry.id)) ? 4 : 0) + (own.get(top) ?? 0) + (own.get(bottom) ?? 0) + facing(top) * 2 + (t === 'tisort' && b === 'jean' ? -3 : 0); };
  const pairs: { top: Garment; bottom: Garment; value: number }[] = [], bottoms = of('Altlar');
  for (const top of of('Üstler')) { for (const bottom of bottoms) pairs.push({ top, bottom, value: rough(top, bottom) }); yield; }
  pairs.sort((a, b) => b.value - a.value);
  const perTop = new Map<string, number>(), kept = pairs.filter(({ top }) => { const count = (perTop.get(top.id) ?? 0) + 1; perTop.set(top.id, count); return count <= 5; }).slice(0, 45);
  const bases: Omit<Slots, 'shoes' | 'outer'>[] = pin?.category === 'Elbiseler' ? [] : kept.map(({ top, bottom }) => ({ top, bottom }));
  // A shirt under a vest or knit, a tee under a cardigan: two choices for each, the best pairs first.
  // On a warm day the only layer is a shirt worn open, like a jacket.
  if (weather.temperature < 30) {
    const warm = weather.temperature >= 21;
    const below = usable.filter(item => item.category === 'Üstler' && BELOW.has(traits(item).kind)).sort((a, b) => (own.get(b) ?? 0) - (own.get(a) ?? 0));
    const layered = bases.flatMap(base => { const over = traits(base.top!); return below.filter(item => UNDER[over.kind]?.includes(traits(item).kind) && (over.kind === 'gomlek' || !/ekose|kareli|oduncu/.test(traits(item).pattern)) && (over.kind === 'gomlek' ? over.volume >= 2 && (!!over.pattern || weather.temperature >= 16) && ['jean', 'kargo', 'sort', 'kumas'].includes(traits(base.bottom!).kind) : !warm) && (over.volume > 0 || traits(item).volume < 1) && item.colorName !== base.top!.colorName && Math.abs(traits(item).light - over.light) > (over.kind === 'gomlek' ? 3 : 12)).slice(0, 2).map(under => ({ ...base, under })); });
    bases.push(...layered.slice(0, 24));
  }
  if (!pin || !['Üstler', 'Altlar'].includes(pin.category)) bases.push(...of('Elbiseler').slice(0, 30).map(dress => ({ dress })));
  // In a large wardrobe the choice is made among pieces that look different, not among six white sneakers.
  const varied = (list: Garment[], count: number) => { const turns = new Map<string, number>(); return list.map(item => { const turn = turns.get(alike(item)) ?? 0; turns.set(alike(item), turn + 1); return { item, value: (own.get(item) ?? 0) + called(item) - turn * 3 }; }).sort((a, b) => b.value - a.value).slice(0, count).map(entry => entry.item); };
  const shoes = varied(of('Ayakkabılar'), 9), coats = varied(of('Dış giyim'), 7);
  // On a cold day going out without a coat is not an option, unless there is none.
  const outers = [...(coats.length && (pin?.category === 'Dış giyim' || weather.temperature < 12) ? [] : [undefined]), ...coats];
  const found: Judged[] = [];
  for (const base of bases) {
    const looks = candidatesFor(base);
    for (const shoe of shoes) {
      yield;
      const candidates = looks.flatMap(({ entry, formulas }) => { const left = formulas.filter(formula => listed(formula.shoes, shoe)); return left.length ? [{ entry, formulas: left }] : []; });
      const judged = outers.flatMap(outer => judge({ ...base, shoes: shoe, outer }, candidates) ?? []).sort((a, b) => b.score - a.score);
      found.push(...judged.slice(0, 3).filter(look => look.score > NEVER));
    }
  }
  yield;
  // One bag finishes the outfit when there is one that goes with the shoes.
  const bags = extra || occasion === 'Spor' ? [] : usable.filter(item => item.category === 'Çantalar' && !/sırt|spor|valiz/.test(lower(`${item.name} ${item.subtype ?? ''}`)));
  const bagFor = (look: Judged) => bags.find(bag => bag.colorName === look.slots.shoes.colorName) ?? bags.find(bag => look.parts.some(item => item.colorName === bag.colorName));
  const ranked: { look: Judged; id: string; extra?: Garment }[] = [];
  // The best few hundred are plenty to choose from; only those need an id.
  for (const look of found.sort((a, b) => b.score - a.score)) {
    const added = extra ?? bagFor(look), id = outfitId([...look.parts, ...(added ? [added] : [])].map(item => item.id), occasion);
    if (!hidden.has(id)) ranked.push({ look, id, extra: added });
    if (ranked.length >= 400) break;
  }
  return { ranked, weather, owned };
}
// What a piece is to the stylist. Its pictures and how often it was worn change often and change nothing here.
const marks = new WeakMap<Garment, string>();
const markOf = (item: Garment) => {
  let mark = marks.get(item);
  if (mark === undefined) {
    const { image, originalImage, secondImage, secondOriginal, brush, backdrop, studioTries, studioTried, lastWorn, wearCount, washedAt, addedAt, restUntil, ...rest } = item;
    marks.set(item, mark = JSON.stringify([!!image, rest]));
  }
  return mark;
};
/** Everything an answer depends on, as text: the same question gets the same answer without thinking again. */
function question([items, preferences, occasion, saved, rejected, feedback, brands, { profile, itemBonus, date, wanted, ...rest }]: Asked): string {
  const month = rest.weather || rest.moment && MOMENTS.find(entry => entry.id === rest.moment)?.weather ? '' : (date ?? new Date()).getMonth();
  return [occasion, month, !!wanted, JSON.stringify(rest), textOf(preferences), textOf(profile), textOf(feedback), brands.join(), rejected.join(), saved.map(outfit => outfit.itemIds.join()).join(';'), itemBonus ? items.map(itemBonus).join() : '', items.map(markOf).join()].join('\n');
}
export function recommend(items: Garment[], preferences: Preferences, occasion: Occasion, saved: Outfit[], rejected: string[], feedback: Feedback[] = [], brands: string[] = [], options: StylistOptions = {}): Outfit[] {
  const asked: Asked = [items, preferences, occasion, saved, rejected, feedback, brands, options];
  return [...remembered(question(asked), () => choose(asked))];
}
function* choose(asked: Asked): Generator<undefined, Outfit[]> {
  const { ranked, weather, owned } = yield* rank(...asked), [, preferences, occasion] = asked;
  const make = (look: Judged, extra: Garment | undefined, again: boolean): Outfit => {
    const parts = extra ? [...look.parts, extra] : look.parts, itemIds = parts.map(item => item.id), wants = parts.filter(item => item.wanted);
    const tones = [...new Set(look.parts.filter(item => item !== look.slots.shoes).map(item => lower(item.colorName)))].slice(0, 2);
    // The title says which pieces make the look, not its colours; only the one-colour look is about colour.
    const entry = look.direction, telling = entry ? look.parts.filter(item => !lower(entry.tr).includes(called(item))).sort((a, b) => known(entry, [b]) - known(entry, [a])).slice(0, 2) : [], pieces = [...new Set(look.parts.filter(item => telling.includes(item)).map(called))];
    const reason = look.plain ? plainAdvice(look.slots) : `${again || !look.line ? look.other() : look.line} ${howToWear(look.slots, weather)}`.trim();
    return { id: outfitId(itemIds, occasion), itemIds, occasion, title: look.direction ? look.direction.id === 'all-black' ? look.direction.tr : `${look.direction.tr}: ${list(look.direction.id === 'monochrome' ? tones : pieces)}` : 'Güvenli seçim', ...(look.direction ? { direction: look.direction.id } : {}), reason: wants.length ? `${reason} Almak istediğin ${list(wants.map(item => lower(item.name)))} ile.` : reason };
  };
  // Plain combinations fill the list only when the wardrobe has little else to offer, the ones with nothing to look at last of all.
  const styled = ranked.filter(entry => !entry.look.plain), tops = new Set(styled.map(({ look }) => look.slots.top ?? look.slots.dress)).size, rest = ranked.filter(entry => entry.look.plain), better = rest.filter(entry => entry.look.seen > 0);
  const pool = styled.length >= 3 && tops >= 3 ? styled : [...styled, ...(styled.length + better.length >= 3 ? better : rest).slice(0, 12)];
  const selected: Outfit[] = [], reused = new Map<string, number>(), told = new Map<string, number>();
  while (pool.length && selected.length < 12) {
    yield;
    let bestIndex = 0, bestAdjusted = -Infinity;
    pool.forEach(({ look }, index) => {
      const repeats = look.parts.reduce((sum, item) => sum + ((reused.get(item.id) ?? 0) + (reused.get(alike(item)) ?? 0) * .6) * (item.category === 'Üstler' || item.category === 'Elbiseler' ? 3.2 : item.category === 'Ayakkabılar' ? 1.8 : 2.4), 0);
      const adjusted = look.score - (look.plain ? 20 : 0) - repeats - (told.get(look.direction?.id ?? '') ?? 0) * 3.5;
      if (adjusted > bestAdjusted) { bestAdjusted = adjusted; bestIndex = index; }
    });
    const { look, extra } = pool.splice(bestIndex, 1)[0], again = (told.get(look.direction?.id ?? '') ?? 0) > 0;
    look.parts.forEach(item => [item.id, alike(item)].forEach(key => reused.set(key, (reused.get(key) ?? 0) + 1)));
    told.set(look.direction?.id ?? '', (told.get(look.direction?.id ?? '') ?? 0) + 1);
    selected.push(make(look, extra, again));
  }
  // A look the person chose is never named without its pieces; say what is missing instead.
  const absent = DIRECTIONS.filter(entry => preferences.directions?.includes(entry.id) && !ranked.some(({ look }) => look.direction?.id === entry.id)).flatMap(entry => { const piece = missingFor(owned, entry.id); return piece ? [`${entry.tr} için dolabına ${piece} eklenirse tamamlanır.`] : []; });
  if (selected[0] && absent.length) selected[0] = { ...selected[0], reason: `${selected[0].reason} ${absent[0]}` };
  return selected;
}
const CALLED: Partial<Record<Kind, string>> = { tisort: 'tişört', body: 'body', atlet: 'atlet', bluz: 'bluz', gomlek: 'gömlek', polo: 'polo yaka', triko: 'triko', balikci: 'balıkçı yaka', hirka: 'hırka', sweat: 'sweatshirt', kapsonlu: 'kapüşonlu', yelek: 'örgü yelek', jean: 'jean', kumas: 'kumaş pantolon', kargo: 'kargo pantolon', esofman: 'eşofman altı', tayt: 'tayt', etek: 'etek', sort: 'şort', deri: 'deri ceket', denim: 'denim ceket', blazer: 'blazer', bomber: 'bomber ceket', sisme: 'şişme mont', kaban: 'uzun palto', trenckot: 'trençkot', yagmurluk: 'teknik yağmurluk', ceket: 'kısa ceket', sneaker: 'sneaker', loafer: 'loafer', klasik: 'klasik ayakkabı', bot: 'bot', postal: 'postal', cizme: 'çizme', topuklu: 'topuklu ayakkabı', babet: 'babet', sandalet: 'sandalet', elbise: 'elbise', tulum: 'tulum', ugg: 'kürklü bot', polar: 'polar' };
/** What a piece is called in a title; the telling word in its name wins over its kind. */
const called = (item: Garment) => { const { kind, text } = traits(item); return SPECIAL.find(([marks, of]) => of === kind && marks.test(text))?.[2] ?? CALLED[kind] ?? lower(item.name); };
const SPECIAL: [RegExp, Kind, string][] = [[/kolej/, 'bomber', 'kolej montu'], [/koşu/, 'sneaker', 'koşu ayakkabısı'], [/süet/, 'ceket', 'süet ceket'], [/işçi/, 'ceket', 'işçi ceketi'], [/kovboy/, 'cizme', 'kovboy çizmesi'], [/retro/, 'sneaker', 'retro sneaker'], [/trekking/, 'bot', 'trekking botu'], [/chelsea/, 'bot', 'chelsea bot'], [/çizgili/, 'tisort', 'çizgili üst'], [/tunik/, 'bluz', 'tunik'], [/oxford/, 'gomlek', 'oxford gömlek'], [/chino/, 'kumas', 'chino'], [/haki/, 'kargo', 'haki kargo'], [/ekose|kareli|oduncu/, 'gomlek', 'ekose gömlek'], [/fitilli/, 'kumas', 'fitilli pantolon'], [/keten/, 'kumas', 'keten pantolon']];
/** The piece or two that keep a look out of reach; nothing when the kinds are all there. */
export function missingFor(items: Garment[], direction: string): string | undefined {
  const entry = DIRECTIONS.find(look => look.id === direction), has = new Set(items.map(item => traits(item).kind));
  if (!entry) return;
  const name = (kinds: Kind[]) => CALLED[entry.core.find(kind => kinds.includes(kind)) ?? kinds[0]] ?? '';
  const gaps = entry.formulas.map(formula => [...(formula.dress ? (has.has('elbise') || has.has('tulum') ? [] : ['elbise']) : [formula.top!, formula.bottom!].filter(kinds => !kinds.some(kind => has.has(kind))).map(name)), ...[formula.shoes, ...(formula.layer === 'must' ? [formula.outer!] : [])].filter(kinds => !kinds.some(kind => has.has(kind))).map(name)]);
  return list(gaps.sort((a, b) => a.length - b.length)[0]) || undefined;
}
/** The small thing a stylist would fix in front of the mirror. */
function howToWear({ top, under, bottom, shoes, outer }: Slots, { temperature }: Conditions): string {
  const t = top && traits(top), b = bottom && traits(bottom), s = traits(shoes).kind, o = outer && traits(outer).kind;
  if (t?.kind === 'gomlek' && under) return 'Gömleğin önünü açık bırak, içteki tişört görünsün.';
  if (t && under) return traits(under).kind === 'gomlek' ? `Gömleğin yakası ${t.kind === 'yelek' ? 'yeleğin' : t.kind === 'hirka' ? 'hırkanın' : 'trikonun'} dışında kalsın.` : t.kind === 'hirka' ? 'Hırkanın önünü açık bırak, içteki görünsün.' : 'İçteki üstü pantolona sok, yelek düz insin.';
  if (t?.kind === 'kapsonlu' && o && ['kaban', 'deri', 'trenckot', 'blazer'].includes(o)) return 'Kapüşonu yakanın dışına çıkar.';
  if (b?.kind === 'tayt' && ['cizme', 'bot', 'ugg'].includes(s)) return o === 'kaban' ? 'Kabanın önünü açık bırak, boy çizgisi uzasın.' : 'Taytı ayakkabının içinde bırak, çizgi bölünmesin.';
  if (b?.kind === 'jean' && ['loafer', 'babet'].includes(s)) return 'Paçayı bir kat kıvır, ayakkabı görünsün.';
  if (b && b.volume >= 2 && t && t.volume < 1) return 'Üstü içeri sok, bel yerini bulsun.';
  if (t?.kind === 'gomlek') return temperature >= 18 ? 'Kolları iki kat kıvır, üst iki düğme açık kalsın.' : o ? 'Gömleği içeri sok, üst düğme açık kalsın.' : 'Kolları bir kat kıvır.';
  if (t && ['triko', 'sweat'].includes(t.kind) && b && ['kumas', 'jean', 'etek'].includes(b.kind)) return b.kind === 'etek' ? 'Üstün ucunu bele kat, etek akışını göstersin.' : t.kind === 'triko' ? 'Trikonun yalnız ön ucunu içeri sok.' : 'Kolları hafifçe yukarı çek.';
  if (t?.kind === 'tisort' && o) return 'Tişörtü içeri sok, bel çizgisi görünsün.';
  if (b?.kind === 'jean' && ['bot', 'postal'].includes(s)) return 'Paça botun üstüne düz düşsün.';
  if (o === 'trenckot' || o === 'kaban') return 'Önünü açık bırak, içteki katman görünsün.';
  return '';
}
/** An honest word about a combination that works but says nothing, and what would change it. */
function plainAdvice({ top, bottom, shoes, outer }: Slots): string {
  const t = top && traits(top).kind, b = bottom && traits(bottom).kind, s = traits(shoes).kind;
  if (t === 'tisort' && b === 'jean') return s === 'sneaker' ? 'Rahat ama sıradan. Tişört yerine triko, sneaker yerine loafer veya bot gelirse kombin karakter kazanır.' : 'Rahat ama sıradan. Üstüne uzun bir palto veya blazer gelirse kombin karakter kazanır.';
  if (!outer) return 'Uyumlu ama eksik. Bir dış katman, örneğin palto veya blazer, bunu kombine çevirir.';
  return 'Uyumlu ama iddiasız. Farklı dokuda bir üst veya ayakkabı bunu canlandırır.';
}

/** The pieces that would open the most new looks in this wardrobe. */
export function buyingIdeas(items: Garment[], preferences: Preferences, profile?: Profile, date = new Date()): { name: string; looks: number; item: Garment }[] {
  const women = profile?.collections?.includes('Kadın') && !profile.collections.includes('Erkek');
  const options: [string, Category, string, string, Garment['fit']][] = [
    ['Antrasit yün palto', 'Dış giyim', '#4B4D52', 'Gri', 'Düz'], ['Ekru balıkçı yaka triko', 'Üstler', '#E7DFD0', 'Ekru', 'Düz'], ['Kahve pileli kumaş pantolon', 'Altlar', '#5B4334', 'Kahve', 'Bol'], ['Kahve süet loafer', 'Ayakkabılar', '#826652', 'Kahve', 'Düz'],
    ['Zeytin yeşili triko', 'Üstler', '#5F6547', 'Yeşil', 'Bol'], ['Bol gri kapüşonlu', 'Üstler', '#A9ABAE', 'Gri', 'Bol'], ['Bol açık mavi jean', 'Altlar', '#9DB8D2', 'Mavi', 'Bol'], ['Siyah chelsea bot', 'Ayakkabılar', '#343432', 'Siyah', 'Düz'], ['Bej trençkot', 'Dış giyim', '#C9B48F', 'Ekru', 'Düz'],
    ...(women ? [['Siyah tayt', 'Altlar', '#343432', 'Siyah', 'Dar'], ['Kahve deri çizme', 'Ayakkabılar', '#5C3A26', 'Kahve', 'Düz'], ['Ekru saten etek', 'Altlar', '#EBE2CF', 'Ekru', 'Düz']] as [string, Category, string, string, Garment['fit']][] : []),
  ];
  const taken = new Map<Category, number>();
  return options.map(([name, category, color, colorName, fit], index) => {
    const item: Garment = { id: `fikir-${index}`, name, category, color, colorName, fit, styles: ['Minimal', 'Klasik'], occasions: ['Günlük', 'İş', 'Dışarıda'], art: 'fikir', wanted: true };
    const asked: Asked = [[...items, item], preferences, 'Günlük', [], [], [], [], { pinned: item.id, profile, date }];
    return { name, item, looks: remembered(`kaç\n${question(asked)}`, function* () { return (yield* rank(...asked)).ranked.filter(entry => !entry.look.plain).length; }) };
  }).filter(entry => entry.looks > 0).sort((a, b) => b.looks - a.looks || a.item.id.localeCompare(b.item.id)).filter(({ item }) => {
    const count = (taken.get(item.category) ?? 0) + 1; taken.set(item.category, count);
    return count <= 2;
  }).slice(0, 4);
}
