import { COLORS, Garment, Occasion } from './domain';
import { kindOf } from './kinds';

// A short recipe for the day: tones for the top and bottom, styles for the shoes and coat.
export type LookRow = { slot: 'Üst' | 'Alt' | 'Elbise' | 'Ayakkabı' | 'Mont'; text: string; color?: string };
export type Look = LookRow[];
type Conditions = { low: number; rain: boolean; wind: number };

const lightness = (hex: string) => [1, 3, 5].reduce((sum, at, i) => sum + parseInt(hex.slice(at, at + 2), 16) * [.299, .587, .114][i], 0);
// These names already say how light they are.
const FIXED = ['Siyah', 'Beyaz', 'Ekru', 'Lacivert'];
export function tone(item: Pick<Garment, 'color' | 'colorName'>): string {
  const base = COLORS.find(entry => entry.name === item.colorName);
  if (!base || FIXED.includes(base.name) || !/^#[0-9a-f]{6}$/i.test(item.color)) return item.colorName;
  const difference = lightness(item.color) - lightness(base.hex);
  return Math.abs(difference) < 25 ? base.name : `${difference > 0 ? 'Açık' : 'Koyu'} ${base.name.toLocaleLowerCase('tr')}`;
}

export function shoesFor({ low, rain }: Conditions, occasion: Occasion): string {
  const smart = occasion === 'İş' || occasion === 'Davet';
  if (rain) return low < 12 ? 'Su geçirmez bot' : smart ? 'Su geçirmez deri ayakkabı' : 'Su geçirmez sneaker';
  if (low < 5) return 'Kışlık bot';
  if (smart) return low < 12 ? 'Deri bot' : 'Loafer';
  return low < 12 ? 'Kalın tabanlı sneaker' : low < 24 ? 'Sneaker' : 'Nefes alan sneaker';
}
export function coatFor({ low, rain, wind }: Conditions): string {
  if (rain) return low < 5 ? 'Su geçirmez kalın mont' : low < 13 ? 'Su geçirmez mont' : low < 18 ? 'Yağmurluk' : 'İnce yağmurluk';
  if (low < 5) return 'Kalın mont';
  if (low < 13) return wind >= 8 ? 'Rüzgâr geçirmez mont' : 'Mont';
  if (low < 18) return wind >= 8 ? 'Rüzgârlık' : 'Hafif ceket';
  return low < 22 ? 'İnce hırka' : 'Mont gerekmez';
}

const THIN = ['Blazer', 'Denim ceket', 'Deri ceket', 'Hırka', 'Yağmurluk'], lower = (text: string) => text.toLocaleLowerCase('tr');
/** What the weather still asks for on top of the outfit that is shown. It never names other clothes than those in it as if they were there. */
export function advice(items: Garment[], weather?: Conditions & { temperature: string }, /** The weather it was chosen for, when that is an earlier forecast. */ chosenFor?: { low: number }): string {
  if (!items.length || !weather) return '';
  const { low, rain, temperature } = weather, coat = items.find(item => item.category === 'Dış giyim'), shoes = items.find(item => item.category === 'Ayakkabılar'), asks = coatFor(weather);
  if (rain) return `Yağış bekleniyor, şemsiyeni al.${shoes?.rainReady === false ? ' Bu ayakkabı ıslanmaya uygun değil.' : ''}`;
  if (!coat && asks !== 'Mont gerekmez') return `Hava ${temperature}. Yanına ${lower(asks)} al.`;
  if (coat && low < 10 && (THIN.includes(kindOf(coat)) || coat.warmth === 'Hafif')) return `Hava ${temperature}. Dışarıda uzun kalacaksan üstüne ${low < 5 ? 'kalın bir mont' : 'bir mont'} al.`;
  if (chosenFor && Math.abs(chosenFor.low - low) > 5) return `Hava ${temperature}. Kombin önceki tahmine göreydi, istersen değiştir.`;
  return `Hava ${temperature}, bu kombin ona göre seçildi.`;
}
// Easy pairs for a wardrobe that has no complete outfit yet.
const PAIRS = [['Ekru', 'Lacivert'], ['Beyaz', 'Mavi'], ['Gri', 'Siyah'], ['Mavi', 'Ekru'], ['Yeşil', 'Kahve'], ['Siyah', 'Gri'], ['Bordo', 'Lacivert']]
  .map(pair => pair.map(name => COLORS.find(color => color.name === name)!));

// Returns nothing when there is neither an outfit nor a forecast to go by.
export function lookFor(items: Garment[], occasion: Occasion, turn: number, weather?: Conditions): Look {
  if (!items.length && !weather) return [];
  const [top, bottom] = PAIRS[turn % PAIRS.length].map(({ name, hex }) => ({ colorName: name, color: hex }));
  const find = (category: Garment['category']) => items.find(item => item.category === category);
  const thickness = !weather ? '' : weather.low < 10 ? 'kalın ' : weather.low >= 18 ? 'ince ' : '';
  const dress = find('Elbiseler'), shoes = find('Ayakkabılar');
  const row = (slot: LookRow['slot'], item: Pick<Garment, 'color' | 'colorName'>, noun: string): LookRow => ({ slot, text: `${tone(item)} ${noun}`, color: item.color });
  return [
    ...(dress ? [row('Elbise', dress, `${thickness}elbise`)] : [row('Üst', find('Üstler') ?? top, `${thickness}üst`), row('Alt', find('Altlar') ?? bottom, 'alt')]),
    ...(weather ? [{ slot: 'Ayakkabı' as const, text: shoesFor(weather, occasion) }, { slot: 'Mont' as const, text: coatFor(weather) }]
      : shoes ? [row('Ayakkabı', shoes, 'ayakkabı')] : []),
  ];
}
