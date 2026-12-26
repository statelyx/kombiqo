import type { Garment, Profile } from './domain';

// Which colours are likely to sit well near the person's face. A suggestion, never a verdict: what the person sees in the
// comparison weighs most, then the eyes, and how far hair and skin are apart. Sources and limits: docs/colouring.md.

export type Coloring = { skin: string; hair: string; eyes: string; /** Per comparison: 1 the warm cloth, -1 the cool one, 0 no difference. */ picks: number[]; /** Outfits do not listen to it. */ off?: boolean };
type Tone = { name: string; hex: string };

export const SKINS: (Tone & { light: number })[] = [{ name: 'Çok açık', hex: '#F6DFCF', light: 90 }, { name: 'Açık', hex: '#EDC9AE', light: 83 }, { name: 'Buğday', hex: '#D9A77F', light: 71 }, { name: 'Esmer', hex: '#B47C52', light: 56 }, { name: 'Koyu', hex: '#80502F', light: 39 }, { name: 'Çok koyu', hex: '#4E2F1F', light: 24 }];
/** Covered and shaved heads have no hair to compare with, so nothing is concluded from it. */
export const HAIRS: (Tone & { light?: number; warm?: number })[] = [{ name: 'Siyah', hex: '#1F1B1A', light: 12 }, { name: 'Koyu kahve', hex: '#3A281F', light: 20 }, { name: 'Kahve', hex: '#644430', light: 32 }, { name: 'Kumral', hex: '#96724E', light: 50 }, { name: 'Sarı', hex: '#D3AF76', light: 73 }, { name: 'Kızıl', hex: '#9A4A28', light: 40, warm: .25 }, { name: 'Kır', hex: '#B9B7B3', light: 74 }, { name: 'Örtülü', hex: '' }, { name: 'Saçsız', hex: '' }];
export const EYES: (Tone & { warm: number })[] = [{ name: 'Siyah', hex: '#271B17', warm: .5 }, { name: 'Kahve', hex: '#5F3B22', warm: .5 }, { name: 'Ela', hex: '#8A6B35', warm: .2 }, { name: 'Yeşil', hex: '#6D8257', warm: -.1 }, { name: 'Mavi', hex: '#6E9DBF', warm: -.6 }, { name: 'Gri', hex: '#8C99A1', warm: -.6 }];

/** Two cloths of about the same depth, one warm and one cool. */
export const PAIRS: { warm: Tone; cool: Tone }[] = [{ warm: { name: 'Kiremit', hex: '#B5532F' }, cool: { name: 'Kobalt mavi', hex: '#2F5FA6' } }, { warm: { name: 'Krem', hex: '#EFDDB8' }, cool: { name: 'Buz mavisi', hex: '#D3E2EE' } }, { warm: { name: 'Zeytin', hex: '#6C6832' }, cool: { name: 'Mürdüm', hex: '#6A3458' } }];

/** `family` is the colour name garments carry; `warm` runs from cool (-1) to warm (1), `clear` from soft (-1) to strong (1). */
export type Shade = Tone & { family: string; warm: number; clear: number };
export const SHADES: Shade[] = [
  { name: 'Kiremit', hex: '#B5532F', family: 'Turuncu', warm: 1, clear: .3 }, { name: 'Taba', hex: '#C9763F', family: 'Turuncu', warm: .9, clear: 0 }, { name: 'Hardal', hex: '#C89B32', family: 'Sarı', warm: .85, clear: .3 }, { name: 'Tereyağı sarısı', hex: '#EBD88F', family: 'Sarı', warm: .5, clear: -.4 },
  { name: 'Krem', hex: '#EFE0C2', family: 'Ekru', warm: .6, clear: -.2 }, { name: 'Bej', hex: '#CDB48E', family: 'Ekru', warm: .6, clear: -.7 }, { name: 'Camel', hex: '#A97F55', family: 'Kahve', warm: .8, clear: -.2 }, { name: 'Çikolata', hex: '#543A2B', family: 'Kahve', warm: .7, clear: .2 },
  { name: 'Zeytin', hex: '#6C6B3F', family: 'Yeşil', warm: .7, clear: -.2 }, { name: 'Adaçayı', hex: '#9AA88A', family: 'Yeşil', warm: .1, clear: -.8 }, { name: 'Zümrüt', hex: '#1F6B52', family: 'Yeşil', warm: -.4, clear: .8 },
  { name: 'Domates kırmızısı', hex: '#C4392B', family: 'Kırmızı', warm: .7, clear: .8 }, { name: 'Vişne', hex: '#8C1F2B', family: 'Kırmızı', warm: 0, clear: .6 }, { name: 'Bordo', hex: '#6B2737', family: 'Bordo', warm: -.1, clear: .3 }, { name: 'Gül kurusu', hex: '#C08C89', family: 'Pembe', warm: .1, clear: -.7 }, { name: 'Soğuk pembe', hex: '#E3A9BF', family: 'Pembe', warm: -.6, clear: -.2 },
  { name: 'Lavanta', hex: '#A99BC8', family: 'Mor', warm: -.6, clear: -.5 }, { name: 'Mürdüm', hex: '#6A3458', family: 'Mor', warm: -.6, clear: .5 }, { name: 'Kobalt mavi', hex: '#2F5FA6', family: 'Mavi', warm: -.9, clear: .8 }, { name: 'Petrol', hex: '#28606B', family: 'Mavi', warm: -.4, clear: .4 }, { name: 'Buz mavisi', hex: '#C6D8E6', family: 'Mavi', warm: -.8, clear: -.2 }, { name: 'Puslu mavi', hex: '#819BAD', family: 'Mavi', warm: -.7, clear: -.7 },
  { name: 'Lacivert', hex: '#19243B', family: 'Lacivert', warm: -.5, clear: .4 }, { name: 'Açık gri', hex: '#BEC1C4', family: 'Gri', warm: -.5, clear: -.7 }, { name: 'Antrasit', hex: '#4B4D52', family: 'Gri', warm: -.4, clear: .1 }, { name: 'Siyah', hex: '#343432', family: 'Siyah', warm: -.3, clear: 1 }, { name: 'Beyaz', hex: '#F8F7F4', family: 'Beyaz', warm: -.3, clear: .9 },
];

export type Reading = { /** -1 cool to 1 warm. */ warm: number; /** 1 hair and skin far apart, -1 close, 0 between or not known. */ contrast: number };
const clamp = (value: number) => Math.max(-1, Math.min(1, value));
/** Undefined when nothing usable was told, also for a record this version does not understand. */
export function readingOf(value?: Partial<Coloring>): Reading | undefined {
  const skin = SKINS.find(entry => entry.name === value?.skin), hair = HAIRS.find(entry => entry.name === value?.hair), eyes = EYES.find(entry => entry.name === value?.eyes);
  if (!skin || !hair || !eyes) return;
  const picks = Array.isArray(value?.picks) ? value.picks.filter(pick => pick === 1 || pick === -1) : [], told = eyes.warm + (hair.warm ?? 0);
  // One clear answer among three says less than three.
  const seen = picks.reduce((sum, pick) => sum + pick, 0) / PAIRS.length;
  const apart = hair.light === undefined ? undefined : Math.abs(skin.light - hair.light);
  // Style guides contradict each other on dark skin with dark hair, so nothing is concluded there.
  const contrast = apart === undefined || skin.light < 45 && apart < 40 ? 0 : apart >= 50 ? 1 : apart <= 24 ? -1 : 0;
  return { warm: clamp(picks.length ? told * .4 + seen * .7 : told), contrast };
}
/** What outfits listen to: nothing when the person switched it off. */
export const heard = (profile?: Profile) => profile?.coloring?.off ? undefined : readingOf(profile?.coloring);

/** From -1 to 1. Someone without a clear side gets the shades that lie between warm and cool. */
export const suits = (shade: Shade, { warm, contrast }: Reading) => clamp(warm * shade.warm * 1.1 + contrast * shade.clear * .3 + (1 - Math.abs(warm)) * (.46 - .6 * Math.abs(shade.warm)));
const rgb = (hex: string) => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16));
/** The closest shade that has the same colour name as the garment. */
export function shadeOf(item: Pick<Garment, 'color' | 'colorName'>): Shade | undefined {
  const family = SHADES.filter(shade => shade.family === item.colorName);
  if (family.length < 2 || !/^#[0-9a-f]{6}$/i.test(item.color)) return family[0];
  const own = rgb(item.color), away = (shade: Shade) => rgb(shade.hex).reduce((sum, value, at) => sum + (value - own[at]) ** 2, 0);
  return family.reduce((best, shade) => away(shade) < away(best) ? shade : best);
}
export const GOOD = .2;
/** Only what is worn near the face counts; trousers and shoes can be any colour. */
export const nearFace = (item: Pick<Garment, 'category'>) => ['Üstler', 'Elbiseler', 'Dış giyim'].includes(item.category);
export function suitOf(item: Garment, reading?: Reading): number {
  const shade = reading && nearFace(item) ? shadeOf(item) : undefined;
  return shade ? suits(shade, reading!) : 0;
}

/** The cloths the person chose in the comparison. */
export const chosenCloths = ({ picks }: Coloring) => PAIRS.flatMap((pair, at) => picks[at] === 1 ? [pair.warm.name] : picks[at] === -1 ? [pair.cool.name] : []);
/** The shades to show, at most two of one colour and the chosen cloths before others, and the few that are easier to wear away from the face. */
export function paletteFor(reading: Reading, chosen: string[] = []): { best: Shade[]; away: Shade[] } {
  const ranked = SHADES.map(shade => ({ shade, value: suits(shade, reading) })).sort((a, b) => b.value - a.value), own = (entry: typeof ranked[number]) => chosen.includes(entry.shade.name) ? 1 : 0, taken = new Map<string, number>();
  const best = [...ranked].sort((a, b) => own(b) - own(a) || b.value - a.value).filter(({ shade, value }) => { const count = (taken.get(shade.family) ?? 0) + 1; taken.set(shade.family, count); return value >= GOOD && count <= 2; }).slice(0, 8).map(entry => entry.shade);
  return { best, away: ranked.filter(entry => entry.value <= -.3).slice(-4).reverse().map(entry => entry.shade) };
}
export const sideOf = ({ warm }: Reading) => warm >= .25 ? 'warm' : warm <= -.25 ? 'cool' : 'both';
export const headline = (reading: Reading) => ({ warm: 'Sıcak tonlar sana yakın', cool: 'Serin tonlar sana yakın', both: 'İki tarafı da taşıyabilirsin' })[sideOf(reading)];

/** Why, in the person's own answers. Never says more than they told. */
export function reasons(value: Coloring): string[] {
  const reading = readingOf(value);
  if (!reading) return [];
  const eyes = EYES.find(entry => entry.name === value.eyes)!, warm = value.picks.filter(pick => pick === 1).length, cool = value.picks.filter(pick => pick === -1).length;
  return [
    warm > cool ? `Karşılaştırmada ${warm} kez sıcak kumaşı seçtin. Öneriyi en çok bu belirledi.` : cool > warm ? `Karşılaştırmada ${cool} kez serin kumaşı seçtin. Öneriyi en çok bu belirledi.` : warm ? 'Karşılaştırmada iki tarafı da seçtin; bu yüzden arada kalan tonlar da listede.' : 'Karşılaştırmada fark görmedin; öneri göz ve saç rengine dayanıyor.',
    eyes.warm >= .5 ? 'Gözlerin koyu. Araştırmalarda katılımcılar koyu gözlere turuncu ve kırmızı gibi sıcak renkleri daha çok yakıştırdı.' : eyes.warm <= -.5 ? 'Gözlerin açık renk. Araştırmalarda katılımcılar açık gözlere maviyi daha çok yakıştırdı.' : `${eyes.name} göz ikisinin arasında; tek başına bir taraf göstermiyor.`,
    ...(reading.contrast > 0 ? ['Saçınla tenin arasında belirgin bir fark var. Açık ve koyuyu bir arada giymek bunu tekrarlar: koyu ceket, açık üst.'] : reading.contrast < 0 ? ['Saçınla tenin birbirine yakın. Tonu tonuna, yumuşak geçişli kombinler bunu sürdürür.'] : []),
  ];
}
