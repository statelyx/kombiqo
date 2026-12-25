import { available } from './wardrobe-tools';
import { Category, Feedback, Garment, Occasion, Outfit, outfitId, Preferences, Profile, Style, styleAffinity } from './domain';

// The stylist: what a piece is, which looks it can be part of, and why a combination works.
// Everything runs on the phone. Sources and the reasoning behind the rules: docs/stylist.md.

export type Kind = 'tisort' | 'body' | 'atlet' | 'bluz' | 'gomlek' | 'polo' | 'triko' | 'balikci' | 'hirka' | 'sweat' | 'kapsonlu' | 'yelek'
  | 'jean' | 'kumas' | 'kargo' | 'esofman' | 'tayt' | 'etek' | 'sort'
  | 'deri' | 'denim' | 'blazer' | 'bomber' | 'sisme' | 'kaban' | 'trenckot' | 'yagmurluk' | 'polar' | 'ceket'
  | 'sneaker' | 'loafer' | 'klasik' | 'bot' | 'postal' | 'cizme' | 'topuklu' | 'ugg' | 'babet' | 'sandalet' | 'elbise' | 'tulum' | 'ek';
type Fabric = 'deri' | 'süet' | 'denim' | 'yün' | 'örgü' | 'saten' | 'keten' | 'kadife' | 'teknik kumaş' | 'pamuk' | 'kumaş';
type Traits = { kind: Kind; fabric: Fabric; colour: string; light: number; volume: number; formal: number; warm: number };

const NAMES: Partial<Record<Category, [RegExp, Kind][]>> = {
  'Üstler': [[/balıkçı|boğazlı/, 'balikci'], [/kapüşon|kapşon|hoodie/, 'kapsonlu'], [/body|badi/, 'body'], [/atlet|askılı|büstiyer|crop/, 'atlet'], [/polo/, 'polo'], [/hırka/, 'hirka'], [/yelek|süveter/, 'yelek'], [/sweat/, 'sweat'], [/gömlek/, 'gomlek'], [/triko|kazak/, 'triko'], [/bluz|tunik/, 'bluz']],
  'Altlar': [[/tayt/, 'tayt'], [/kargo/, 'kargo'], [/eşofman|jogger/, 'esofman'], [/şort|bermuda/, 'sort'], [/etek/, 'etek'], [/jean|kot|denim/, 'jean']],
  'Dış giyim': [[/şişme|puf/, 'sisme'], [/trençkot|pardösü/, 'trenckot'], [/yağmurluk|rüzgarlık|rüzgârlık/, 'yagmurluk'], [/polar/, 'polar'], [/blazer/, 'blazer'], [/kaban|palto|kaşe/, 'kaban'], [/bomber|kolej/, 'bomber'], [/deri/, 'deri'], [/denim|kot|jean/, 'denim'], [/mont|parka/, 'sisme']],
  'Ayakkabılar': [[/ugg|kürklü bot|koyun derisi/, 'ugg'], [/çizme/, 'cizme'], [/postal/, 'postal'], [/topuklu|stiletto/, 'topuklu'], [/loafer|makosen/, 'loafer'], [/babet/, 'babet'], [/sandalet|terlik/, 'sandalet'], [/klasik|bağcıklı|oxford|derby/, 'klasik'], [/bot(?!e)|ugg/, 'bot']],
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
  const cut = { Dar: 0, 'Düz': 1, Bol: 2 }[item.fit] ?? 1;
  const made: Traits = {
    kind, fabric, colour: item.colorName, light: lightness(item.color), formal: FORMAL[kind], volume: LAYERED.has(kind) ? 0 : ['sisme', 'kaban'].includes(kind) ? Math.max(1.5, cut) : cut,
    warm: Math.max(-1, (WARM[kind] ?? .4) + (item.warmth === 'Sıcak' ? .5 : item.warmth === 'Hafif' && item.category !== 'Ayakkabılar' ? -.4 : 0)),
  };
  seen.set(item, made);
  return made;
}

// --- Directions -------------------------------------------------------------

type Formula = { top?: Kind[]; bottom?: Kind[]; dress?: true; shoes: Kind[]; outer?: Kind[]; layer?: 'must' | 'never'; palette?: string[]; /** Least volume of top and bottom. */ loose?: [number, number]; slim?: true; fabrics?: number; warm?: true; line: string };
export type Direction = { id: string; name: string; line: string; styles: Style[]; for?: 'Kadın'; formulas: Formula[] };
const CALM = ['Siyah', 'Beyaz', 'Ekru', 'Gri', 'Lacivert', 'Kahve'], RICH = ['Ekru', 'Beyaz', 'Lacivert', 'Gri', 'Kahve', 'Yeşil', 'Mavi', 'Bordo'], EARTH = ['Kahve', 'Ekru', 'Yeşil', 'Bordo', 'Turuncu', 'Beyaz', 'Mavi', 'Lacivert', 'Siyah'];
const COATS: Kind[] = ['kaban', 'trenckot', 'blazer'];
export const DIRECTIONS: Direction[] = [
  { id: 'old-money', name: 'Old money', line: 'Logosuz, iyi kesimli, rahat: triko, pileli pantolon, loafer, uzun palto.', styles: ['Klasik'], formulas: [
    { top: ['triko', 'balikci', 'polo', 'gomlek', 'hirka', 'yelek'], bottom: ['kumas'], shoes: ['loafer', 'klasik', 'bot'], outer: COATS, palette: RICH, line: 'Kumaş pantolon ve sade triko, logoya gerek bırakmaz.' },
    { top: ['triko', 'balikci', 'gomlek'], bottom: ['jean'], shoes: ['loafer', 'bot'], outer: COATS, layer: 'must', palette: RICH, line: 'Düz jean, palto ve deri ayakkabının yanında özenli durur.' },
    { top: ['gomlek', 'polo'], bottom: ['sort', 'kumas'], shoes: ['loafer', 'sandalet'], layer: 'never', palette: RICH, warm: true, line: 'Hafif gömlek ve loafer, yaz rahatlığını toparlar.' }] },
  { id: 'quiet-luxury', name: 'Quiet luxury', line: 'Az renk, iyi doku. Tek renk ailesi içinde kat kat giyinmek.', styles: ['Minimal', 'Klasik'], formulas: [
    { top: ['triko', 'balikci', 'body', 'gomlek', 'hirka'], bottom: ['kumas', 'etek'], shoes: ['loafer', 'cizme', 'bot', 'topuklu', 'babet'], outer: ['kaban', 'blazer', 'trenckot'], layer: 'must', palette: CALM, fabrics: 3, line: 'Gösterişi renk değil doku yapıyor.' }] },
  { id: 'dark-academia', name: 'Dark academia', line: 'Koyu tonlar, yün palto, balıkçı yaka, loafer.', styles: ['Klasik'], formulas: [
    { top: ['balikci', 'triko', 'gomlek', 'yelek', 'hirka'], bottom: ['kumas', 'etek'], shoes: ['loafer', 'klasik', 'bot'], outer: ['kaban', 'blazer'], layer: 'must', palette: ['Siyah', 'Kahve', 'Gri', 'Bordo', 'Yeşil', 'Ekru'], fabrics: 3, line: 'Koyu tonlar ve yün, kitapçı havası verir.' }] },
  { id: 'preppy', name: 'Preppy', line: 'Kolej çizgisi: gömlek, polo, blazer, canlı tek renk.', styles: ['Klasik', 'Sportif'], formulas: [
    { top: ['gomlek', 'polo', 'triko', 'yelek'], bottom: ['kumas', 'etek', 'sort'], shoes: ['loafer', 'sneaker'], outer: ['blazer', 'bomber'], palette: ['Lacivert', 'Beyaz', 'Bordo', 'Yeşil', 'Ekru', 'Mavi', 'Kırmızı'], line: 'Kolej düzeni, rahat ayakkabıyla yumuşuyor.' }] },
  { id: 'smart-casual', name: 'Smart casual', line: 'Bir parça resmî, bir parça rahat: blazer ile jean, triko ile kumaş pantolon.', styles: ['Klasik', 'Minimal'], formulas: [
    { top: ['triko', 'balikci', 'polo', 'gomlek', 'bluz', 'body'], bottom: ['jean'], shoes: ['loafer', 'bot', 'klasik', 'topuklu', 'babet'], outer: ['blazer', 'kaban', 'trenckot'], layer: 'must', line: 'Jean rahatlatıyor, üst katman toparlıyor.' },
    { top: ['tisort', 'triko', 'polo', 'balikci'], bottom: ['kumas'], shoes: ['sneaker', 'loafer', 'bot'], outer: ['blazer', 'kaban', 'trenckot', 'ceket', 'bomber'], line: 'Kumaş pantolon rahat üstle ofisten akşama geçer.' }] },
  { id: 'scandi', name: 'Scandi', line: 'Geniş siluet, açık nötrler, kalın örgü ve sağlam ayakkabı.', styles: ['Minimal'], formulas: [
    { top: ['triko', 'balikci', 'sweat', 'hirka'], bottom: ['jean', 'kumas', 'etek'], shoes: ['bot', 'loafer', 'sneaker', 'postal', 'cizme'], outer: ['kaban', 'trenckot'], layer: 'must', palette: [...CALM, 'Mavi'], loose: [1, 1], line: 'Hacimli örgü ve düz alt, sade ama şekilli.' }] },
  { id: 'parisienne', name: 'Parisienne', line: 'Jean, iyi bir ceket ve deri ayakkabı; fazlası çabalamış görünür.', styles: ['Minimal', 'Romantik'], for: 'Kadın', formulas: [
    { top: ['triko', 'gomlek', 'body', 'hirka', 'bluz', 'balikci'], bottom: ['jean'], shoes: ['babet', 'loafer', 'cizme', 'bot', 'topuklu'], outer: ['trenckot', 'blazer', 'kaban', 'deri'], layer: 'must', line: 'Jean aynı kalır, farkı ceket ve ayakkabı yapar.' }] },
  { id: 'model-off-duty', name: 'Model off-duty', line: 'Dar bir taban, üstüne büyük bir kaban, ayakta çizme veya bot.', styles: ['Minimal', 'Sokak stili'], for: 'Kadın', formulas: [
    { top: ['body', 'balikci', 'atlet', 'triko', 'tisort'], bottom: ['tayt'], shoes: ['cizme', 'bot', 'postal', 'ugg'], outer: ['kaban', 'sisme', 'blazer', 'deri', 'trenckot'], layer: 'must', line: 'Dar taban bacağı uzatır, hacmi dış katman verir.' },
    { top: ['kapsonlu', 'sweat'], bottom: ['tayt', 'esofman'], shoes: ['cizme', 'bot', 'sneaker', 'ugg'], outer: ['kaban', 'sisme', 'deri'], layer: 'must', loose: [2, 0], line: 'Bol sweatshirt tayta örtü olur, kaban işi şehre taşır.' }] },
  { id: 'office-siren', name: 'Office siren', line: 'Vücuda oturan ofis: dar üst, etek veya pileli pantolon, blazer, topuk.', styles: ['Klasik', 'Romantik'], for: 'Kadın', formulas: [
    { top: ['gomlek', 'body', 'balikci', 'bluz', 'yelek'], bottom: ['etek', 'kumas'], shoes: ['topuklu', 'cizme'], outer: ['blazer', 'kaban', 'trenckot'], palette: [...CALM, 'Bordo'], line: 'Net kesim ve güçlü ayakkabı, ofis parçalarını akşama taşır.' }] },
  { id: 'boho', name: 'Boho chic', line: 'Süet, akan etek, toprak tonları ve çizme.', styles: ['Romantik'], for: 'Kadın', formulas: [
    { top: ['bluz', 'triko', 'hirka', 'gomlek', 'body'], bottom: ['etek', 'jean'], shoes: ['cizme', 'bot', 'sandalet'], outer: ['ceket', 'deri', 'kaban', 'denim'], palette: EARTH.filter(name => !['Siyah', 'Lacivert'].includes(name)), line: 'Toprak tonları ve çizme, yumuşak kumaşa ağırlık verir.' },
    { dress: true, shoes: ['cizme', 'bot'], outer: ['denim', 'ceket', 'deri', 'kaban'], palette: EARTH, line: 'Akan elbise, çizme ve ceketle yere basıyor.' }] },
  { id: 'coquette', name: 'Balletcore', line: 'Oturan hırka, saten etek, babet; pudra ve ekru.', styles: ['Romantik'], for: 'Kadın', formulas: [
    { top: ['hirka', 'body', 'bluz', 'atlet', 'triko'], bottom: ['etek'], shoes: ['babet', 'topuklu', 'loafer'], palette: ['Pembe', 'Beyaz', 'Ekru', 'Gri', 'Siyah', 'Bordo'], line: 'Küçük hırka ve akan etek, ölçüyü belde kuruyor.' }] },
  { id: 'street', name: 'Street', line: 'Bol üst, bol alt, sade sneaker. Güç logoda değil siluette.', styles: ['Sokak stili'], formulas: [
    { top: ['kapsonlu', 'sweat', 'tisort'], bottom: ['jean', 'kargo', 'kumas'], shoes: ['sneaker', 'postal', 'bot'], outer: ['bomber', 'sisme', 'denim', 'deri', 'kaban', 'ceket'], loose: [1.5, 1.5], line: 'Bol üst bol altla konuşur; dar jean bu dengeyi bozar.' },
    { top: ['kapsonlu'], bottom: ['jean', 'kargo', 'kumas'], shoes: ['sneaker', 'bot', 'postal'], outer: ['kaban', 'deri', 'blazer', 'trenckot'], layer: 'must', line: 'Kapüşon, düzgün kesimli dış katmanın ciddiyetini kırıyor.' }] },
  { id: 'hip-hop', name: 'Hip hop', line: '90’lar ölçüsü: büyük üst, geniş paça, şişme mont, iri bot veya sneaker.', styles: ['Sokak stili'], formulas: [
    { top: ['kapsonlu', 'sweat', 'tisort'], bottom: ['jean', 'kargo', 'esofman'], shoes: ['bot', 'postal', 'sneaker'], outer: ['sisme', 'bomber'], layer: 'must', loose: [1.5, 1.5], line: 'Mont, üst ve paça aynı bollukta; oran buradan geliyor.' }] },
  { id: 'skater', name: 'Skater', line: 'Bol jean, kapüşonlu veya açık gömlek, bez ayakkabı.', styles: ['Sokak stili', 'Sportif'], formulas: [
    { top: ['kapsonlu', 'tisort', 'sweat'], bottom: ['jean', 'kargo', 'sort'], shoes: ['sneaker'], loose: [1, 2], line: 'Geniş paça alçak ayakkabının üstüne düşüyor.' }] },
  { id: 'workwear', name: 'Workwear', line: 'Ham denim, sağlam ceket, bot. Dayanıklı ve biraz ağır.', styles: ['Sokak stili', 'Klasik'], formulas: [
    { top: ['triko', 'gomlek', 'sweat', 'tisort', 'kapsonlu'], bottom: ['jean', 'kargo', 'kumas'], shoes: ['bot', 'postal'], outer: ['ceket', 'denim', 'sisme', 'polar'], layer: 'must', palette: [...EARTH, 'Gri'], line: 'Sağlam ceket ve bot, sade parçalara ağırlık veriyor.' }] },
  { id: 'gorpcore', name: 'Gorpcore', line: 'Dağ kıyafeti şehirde: polar, kargo, teknik mont.', styles: ['Sportif', 'Sokak stili'], formulas: [
    { top: ['sweat', 'kapsonlu', 'tisort', 'triko'], bottom: ['kargo', 'esofman', 'kumas'], shoes: ['sneaker', 'bot'], outer: ['yagmurluk', 'sisme', 'polar'], layer: 'must', line: 'Teknik katman havaya hazır, gerisi sade.' }] },
  { id: 'sportswear', name: 'Sportswear', line: 'Eşofman altı veya tayt, üstüne şehirli bir dış katman.', styles: ['Sportif'], formulas: [
    { top: ['sweat', 'kapsonlu', 'tisort', 'triko', 'balikci'], bottom: ['esofman'], shoes: ['sneaker'], outer: ['kaban', 'bomber', 'trenckot', 'deri', 'sisme'], layer: 'must', line: 'Eşofmanın rahatlığını düzgün bir dış katman toparlıyor.' },
    { top: ['sweat', 'kapsonlu', 'tisort', 'atlet', 'body'], bottom: ['esofman', 'tayt', 'sort'], shoes: ['sneaker'], layer: 'never', line: 'Harekete uygun, takım gibi duran sade parçalar.' }] },
  { id: 'rock', name: 'Rock', line: 'Deri, koyu denim ve bot. Tek renk, çok doku.', styles: ['Sokak stili'], formulas: [
    { top: ['balikci', 'triko', 'tisort', 'gomlek', 'body', 'kapsonlu'], bottom: ['jean', 'etek'], shoes: ['bot', 'postal', 'cizme'], outer: ['deri'], layer: 'must', palette: ['Siyah', 'Gri', 'Bordo', 'Beyaz', 'Lacivert'], fabrics: 3, line: 'Deri ceketin sertliğini bot tamamlıyor.' },
    { top: ['balikci', 'triko', 'tisort', 'body'], bottom: ['kumas'], shoes: ['bot', 'postal', 'cizme'], outer: ['deri'], layer: 'must', palette: ['Siyah', 'Gri'], fabrics: 3, line: 'Koyu tek renk içinde deri ve bot öne çıkıyor.' }] },
  { id: 'riviera', name: 'Riviera', line: 'Keten, açık renkler, sandalet veya loafer.', styles: ['Minimal', 'Romantik', 'Klasik'], formulas: [
    { top: ['gomlek', 'polo', 'atlet', 'bluz', 'body'], bottom: ['kumas', 'sort', 'etek'], shoes: ['sandalet', 'loafer', 'sneaker', 'babet'], layer: 'never', palette: ['Beyaz', 'Ekru', 'Mavi', 'Kahve', 'Yeşil', 'Lacivert', 'Pembe'], warm: true, line: 'Açık renkler ve bol kesim sıcakta hava alır.' },
    { dress: true, shoes: ['sandalet', 'babet', 'sneaker'], layer: 'never', warm: true, line: 'Tek parça elbise, düz ayakkabıyla gün boyu rahat.' }] },
  { id: 'evening', name: 'Şehirde akşam', line: 'Elbise veya saten, üstüne net kesimli bir dış katman.', styles: ['Romantik', 'Klasik'], for: 'Kadın', formulas: [
    { dress: true, shoes: ['topuklu', 'cizme', 'bot', 'loafer', 'babet'], outer: ['kaban', 'blazer', 'deri', 'trenckot'], layer: 'must', line: 'Elbise yumuşak, dış katman keskin; ikisi birbirini tamamlıyor.' }] },
];

const alike = (item: Garment) => `${traits(item).kind}|${item.colorName}`;
// --- Judging an outfit ------------------------------------------------------

type Slots = { top?: Garment; bottom?: Garment; dress?: Garment; shoes: Garment; outer?: Garment };
export type Conditions = { temperature: number; rain?: boolean; wind?: number };
type Judged = { slots: Slots; parts: Garment[]; score: number; direction?: Direction; line: string; plain: boolean; other: string };
const NEUTRAL = new Set(CALM), NEVER = -100;
const FRIENDS = ['Bordo|Pembe', 'Mavi|Yeşil', 'Kırmızı|Mavi', 'Bordo|Yeşil', 'Turuncu|Yeşil', 'Mavi|Turuncu', 'Bordo|Mavi', 'Mavi|Pembe', 'Mor|Pembe', 'Mavi|Sarı', 'Pembe|Yeşil', 'Kırmızı|Pembe'];
const FAMILIES = [['Ekru', 'Kahve', 'Beyaz'], ['Siyah', 'Gri'], ['Mavi', 'Lacivert'], ['Bordo', 'Pembe', 'Kırmızı'], ['Gri', 'Beyaz', 'Ekru']];
const TARGET: Record<Occasion, number> = { 'Günlük': 1.8, 'İş': 2.8, 'Dışarıda': 2.2, Davet: 3.1, Spor: .6 };
const listed = (kinds: Kind[] | undefined, item: Garment | undefined) => !!item && !!kinds?.includes(traits(item).kind);
const capital = (text: string) => text.charAt(0).toLocaleUpperCase('tr') + text.slice(1);
const list = (words: string[]) => words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} ve ${words[words.length - 1]}`;

function clash({ top, bottom, dress, shoes, outer }: Slots): boolean {
  const t = top && traits(top), b = bottom && traits(bottom), s = traits(shoes), o = outer && traits(outer), coat = !!o && ['kaban', 'sisme'].includes(o.kind);
  const dressy = ['loafer', 'klasik', 'topuklu', 'babet'].includes(s.kind);
  return (b?.kind === 'esofman' && (dressy || t?.kind === 'gomlek' || o?.kind === 'blazer')) || (b?.kind === 'kargo' && ['klasik', 'babet'].includes(s.kind))
    || (b?.kind === 'sort' && (coat || ['klasik', 'cizme'].includes(s.kind) || t?.kind === 'balikci')) || (s.kind === 'sandalet' && (!!o && o.kind !== 'blazer' && o.kind !== 'denim' || t?.kind === 'balikci' || t?.kind === 'kapsonlu'))
    || (['kapsonlu', 'sweat'].includes(t?.kind ?? '') && ['klasik', 'topuklu'].includes(s.kind)) || (b?.kind === 'jean' && o?.kind === 'denim' && Math.abs(b.light - o.light) < 22)
    // Leggings are a base layer: something has to cover them.
    || (b?.kind === 'tayt' && (dressy || !(o && ['kaban', 'sisme', 'trenckot', 'blazer', 'deri'].includes(o.kind)) && !(t && t.volume >= 2) && s.kind !== 'sneaker'))
    || (['bomber', 'yagmurluk', 'polar', 'sisme'].includes(o?.kind ?? '') && ['klasik', 'topuklu'].includes(s.kind)) || (o?.kind === 'blazer' && b?.kind === 'sort') || (!!dress && ['polar', 'yagmurluk'].includes(o?.kind ?? ''));
}
/** Black tee, blue jeans, leather jacket, white sneakers: nothing wrong with it, but nobody needs an app for it. */
function everyday({ top, bottom, shoes, outer }: Slots): boolean {
  if (!top || !bottom) return false;
  const t = traits(top), b = traits(bottom), s = traits(shoes), o = outer && traits(outer);
  const basic = ['tisort', 'sweat'].includes(t.kind), short = !o || ['deri', 'denim', 'ceket', 'sisme', 'bomber', 'polar'].includes(o.kind), accent = [t, s, ...(o ? [o] : [])].some(piece => !NEUTRAL.has(piece.colour));
  const shaped = t.volume >= 1.5 && b.volume >= 1.5;
  return basic && short && !shaped && !accent && ['jean', 'esofman'].includes(b.kind) && s.kind !== 'cizme' || basic && !o && !shaped && !accent && ['kumas', 'jean', 'kargo'].includes(b.kind) && ['sneaker', 'bot'].includes(s.kind);
}
function colours(slots: Slots, parts: Garment[]): { score: number; say: string } {
  const all = parts.map(traits), clothes = parts.filter(item => item !== slots.shoes).map(traits), names = [...new Set(clothes.map(piece => piece.colour))];
  const accents = [...new Set(all.filter(piece => !NEUTRAL.has(piece.colour) && piece.fabric !== 'denim').map(piece => piece.colour))].sort((a, b) => a.localeCompare(b, 'tr'));
  const depths = clothes.map(piece => piece.light), range = Math.max(...depths) - Math.min(...depths), fabrics = new Set(all.map(piece => piece.fabric)).size, shoe = traits(slots.shoes);
  if (accents.length > 2 || (accents.length === 2 && !FRIENDS.includes(accents.join('|')))) return { score: -7, say: '' };
  if (clothes.length > 1 && clothes.every(piece => piece.colour === 'Siyah')) return fabrics < 3 ? { score: -4, say: '' } : shoe.colour !== 'Siyah' ? { score: 3, say: `Siyahın içinde tek kırılma ${lower(shoe.colour)} ayakkabı.` } : { score: 3, say: `Baştan aşağı siyah; farkı ${list([...new Set(all.map(piece => piece.fabric))])} dokusu yapıyor.` };
  if (accents.length === 1 && all.filter(piece => piece.colour === accents[0]).length === 1) return { score: 4, say: `Tek canlı renk ${lower(accents[0])}, gerisi sakin kalıyor.` };
  if (clothes.length > 1 && range > 18 && FAMILIES.some(family => names.every(name => family.includes(name)))) return { score: 4.5, say: names.length > 1 ? `${capital(list(names.map(lower)))} aynı aileden, açıktan koyuya kat kat.` : `Tek renk, açık ve koyu tonuyla kat kat.` };
  const middle = slots.bottom && traits(slots.bottom), above = (slots.outer ?? slots.top) && traits((slots.outer ?? slots.top)!);
  if (middle && above && above.colour === shoe.colour && middle.colour !== shoe.colour) return { score: 3, say: `Üstteki ${lower(shoe.colour)} ayakkabıda tekrar ediyor, araya ${lower(middle.colour)} giriyor.` };
  if (accents.length === 2) return { score: 1.5, say: `${accents[0]} ile ${lower(accents[1])} yan yana iyi durur, gerisi sakin.` };
  return { score: range > 25 ? 1 : -1.5, say: '' };
}
function shape(slots: Slots): { score: number; say: string } {
  if (slots.dress) return slots.outer ? { score: 1.5, say: '' } : { score: 0, say: '' };
  const top = traits(slots.top!), bottom = traits(slots.bottom!), outer = slots.outer && traits(slots.outer), above = Math.max(top.volume, outer?.volume ?? 0);
  if (top.volume < 1 && bottom.volume >= 2) return { score: 3.5, say: 'Oturan üst, bol paçayı dengeliyor.' };
  if (bottom.volume < 1) return above >= 1.5 ? { score: 3, say: 'Dar alt, üstteki hacmi taşıyor.' } : { score: -3, say: '' };
  if (top.volume >= 2 && bottom.volume >= 2) return { score: 1.5, say: 'Üst ve alt aynı bollukta, siluet bilinçli.' };
  if (top.volume >= 2) return { score: 2, say: 'Bol üst, düz altla dengeleniyor.' };
  if (bottom.volume >= 2) return { score: 2, say: 'Bol paça sade üstün yanında öne çıkıyor.' };
  return outer && outer.volume >= 1.5 ? { score: 1, say: '' } : { score: 0, say: '' };
}
/** Pieces nobody would put on in this weather, however well they match. */
function unwearable(item: Garment, { temperature, rain }: Conditions): boolean {
  const { kind, warm } = traits(item);
  return temperature >= 26 && (item.category === 'Dış giyim' || ['triko', 'balikci', 'kapsonlu', 'sweat', 'hirka', 'yelek', 'bot', 'cizme', 'postal', 'ugg', 'tayt'].includes(kind) || /\bbot\b/.test(lower(item.name)))
    || temperature >= 21 && (['kaban', 'sisme', 'polar', 'balikci', 'cizme', 'ugg'].includes(kind) || warm >= 2.2) || temperature >= 17 && kind === 'sisme'
    || temperature < 14 && (['sandalet', 'sort', 'atlet'].includes(kind)) || temperature < 9 && kind === 'babet' || temperature < 6 && ['denim', 'blazer'].includes(kind) || !!rain && ['sandalet', 'ugg'].includes(kind);
}
function comfort(slots: Slots, parts: Garment[], { temperature, rain, wind = 0 }: Conditions): number {
  const felt = temperature - (wind >= 8 ? 3 : 0), need = felt < 3 ? 6 : felt < 8 ? 5 : felt < 13 ? 4 : felt < 18 ? 2.8 : felt < 23 ? 1.6 : 1;
  const have = parts.reduce((sum, item) => sum + traits(item).warm, 0), off = have - need, kind = traits(slots.shoes).kind;
  let score = off < 0 ? off * 2.6 : -Math.max(0, off - 1) * 2.2;
  if (slots.outer && felt >= 24) score -= 8;
  if (!slots.outer && felt < 14) score -= 9;
  if (felt < 12 && ['sandalet', 'babet'].includes(kind)) score -= 9;
  if (felt >= 23 && ['bot', 'cizme', 'postal'].includes(kind)) score -= 6;
  if (felt < 7 && kind === 'sneaker') score -= slots.bottom && traits(slots.bottom).kind === 'etek' || slots.dress ? 5 : 1.5;
  if (rain) for (const item of [slots.shoes, ...(slots.outer ? [slots.outer] : [])]) score += item.rainReady === true ? 4 : item.rainReady === false || traits(item).fabric === 'süet' ? -5 : ['bot', 'cizme', 'postal', 'trenckot', 'yagmurluk'].includes(traits(item).kind) ? 1.5 : 0;
  return score;
}
function fits(formula: Formula, slots: Slots, parts: Garment[], felt: number): boolean {
  if (formula.warm && felt < 20) return false;
  if (formula.dress ? !slots.dress : !listed(formula.top, slots.top) || !listed(formula.bottom, slots.bottom)) return false;
  if (!listed(formula.shoes, slots.shoes)) return false;
  if (slots.outer ? formula.layer === 'never' || !listed(formula.outer, slots.outer) : formula.layer === 'must') return false;
  if (formula.palette && !parts.every(item => formula.palette!.includes(item.colorName) || traits(item).fabric === 'denim')) return false;
  if (formula.loose && (traits(slots.top!).volume < formula.loose[0] || traits(slots.bottom!).volume < formula.loose[1])) return false;
  return !formula.fabrics || new Set(parts.map(item => traits(item).fabric)).size >= formula.fabrics;
}

/** A typical day of the month in Türkiye, used only when there is no forecast. */
export const usual = (date: Date): Conditions => ({ temperature: [6, 7, 10, 14, 19, 24, 27, 27, 23, 17, 12, 8][date.getMonth()] });

export type StylistOptions = { pinned?: string; profile?: Profile; itemBonus?: (item: Garment) => number; weather?: Conditions; date?: Date; /** Also use pieces the person only wants to buy. */ wanted?: boolean };

function rank(items: Garment[], preferences: Preferences, occasion: Occasion, saved: Outfit[], rejected: string[], feedback: Feedback[], brands: string[], options: StylistOptions) {
  const learned = styleAffinity(feedback), hidden = new Set(rejected), weather = options.weather ?? usual(options.date ?? new Date()), chosen = new Set(preferences.directions ?? []);
  const liked = new Map<string, number>();
  saved.forEach(outfit => outfit.itemIds.forEach(id => liked.set(id, (liked.get(id) ?? 0) + 1)));
  const owned = items.filter(item => !item.laundry && item.occasions.includes(occasion) && (item.id === options.pinned || (available(item, options.profile) && (!item.wanted || options.wanted))));
  const worn = owned.filter(item => item.id === options.pinned || !unwearable(item, weather)), covers = (list: Garment[]) => list.some(item => item.category === 'Ayakkabılar') && (list.some(item => item.category === 'Elbiseler') || (list.some(item => item.category === 'Üstler') && list.some(item => item.category === 'Altlar')));
  const usable = covers(worn) ? worn : owned;
  const women = options.profile?.collections?.length ? options.profile.collections.includes('Kadın') : options.profile?.gender === 'Kadın' || (options.profile?.gender !== 'Erkek' && usable.some(item => WOMENS.has(traits(item).kind)));
  const own = new Map(usable.map(item => [item, item.styles.reduce((sum, style) => sum + (preferences.styles.includes(style) ? 1 : 0) + (learned[style] ?? 0) * .8, 0)
    + (item.category === 'Ayakkabılar' || preferences.fits.includes(item.fit) ? .7 : 0) + Math.min(liked.get(item.id) ?? 0, 3) * .4 + (item.brand && brands.includes(item.brand) ? 1.5 : 0) + (options.itemBonus?.(item) ?? 0)]));
  const pin = usable.find(item => item.id === options.pinned), of = (category: Category) => pin?.category === category ? [pin] : usable.filter(item => item.category === category);
  const extra = pin && ['Çantalar', 'Aksesuarlar'].includes(pin.category) ? pin : undefined;

  function judge(slots: Slots): Judged | undefined {
    const parts = [slots.outer, slots.top, slots.dress, slots.bottom, slots.shoes].filter((item): item is Garment => !!item);
    if (clash(slots)) return;
    const levels = parts.map(item => traits(item).formal), spread = Math.max(...levels) - Math.min(...levels), fabrics = new Set(parts.map(item => traits(item).fabric)).size;
    const colour = colours(slots, parts), cut = shape(slots);
    let direction: Direction | undefined, line = '', best = 0;
    for (const entry of DIRECTIONS) {
      if (entry.for && !women) continue;
      const formula = entry.formulas.find(option => fits(option, slots, parts, weather.temperature));
      if (!formula) continue;
      const value = 8 + (chosen.has(entry.id) ? 7 : 0) + entry.styles.filter(style => preferences.styles.includes(style)).length * 1.5 + (formula.palette ? .6 : 0) + (formula.loose ? 1 : 0) + (formula.fabrics ? .8 : 0) + (formula.layer === 'must' ? .5 : 0);
      if (value > best) { best = value; direction = entry; line = formula.line; }
    }
    const plain = everyday(slots) || !direction;
    const score = best + colour.score + cut.score + (fabrics - 2) * 1.2 - (spread > 2.4 ? (spread - 2.4) * 4 : 0) - Math.abs(levels.reduce((sum, level) => sum + level, 0) / levels.length - TARGET[occasion]) * 2.2
      + comfort(slots, parts, weather) - (slots.top && traits(slots.top).kind === 'tisort' && weather.temperature < 20 ? 2.5 : 0) + (slots.outer && traits(slots.outer).kind === 'kaban' ? 1.2 : 0) - (everyday(slots) ? 16 : 0) + parts.reduce((sum, item) => sum + (own.get(item) ?? 0), 0) / parts.length * 2;
    return { slots, parts, score, direction: plain ? undefined : direction, plain, line: line || colour.say || cut.say, other: colour.say || cut.say || line };
  }

  // The pairs that can still become a look go first; only they are tried with every pair of shoes and every coat.
  const rough = (top: Garment, bottom: Garment) => { const t = traits(top).kind, b = traits(bottom).kind; return DIRECTIONS.reduce((sum, entry) => sum + (entry.formulas.some(formula => formula.top?.includes(t) && formula.bottom?.includes(b)) ? 1 + (chosen.has(entry.id) ? 4 : 0) : 0), 0) + (own.get(top) ?? 0) + (own.get(bottom) ?? 0) + (t === 'tisort' && b === 'jean' ? -3 : 0); };
  const pairs = of('Üstler').flatMap(top => of('Altlar').map(bottom => ({ top, bottom, value: rough(top, bottom) }))).sort((a, b) => b.value - a.value);
  const perTop = new Map<string, number>(), kept = pairs.filter(({ top }) => { const count = (perTop.get(top.id) ?? 0) + 1; perTop.set(top.id, count); return count <= 6; }).slice(0, 70);
  const bases: Pick<Slots, 'top' | 'bottom' | 'dress'>[] = pin?.category === 'Elbiseler' ? [] : kept.map(({ top, bottom }) => ({ top, bottom }));
  if (!pin || !['Üstler', 'Altlar'].includes(pin.category)) bases.push(...of('Elbiseler').slice(0, 30).map(dress => ({ dress })));
  // In a large wardrobe the choice is made among pieces that look different, not among six white sneakers.
  const varied = (list: Garment[], count: number) => { const turns = new Map<string, number>(); return list.map(item => { const turn = turns.get(alike(item)) ?? 0; turns.set(alike(item), turn + 1); return { item, value: (own.get(item) ?? 0) - turn * 3 }; }).sort((a, b) => b.value - a.value).slice(0, count).map(entry => entry.item); };
  const shoes = varied(of('Ayakkabılar'), 12), coats = varied(of('Dış giyim'), 9);
  // On a cold day going out without a coat is not an option, unless there is none.
  const outers = [...(coats.length && (pin?.category === 'Dış giyim' || weather.temperature < 12) ? [] : [undefined]), ...coats];
  const found = bases.flatMap(base => shoes.flatMap(shoe => {
    const looks = outers.flatMap(outer => judge({ ...base, shoes: shoe, outer }) ?? []).sort((a, b) => b.score - a.score);
    return looks.slice(0, 3);
  })).filter(look => look.score > NEVER);
  const ranked = found.map(look => ({ look, id: outfitId([...look.parts, ...(extra ? [extra] : [])].map(item => item.id), occasion) })).filter(entry => !hidden.has(entry.id)).sort((a, b) => b.look.score - a.look.score || a.id.localeCompare(b.id));
  return { ranked, extra, weather };
}
export function recommend(items: Garment[], preferences: Preferences, occasion: Occasion, saved: Outfit[], rejected: string[], feedback: Feedback[] = [], brands: string[] = [], options: StylistOptions = {}): Outfit[] {
  const { ranked, extra, weather } = rank(items, preferences, occasion, saved, rejected, feedback, brands, options);
  const make = (look: Judged, again = false): Outfit => {
    const parts = extra ? [...look.parts, extra] : look.parts, itemIds = parts.map(item => item.id), wants = parts.filter(item => item.wanted);
    const tones = [...new Set(look.parts.filter(item => item !== look.slots.shoes).map(item => lower(item.colorName)))].slice(0, 2);
    const reason = look.plain ? plainAdvice(look.slots) : `${again ? look.other : look.line} ${howToWear(look.slots, weather)}`.trim();
    return { id: outfitId(itemIds, occasion), itemIds, occasion, title: look.direction ? `${look.direction.name}: ${list(tones)}` : 'Güvenli seçim', ...(look.direction ? { direction: look.direction.id } : {}), reason: wants.length ? `${reason} Almak istediğin ${list(wants.map(item => lower(item.name)))} ile.` : reason };
  };
  // Plain combinations fill the list only when the wardrobe has little else to offer.
  const styled = ranked.filter(entry => !entry.look.plain), pool = (styled.length >= 3 ? styled : [...styled, ...ranked.filter(entry => entry.look.plain).slice(0, 12)]).slice(0, 400);
  const selected: Outfit[] = [], reused = new Map<string, number>(), told = new Map<string, number>();
  while (pool.length && selected.length < 12) {
    let bestIndex = 0, bestAdjusted = -Infinity;
    pool.forEach(({ look }, index) => {
      const repeats = look.parts.reduce((sum, item) => sum + ((reused.get(item.id) ?? 0) + (reused.get(alike(item)) ?? 0) * .6) * (item.category === 'Üstler' || item.category === 'Elbiseler' ? 3.2 : item.category === 'Ayakkabılar' ? 1 : 1.8), 0);
      const adjusted = look.score - (look.plain ? 20 : 0) - repeats - (told.get(look.direction?.id ?? '') ?? 0) * 2.5;
      if (adjusted > bestAdjusted) { bestAdjusted = adjusted; bestIndex = index; }
    });
    const { look } = pool.splice(bestIndex, 1)[0], again = (told.get(look.direction?.id ?? '') ?? 0) > 0;
    look.parts.forEach(item => [item.id, alike(item)].forEach(key => reused.set(key, (reused.get(key) ?? 0) + 1)));
    told.set(look.direction?.id ?? '', (told.get(look.direction?.id ?? '') ?? 0) + 1);
    selected.push(make(look, again));
  }
  return selected;
}
/** The small thing a stylist would fix in front of the mirror. */
function howToWear({ top, bottom, shoes, outer }: Slots, { temperature }: Conditions): string {
  const t = top && traits(top), b = bottom && traits(bottom), s = traits(shoes).kind, o = outer && traits(outer).kind;
  if (t?.kind === 'kapsonlu' && o && ['kaban', 'deri', 'trenckot', 'blazer'].includes(o)) return 'Kapüşonu yakanın dışına çıkar.';
  if (b?.kind === 'tayt' && ['cizme', 'bot', 'ugg'].includes(s)) return o === 'kaban' ? 'Kabanın önünü açık bırak, boy çizgisi uzasın.' : 'Taytı ayakkabının içinde bırak, çizgi bölünmesin.';
  if (b?.kind === 'jean' && ['loafer', 'babet'].includes(s)) return 'Paçayı bir kat kıvır, ayakkabı görünsün.';
  if (b && b.volume >= 2 && t && t.volume < 1) return t.kind === 'body' ? 'İnce bir kemer beli belirginleştirir.' : 'Üstü içeri sok, bel yerini bulsun.';
  if (t?.kind === 'gomlek') return temperature >= 18 ? 'Kolları iki kat kıvır, üst iki düğme açık kalsın.' : o ? 'Gömleği içeri sok, üst düğme açık kalsın.' : 'Kolları bir kat kıvır.';
  if (t?.kind === 'triko' && t.colour !== 'Beyaz' && ['deri', 'denim', 'ceket', 'kaban', 'sisme'].includes(o ?? '') && b?.kind === 'jean' && b.colour !== 'Siyah') return 'Altından beyaz bir tişörtün ucu görünsün, katman tamamlanır.';
  if (t && ['triko', 'sweat'].includes(t.kind) && b && ['kumas', 'jean', 'etek'].includes(b.kind)) return b.kind === 'etek' ? 'Üstün ucunu bele kat, etek akışını göstersin.' : t.kind === 'triko' ? 'Trikonun yalnız ön ucunu içeri sok.' : 'Kolları hafifçe yukarı çek.';
  if (t?.kind === 'tisort' && o) return 'Tişörtü içeri sok, kemer görünsün.';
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
    const looks = rank([...items, item], preferences, 'Günlük', [], [], [], [], { pinned: item.id, profile, date }).ranked.filter(entry => !entry.look.plain);
    return { name, item, looks: looks.length };
  }).filter(entry => entry.looks > 0).sort((a, b) => b.looks - a.looks || a.item.id.localeCompare(b.item.id)).filter(({ item }) => {
    const count = (taken.get(item.category) ?? 0) + 1; taken.set(item.category, count);
    return count <= 2;
  }).slice(0, 4);
}
