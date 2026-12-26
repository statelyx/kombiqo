import type { Garment } from './domain';

export const FABRICS = ['Pamuk', 'Yün', 'Kaşmir', 'Keten', 'Denim', 'Deri', 'Suni deri', 'Süet', 'Triko örgü', 'İpek', 'Saten', 'Viskon', 'Polyester', 'Naylon', 'Kadife', 'Fitilli kadife', 'Polar', 'Kaşe', 'Kanvas'] as const;
// The special names come first: suede is also leather, and corduroy also velvet.
const WORDS: [RegExp, typeof FABRICS[number]][] = [
  [/ (suni deri|yapay deri|vegan deri|suni süet|faux leather|poliüretan) /, 'Suni deri'], [/ (süet|nubuk|suede) /, 'Süet'], [/ (deri|leather) /, 'Deri'], [/ (denim|kot|jean) /, 'Denim'],
  [/ (fitilli kadife|corduroy) /, 'Fitilli kadife'], [/ (kadife|velvet) /, 'Kadife'], [/ (kaşmir|cashmere) /, 'Kaşmir'], [/ (kaşe) /, 'Kaşe'], [/ (yün|yünlü|merinos|wool) /, 'Yün'], [/ (keten|linen) /, 'Keten'],
  [/ (ipek|silk) /, 'İpek'], [/ (saten|satin) /, 'Saten'], [/ (viskon|modal|lyocell|tencel|viscose) /, 'Viskon'], [/ (polar|fleece) /, 'Polar'], [/ (kanvas|gabardin|canvas) /, 'Kanvas'],
  [/ (pamuk|pamuklu|cotton) /, 'Pamuk'], [/ (triko|örgü|örme kazak|knit) /, 'Triko örgü'], [/ (naylon|poliamid|nylon|polyamide) /, 'Naylon'], [/ (polyester) /, 'Polyester'],
];
const low = (value: string) => ` ${value.toLocaleLowerCase('tr').replace(/[^\p{L}\p{N}%]+/gu, ' ').trim()} `;
const named = (value: string) => WORDS.find(([pattern]) => pattern.test(low(value)))?.[1];
/** The fabric a shop names. The composition counts more than the product's name: its largest share decides. */
export function fabricIn(name: string, about = '', described = ''): string | undefined {
  const shares = [...`${described}\n${about}`.matchAll(/%\s*(\d{1,3})\s*([\p{L} ]{3,24})|(\d{1,3})\s*%\s*([\p{L} ]{3,24})/gu)]
    .map(match => ({ share: Number(match[1] ?? match[3]), fabric: named((match[2] ?? match[4]).trim().split(/\s+/).slice(0, 2).join(' ')) }))
    .filter((entry): entry is { share: number; fabric: typeof FABRICS[number] } => !!entry.fabric && entry.share <= 100);
  const said = named(name);
  // "Deri ceket" with a polyester lining is still leather, and jeans are denim although the label says cotton.
  if (said && ['Deri', 'Suni deri', 'Süet', 'Denim', 'Kadife', 'Fitilli kadife', 'Kaşe', 'Saten', 'Triko örgü'].includes(said) && !(said === 'Triko örgü' && shares.length)) return said === 'Deri' && shares.some(entry => entry.fabric === 'Suni deri' && entry.share >= 50) ? 'Suni deri' : said;
  return shares.sort((a, b) => b.share - a.share)[0]?.fabric ?? said ?? named(described);
}
// Only where the kind itself says it. Nobody can tell cotton from viscose in a photo, so the rest stays open.
const SURE: Record<string, typeof FABRICS[number]> = { Jean: 'Denim', 'Denim ceket': 'Denim', 'Deri ceket': 'Deri', 'Süet ceket': 'Süet', Triko: 'Triko örgü', Hırka: 'Triko örgü', 'Balıkçı yaka': 'Triko örgü', Polar: 'Polar' };
export const usualFabric = (subtype?: string): string | undefined => SURE[subtype ?? ''];

type Weather = Pick<Garment, 'warmth' | 'seasons'>;
const COLD: Weather = { warmth: 'Sıcak', seasons: ['Sonbahar', 'Kış'] }, HOT: Weather = { warmth: 'Hafif', seasons: ['İlkbahar', 'Yaz'] };
// Only kinds nobody wears all year. A tee also goes under a coat in winter, so naming a season would keep it out of outfits.
const WHEN: Record<string, Weather> = { Palto: COLD, Kaban: COLD, Mont: COLD, 'Şişme mont': COLD, Parka: COLD, Polar: COLD, Trençkot: { warmth: 'Orta', seasons: ['İlkbahar', 'Sonbahar'] }, Şort: HOT, Sandalet: HOT };
/** When a kind of garment is usually worn: a starting point the person can change. */
export const usualWeather = (subtype?: string): Weather => { const found = WHEN[subtype ?? '']; return found ? { warmth: found.warmth, seasons: [...found.seasons!] } : {}; };
