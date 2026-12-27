// How a garment is called: its real shade, its pattern or cut, and what it is. "Hardal triko", "Mavi straight jean".

/** What the garment network sees besides the kind, from 0 to 1. Names as in GarmentModels.swift. */
export type Traits = Partial<Record<'knit' | 'hood' | 'long' | 'short' | 'none' | 'turtle' | 'stripe' | 'check' | 'floral' | 'graphic' | 'plain' | 'leather' | 'quilt' | 'fur' | 'maxi' | 'mini' | 'denim' | 'loose', number>>;

// Shades people use in a shop, under the colour that outfits and filters count with. The colour itself is one of its shades.
const SHADES: Record<string, [string, [number, number, number]][]> = {
  Siyah: [['Siyah', [30, 30, 32]]],
  Beyaz: [['Beyaz', [245, 245, 244]]],
  Gri: [['Antrasit', [70, 73, 78]], ['Koyu gri', [100, 101, 104]], ['Gri', [138, 139, 141]], ['Açık gri', [190, 191, 193]]],
  Ekru: [['Ekru', [233, 226, 211]], ['Krem', [240, 228, 200]], ['Bej', [208, 187, 156]], ['Taş', [193, 183, 166]]],
  Kahve: [['Kahve', [104, 72, 50]], ['Koyu kahve', [62, 44, 34]], ['Camel', [184, 138, 90]], ['Taba', [156, 92, 46]], ['Bej', [200, 178, 146]], ['Vizon', [150, 131, 118]], ['Vizon', [112, 98, 91]]],
  Lacivert: [['Lacivert', [28, 38, 66]]],
  Mavi: [['Mavi', [74, 118, 172]], ['Açık mavi', [150, 182, 212]], ['Bebek mavisi', [190, 214, 232]], ['Koyu mavi', [52, 72, 104]], ['Saks mavisi', [38, 76, 156]], ['Petrol mavisi', [28, 86, 104]], ['Turkuaz', [52, 164, 180]], ['Gri mavi', [120, 140, 158]]],
  Yeşil: [['Yeşil', [58, 132, 76]], ['Haki', [112, 106, 72]], ['Zeytin yeşili', [88, 92, 48]], ['Adaçayı yeşili', [160, 172, 146]], ['Mint yeşili', [178, 218, 198]], ['Zümrüt yeşili', [12, 120, 88]], ['Koyu yeşil', [32, 62, 46]], ['Fıstık yeşili', [168, 194, 104]]],
  Pembe: [['Pembe', [228, 140, 168]], ['Pudra pembesi', [226, 194, 188]], ['Gül kurusu', [184, 124, 126]], ['Bebek pembesi', [244, 204, 214]], ['Fuşya', [200, 44, 122]], ['Somon', [238, 158, 138]]],
  Bordo: [['Bordo', [96, 26, 40]], ['Vişne', [130, 24, 46]], ['Mürdüm', [80, 34, 58]], ['Gül kurusu', [138, 80, 86]]],
  Kırmızı: [['Kırmızı', [192, 38, 44]], ['Kiremit', [172, 74, 48]], ['Vişne', [148, 26, 46]]],
  Turuncu: [['Turuncu', [226, 118, 42]], ['Kiremit', [178, 88, 52]], ['Taba', [170, 100, 46]]],
  Sarı: [['Sarı', [236, 204, 60]], ['Hardal', [200, 152, 44]], ['Açık sarı', [244, 228, 150]]],
  Mor: [['Mor', [108, 72, 148]], ['Lila', [196, 176, 218]], ['Mürdüm', [92, 44, 78]]],
};
function lab([r, g, b]: number[]): number[] {
  const [x, y, z] = [r, g, b].map(value => { const share = value / 255; return share > .04045 ? ((share + .055) / 1.055) ** 2.4 : share / 12.92; });
  const f = (value: number) => value > .008856 ? Math.cbrt(value) : 7.787 * value + 16 / 116;
  const a = f((x * .4124 + y * .3576 + z * .1805) / .95047), c = f(x * .2126 + y * .7152 + z * .0722), e = f((x * .0193 + y * .1192 + z * .9505) / 1.08883);
  return [116 * c - 16, 500 * (a - c), 200 * (c - e)];
}
/** The closest shade of a colour. Light and shadow in a photo move the lightness more than the hue, so it counts less. */
export function shadeOf(colorName: string, rgb: number[]): string {
  const seen = lab(rgb), far = (shade: number[]) => { const other = lab(shade); return Math.hypot((seen[0] - other[0]) * .7, seen[1] - other[1], seen[2] - other[2]); };
  return (SHADES[colorName] ?? []).map(([name, shade]) => ({ name, away: far(shade) })).sort((a, b) => a.away - b.away)[0]?.name ?? colorName;
}

export type Kind = { noun: string; subtype?: string };
const JEANS = ['Jean', 'Pantolon'];
/**
 * How trousers are cut, from their width at the knee and the hem as shares of the hips. Only for trousers seen alone and
 * whole; between two cuts nothing is said.
 */
function cutOf(subtype: string, legs: number[] = []): { word?: string; fit?: 'Dar' | 'Bol' } {
  const [knee, hem] = legs, jean = subtype === 'Jean';
  if (!JEANS.includes(subtype) || !(knee > .2) || !(hem > .15) || knee > 1.8 || hem > 2.2) return {};
  if (hem > knee + .14) return { word: jean ? 'flare' : 'İspanyol paça' };
  if (knee >= .97 && hem >= .92) return { word: jean ? 'baggy' : 'bol paça', fit: 'Bol' };
  if (knee < .66 && hem < .52) return { word: jean ? 'skinny' : 'dar paça', fit: 'Dar' };
  return jean && knee >= .74 && hem >= .7 ? { word: 'straight' } : {};
}
/** Goes from the bare kind to what it is exactly. A trait counts only where the network is reliable; otherwise it stays unsaid. */
export function describe(kind: Kind, traits: Traits = {}, legs?: number[], lettering = false): Kind & { fabric?: string; fit?: 'Dar' | 'Bol'; /** Two colours take turns, so the shade between them is none of its own. */ mixed: boolean } {
  const is = (name: keyof Traits, least = .75) => (traits[name] ?? 0) >= least;
  let { noun, subtype } = kind, fabric: string | undefined;
  const before: string[] = [], { word, fit } = cutOf(subtype ?? '', legs);
  // Knitted and long, but the network wavers between a jumper and what is close to it.
  if (noun === 'üst' && !subtype && is('knit', .65) && is('long', .8)) { noun = 'triko'; subtype = 'Triko'; }
  // A plain tee has short sleeves. With long ones a knitted top is a jumper, whatever is printed on it.
  if (subtype === 'Tişört' && is('long', .8) && !is('short', .5)) { if (is('knit', .55)) { noun = 'triko'; subtype = 'Triko'; } else before.push('uzun kollu'); }
  else if (subtype === 'Tişört' && is('knit', .7)) { noun = 'triko tişört'; subtype = 'Triko'; }
  else if (subtype === 'Triko' && is('short', .8) && !is('long', .5)) noun = 'triko tişört';
  if (subtype === 'Triko' && noun === 'triko' && is('turtle')) { noun = 'balıkçı yaka triko'; subtype = 'Balıkçı yaka'; }
  if (subtype === 'Sweatshirt' && is('hood')) { noun = 'kapüşonlu sweatshirt'; subtype = 'Kapüşonlu'; }
  if (subtype === 'Gömlek' && is('short', .8) && !is('long', .5)) before.push('kısa kollu');
  if (subtype === 'Pantolon' && is('denim', .85)) { noun = 'jean'; subtype = 'Jean'; }
  if (subtype === 'Ceket' || subtype === 'Mont' || (subtype === 'Palto' && is('leather', .8))) {
    if (is('leather', .8)) { noun = 'deri ceket'; subtype = 'Deri ceket'; } else if (is('denim', .8)) { noun = 'denim ceket'; subtype = 'Denim ceket'; } else if (subtype === 'Mont' && is('quilt', .8)) { noun = 'şişme mont'; subtype = 'Şişme mont'; }
  } else if ((subtype === 'Gömlek' && is('denim', .85)) || (subtype === 'Etek' && is('denim', .85))) { before.push('denim'); fabric = 'Denim'; }
  else if (['Pantolon', 'Etek'].includes(subtype ?? '') && is('leather', .85)) { before.push('deri'); fabric = 'Deri'; }
  if (word) before.push(word);
  if (subtype === 'Elbise' || subtype === 'Etek') { if (is('maxi', .8)) before.push('maxi'); else if (is('mini', .8)) before.push('mini'); }
  const pattern = !subtype || is('plain') ? '' : is('stripe') ? 'çizgili' : is('check') ? 'ekoseli' : is('floral') ? 'çiçekli' : is('graphic', .55) ? lettering ? 'yazılı' : 'baskılı' : '';
  return { noun: [pattern, ...before, noun].filter(Boolean).join(' '), subtype, fabric, fit, mixed: pattern === 'çizgili' || pattern === 'ekoseli' };
}
