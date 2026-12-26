import { describe, expect, it } from 'vitest';
import { dailyOutfits } from '../src/daily';
import { Category, DEFAULT_PREFERENCES, DEMO_ITEMS, emptyData, Garment, Profile, recommend } from '../src/domain';
import { climateOf, PLACES } from '../src/places';
import { buyingIdeas, DIRECTIONS, missingFor, StylistOptions } from '../src/stylist';
import { DIRECTIONS as LIBRARY, EVERYDAY, MOMENTS, SUBJECTS } from '../src/style-library';
import { tripOutfits } from '../src/trip';
import { HERS, HIS } from './fixtures/wardrobes';

const COLOUR: Record<string, string> = { Siyah: '#343432', Beyaz: '#F4F2ED', Kahve: '#826652', Ekru: '#E7DFD0', Gri: '#858585', Lacivert: '#19243B', Mavi: '#819BAD', Pembe: '#CEA5A1', 'Kırmızı': '#B23A3A', 'Yeşil': '#7B8469' };
const piece = (name: string, category: Category, colorName: string, fit: Garment['fit'] = 'Düz', more: Partial<Garment> = {}): Garment => ({ id: name, name, category, color: COLOUR[colorName], colorName, fit, styles: ['Minimal'], occasions: ['Günlük', 'İş', 'Dışarıda'], ...more });
const exam = [piece('Siyah tişört', 'Üstler', 'Siyah'), piece('Mavi jean', 'Altlar', 'Mavi'), piece('Siyah deri ceket', 'Dış giyim', 'Siyah'), piece('Beyaz sneaker', 'Ayakkabılar', 'Beyaz')];
const men = [...exam, piece('Siyah triko', 'Üstler', 'Siyah'), piece('Gri triko', 'Üstler', 'Gri', 'Bol'), piece('Beyaz gömlek', 'Üstler', 'Beyaz'), piece('Siyah kapüşonlu', 'Üstler', 'Siyah', 'Bol'), piece('Siyah jean', 'Altlar', 'Siyah'), piece('Kahve kumaş pantolon', 'Altlar', 'Kahve', 'Bol'), piece('Antrasit palto', 'Dış giyim', 'Gri'), piece('Siyah bot', 'Ayakkabılar', 'Siyah'), piece('Kahve loafer', 'Ayakkabılar', 'Kahve')];
const women = [piece('Camel yün kaban', 'Dış giyim', 'Kahve', 'Bol'), piece('Siyah blazer', 'Dış giyim', 'Siyah'), piece('Siyah body', 'Üstler', 'Siyah', 'Dar'), piece('Beyaz body', 'Üstler', 'Beyaz', 'Dar'), piece('Ekru triko', 'Üstler', 'Ekru', 'Bol'), piece('Siyah tayt', 'Altlar', 'Siyah', 'Dar'), piece('Gri kumaş pantolon', 'Altlar', 'Gri', 'Bol'), piece('Kahve çizme', 'Ayakkabılar', 'Kahve'), piece('Kahve UGG', 'Ayakkabılar', 'Kahve'), piece('Beyaz sneaker', 'Ayakkabılar', 'Beyaz')];
const her: Profile = { name: '', gender: 'Kadın', brands: [], collections: ['Kadın'] };
const ideas = (items: Garment[], temperature: number, options: StylistOptions = {}, preferences = DEFAULT_PREFERENCES) => recommend(items, preferences, 'Günlük', [], [], [], [], { weather: { temperature }, ...options });
const now = new Date('2026-12-26T09:00:00+03:00');

describe('the stylist', () => {
  it('never puts the outfit everybody knows in the first three', () => {
    for (const temperature of [6, 12, 16, 20]) for (const outfit of ideas(men, temperature).slice(0, 3)) expect(exam.every(item => outfit.itemIds.includes(item.id))).toBe(false);
  });
  it('is honest when the wardrobe holds nothing else', () => {
    const [only] = ideas(exam, 15);
    expect(only.title).toBe('Güvenli seçim');
    expect(only.direction).toBeUndefined();
    expect(only.reason).toContain('sıradan');
  });
  it('knows a wool coat over a body, leggings and tall boots', () => {
    const looks = ideas(women, 8, { profile: her }), wanted = looks.find(outfit => ['Camel yün kaban', 'Siyah tayt'].every(id => outfit.itemIds.includes(id)) && outfit.itemIds.some(id => id.endsWith('body')));
    expect(wanted?.direction).toBe('model-off-duty');
    expect(looks.indexOf(wanted!)).toBeLessThan(6);
  });
  it('never leaves leggings uncovered or pairs them with dress shoes', () => {
    const items = [...women, piece('Siyah loafer', 'Ayakkabılar', 'Siyah')];
    for (const outfit of ideas(items, 15, { profile: her }).filter(entry => entry.itemIds.includes('Siyah tayt') && !entry.itemIds.includes('Beyaz sneaker'))) {
      expect(outfit.itemIds).not.toContain('Siyah loafer');
      expect(outfit.itemIds.some(id => ['Camel yün kaban', 'Siyah blazer', 'Ekru triko'].includes(id))).toBe(true);
    }
  });
  it('dresses for the weather', () => {
    const layered = (outfit: { itemIds: string[] }, items: Garment[]) => outfit.itemIds.some(id => items.find(item => item.id === id)!.category === 'Dış giyim');
    expect(ideas(men, 5).every(outfit => layered(outfit, men))).toBe(true);
    const hot = ideas(men, 29);
    expect(hot.length).toBeGreaterThan(0);
    expect(hot.some(outfit => layered(outfit, men) || outfit.itemIds.some(id => ['Siyah triko', 'Gri triko', 'Siyah kapüşonlu', 'Siyah bot'].includes(id)))).toBe(false);
  });
  it('moves a chosen direction to the front', () => {
    expect(ideas(men, 9, {}, { ...DEFAULT_PREFERENCES, directions: ['old-money'] })[0].direction).toBe('old-money');
    expect(ideas(men, 9, {}, { ...DEFAULT_PREFERENCES, directions: ['rock'] })[0].direction).toBe('rock');
  });
  it('does not call a man’s outfit by a name from the women’s list', () => {
    const only = new Set(DIRECTIONS.filter(entry => entry.for === 'Kadın').map(entry => entry.id));
    expect(ideas(men, 9).some(outfit => only.has(outfit.direction ?? ''))).toBe(false);
  });
  it('keeps clashing brights apart', () => {
    const items = [piece('Kırmızı triko', 'Üstler', 'Kırmızı'), piece('Yeşil kumaş pantolon', 'Altlar', 'Yeşil'), piece('Siyah kumaş pantolon', 'Altlar', 'Siyah'), piece('Siyah loafer', 'Ayakkabılar', 'Siyah'), piece('Antrasit palto', 'Dış giyim', 'Gri')];
    expect(ideas(items, 9)[0].itemIds).toContain('Siyah kumaş pantolon');
  });
  it('uses wished-for pieces only when asked, and says so', () => {
    const items = men.map(item => item.id === 'Antrasit palto' ? { ...item, wanted: true } : item);
    expect(ideas(items, 8).some(outfit => outfit.itemIds.includes('Antrasit palto'))).toBe(false);
    const found = ideas(items, 8, { wanted: true }).find(outfit => outfit.itemIds.includes('Antrasit palto'));
    expect(found?.reason).toContain('Almak istediğin antrasit palto');
  });
  it('names pieces worth buying, best first', () => {
    const list = buyingIdeas(men.slice(0, 8), DEFAULT_PREFERENCES, undefined, now);
    expect(list.length).toBeGreaterThan(1);
    expect(list[0].looks).toBeGreaterThanOrEqual(list[1].looks);
  });
  it('stays quick with a large wardrobe', () => {
    const many = Array.from({ length: 25 }, (_, i) => men.map(item => ({ ...item, id: `${item.id}${i}` }))).flat(), start = performance.now();
    ideas(many, 9);
    expect(performance.now() - start).toBeLessThan(1500);
  });
});

describe('a week', () => {
  const data = { ...emptyData(), items: men };
  it('never repeats an outfit, nor a top two days in a row', () => {
    const week = dailyOutfits(data, now), top = (index: number) => week[index].items.find(item => item.category === 'Üstler')!.id;
    expect(new Set(week.map(day => day.outfit.id)).size).toBe(7);
    for (let day = 1; day < 7; day++) expect(top(day)).not.toBe(top(day - 1));
  });
  it('shows the same first day whether one or seven are asked for', () => {
    expect(dailyOutfits(data, now, undefined, 1)[0]).toEqual(dailyOutfits(data, now)[0]);
  });
  it('can include pieces to buy', () => {
    const wish = { ...data, items: men.map(item => item.id === 'Antrasit palto' ? { ...item, wanted: true } : item) };
    expect(dailyOutfits(wish, now).some(day => day.items.some(item => item.wanted))).toBe(false);
    expect(dailyOutfits(wish, now, undefined, 7, { wanted: true }).some(day => day.items.some(item => item.wanted))).toBe(true);
  });
});

describe('a trip', () => {
  const data = { ...emptyData(), items: men };
  it('has a full year for every place', () => {
    expect(new Set(PLACES.map(place => place.name)).size).toBe(PLACES.length);
    for (const place of PLACES) {
      expect(place.months).toHaveLength(12);
      expect(place.months.every(month => month.low < month.high && month.low > -25 && month.high < 50)).toBe(true);
    }
  });
  it('moves smoothly from one month to the next', () => {
    const paris = PLACES.find(place => place.name === 'Paris')!;
    expect(climateOf(paris, '2027-01-15')).toMatchObject({ low: 3, high: 8 });
    expect(Math.abs(climateOf(paris, '2027-03-31').high - climateOf(paris, '2027-04-01').high)).toBeLessThanOrEqual(1);
  });
  it('dresses every day, packs light and marks averages as averages', () => {
    const trip = tripOutfits(data, { place: 'Paris', start: '2027-01-10', end: '2027-01-14' });
    expect(trip.days.map(day => day.date)).toEqual(['2027-01-10', '2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14']);
    expect(trip.days.every(day => day.weather?.source === 'climate')).toBe(true);
    const packed = trip.pack.map(id => men.find(item => item.id === id)!);
    expect(packed.filter(item => item.category === 'Dış giyim').length).toBeLessThanOrEqual(2);
    expect(packed.filter(item => item.category === 'Ayakkabılar').length).toBeLessThanOrEqual(3);
  });
  it('uses the forecast for the days it covers', () => {
    const at = Date.parse('2027-01-10T06:00:00+03:00');
    const forecast = { fetchedAt: '', expiresAt: new Date(at + 3600000).toISOString(), hours: Array.from({ length: 24 }, (_, i) => ({ time: new Date(at + i * 3600000).toISOString(), temperature: 2, wind: 1, rain: false })) };
    expect(tripOutfits(data, { place: 'Ankara', start: '2027-01-10', end: '2027-01-11' }, forecast, at).days.map(day => day.weather?.source)).toEqual(['forecast', 'climate']);
  });
  it('says what is missing and refuses dates that run backwards', () => {
    expect(tripOutfits({ ...data, items: exam }, { place: 'Oslo', start: '2027-01-10', end: '2027-01-11' }).missing).toContain('kaban');
    expect(tripOutfits(data, { place: 'Oslo', start: '2027-01-12', end: '2027-01-11' }).days).toEqual([]);
  });
});

describe('the style library', () => {
  const dressed = [...SUBJECTS, ...EVERYDAY].flatMap(subject => (subject.who ? [subject.who] : ['Erkek', 'Kadın'] as const).map(who => {
    const direction = LIBRARY.find(entry => entry.id === subject.direction), summer = direction?.formulas.every(formula => formula.warm || formula.marks === 'keten');
    const items: Garment[] = (who === 'Erkek' ? HIS : HERS).map(item => ({ ...item, occasions: ['Günlük', 'İş', 'Dışarıda', 'Davet'] })), occasion = MOMENTS.find(entry => entry.id === subject.moment)?.occasion ?? (subject.direction === 'cocktail' ? 'Davet' : 'Dışarıda');
    const looks = recommend(items, { ...DEFAULT_PREFERENCES, styles: direction?.styles ?? ['Minimal'], directions: subject.direction ? [subject.direction] : undefined }, occasion, [], [], [], [], { profile: { name: '', gender: who, brands: [], collections: [who] }, ...(subject.moment ? { moment: subject.moment } : { weather: { temperature: subject.at ?? (summer ? 28 : 12) } }) });
    return { subject, who, items, looks };
  }));
  it('knows all fifty subjects, each tied to a look or a moment that exists', () => {
    expect(new Set(SUBJECTS.map(subject => subject.ask)).size).toBe(50);
    for (const { direction, moment } of SUBJECTS) {
      expect(direction ?? moment).toBeTruthy();
      if (direction) expect(LIBRARY.some(entry => entry.id === direction)).toBe(true);
      if (moment) expect(MOMENTS.some(entry => entry.id === moment)).toBe(true);
    }
  });
  it.each(dressed.map(entry => [`${entry.subject.ask} (${entry.who})`, entry] as const))('dresses %s', (_, { subject, looks }) => {
    expect(looks.length).toBeGreaterThanOrEqual(3);
    if (subject.direction) expect(looks[0].direction).toBe(subject.direction);
    else expect(looks[0].direction).toBeTruthy();
  });
  // Written apart from the library on purpose: what each look promises in words, checked on the pieces that come out.
  const RULES: Record<string, RegExp[]> = {
    linen: [/keten/], 'old-money': [/loafer/, /kumaş pantolon|chino|fitilli|keten|düz jean/, /triko|polo|gömlek|yelek|hırka|balıkçı/], 'quiet-luxury': [/kaban|palto|blazer|trençkot/, /loafer|çizme|topuklu|babet/], parisienne: [/jean/, /trençkot|blazer|kaban|deri ceket/, /babet|loafer|çizme|topuklu/],
    'smart-casual': [/blazer|triko|polo|balıkçı/, /pantolon|jean/], 'business-casual': [/kumaş pantolon|etek/, /loafer|topuklu|babet/], minimal: [/trençkot|kaban|palto|blazer/], 'dark-academia': [/palto|kaban|blazer/, /loafer/, /balıkçı|yelek|hırka|gömlek/],
    'all-black': [/siyah.*ceket|siyah.*kaban/], street: [/kapüşonlu|sweatshirt|bol tişört/, /bol jean|kargo|pantolon/, /sneaker|bot|postal|koşu/, /kolej|şişme|ceket/], athleisure: [/tayt|eşofman/, /trençkot|blazer|deri ceket/, /sneaker/], baggy: [/bol jean/],
    gorpcore: [/yağmurluk|şişme/, /kargo/, /koşu/], 'clean-girl': [/trençkot|blazer/], 'oversized-blazer': [/bol blazer/], skater: [/bol jean|kargo/, /sneaker/, /kapüşonlu|gömlek|tişört/], nineties: [/düz jean|siyah jean|pantolon/, /loafer|babet|topuklu/], y2k: [/body|atlet|dar tişört|pembe hırka/, /bol jean|kargo/],
    'vintage-street': [/kolej|denim ceket/, /bol jean|kargo/], boho: [/süet|ispanyol/, /çizme|bot/], grunge: [/ekose/, /deri ceket|denim ceket/, /postal|bot/], grandpa: [/yelek|hırka|fitilli/, /loafer/], eighties: [/bol blazer/, /jean/], scandi: [/örgü|hırka/, /kaban|trençkot/], coastal: [/keten/, /sandalet|loafer|babet/],
    coquette: [/saten|dantel/, /babet|topuklu/], cottagecore: [/çiçekli|fırfırlı|keten/], biker: [/deri ceket/, /tişört|body|atlet/, /bot|postal/], techwear: [/yağmurluk|şişme|kolej/, /kargo/, /sneaker|koşu|postal/], 'soft-boy': [/hırka|triko|sweatshirt/, /sneaker/], western: [/kovboy|süet ceket/], resort: [/elbise|şort/, /sandalet|babet/],
    workwear: [/işçi|süet ceket|denim ceket/, /jean|kargo/, /bot|postal/], balletcore: [/hırka|body/, /etek/, /babet/], monochrome: [], casual: [/jean|chino|pantolon|şort/, /triko|gömlek|polo|sweatshirt|hırka/, /sneaker|bot|loafer/], oxford: [/gömlek/, /loafer|klasik/, /chino|pantolon|jean/], 'business-formal': [/blazer|palto|kaban/, /gömlek|bluz/, /klasik|topuklu/], cocktail: [/elbise|blazer|bluz/, /topuklu|babet|klasik|loafer/],
    preppy: [/kolej|blazer|polo|yelek|triko|gömlek/, /loafer|sneaker/], 'hip-hop': [/şişme|kolej/, /bol|kapüşonlu/, /postal|bot|sneaker/], rock: [/deri ceket/, /bot|postal|çizme/], sportswear: [/eşofman|tayt|şort/, /sneaker|koşu/], utility: [/haki|kargo/, /bot|postal|sneaker/], nautical: [/çizgili/], tenniscore: [/polo/, /etek|şort/, /sneaker/], punk: [/deri ceket/, /ekose/, /postal|bot/], gothic: [/kadife|saten/, /postal|çizme|bot/],
    'city-boy': [/gömlek|triko|sweatshirt|hırka/, /sneaker|loafer/], modest: [/tunik|gömlek|triko|hırka|uzun/, /pantolon|etek|elbise/], 'double-denim': [/denim ceket/, /jean/], 'retro-runner': [/retro sneaker/], riviera: [/gömlek|polo|atlet|bluz|body/, /sandalet|loafer|sneaker|babet/], 'office-siren': [/topuklu|çizme/, /etek|pantolon/], 'model-off-duty': [/tayt|eşofman/, /çizme|bot|postal|ugg|sneaker/], evening: [/elbise/], 'clean-sneaker': [/sneaker/, /pantolon|chino/],
  };
  const PROMISES: Record<string, RegExp[]> = { kis: [/palto|kaban/], sonbahar: [/trençkot|ceket/], ilkbahar: [/trençkot/], 'rahat-kis': [/örgü|triko|hırka|balıkçı/, /çizme|ugg|bot/], gecis: [/gömlek|blazer|denim ceket|trençkot/], 'avrupa-yazi': [/keten|elbise|gömlek/], yagmur: [/trençkot|yağmurluk/, /bot|çizme|postal/], 'soguk-sokak': [/şişme mont/, /kapüşonlu/], 'kat-kat': [/palto|kaban|trençkot/, /yelek|hırka|triko/], aksam: [/etek|elbise|pantolon/, /loafer|topuklu|çizme|babet/], havaalani: [/pantolon|eşofman|tayt/, /triko|hırka|sweat|kapüşonlu/], kahve: [/jean|tayt/], konser: [/bot|postal|sneaker/], gorusme: [/blazer|palto|kaban|trençkot/, /pantolon|etek|elbise|chino/], dugun: [/elbise|blazer/, /topuklu|babet|klasik|loafer/], 'hafta-sonu': [/triko|gömlek|polo|hırka/, /sneaker|bot|loafer/], okul: [/gömlek|triko|yelek|hırka/, /sneaker|loafer/] };
  const wearing = ({ looks, items }: (typeof dressed)[number]) => looks[0].itemIds.map(id => items.find(item => item.id === id)!);
  it('keeps the promise of every subject it names', () => {
    const broken = dressed.flatMap(entry => {
      const names = wearing(entry).map(item => item.name.toLocaleLowerCase('tr')), wants = [...(entry.subject.direction ? RULES[entry.subject.direction] : []), ...(entry.subject.moment && !entry.subject.direction ? PROMISES[entry.subject.moment] : [])];
      return wants.filter(rule => !names.some(name => rule.test(name))).map(rule => `${entry.subject.ask} (${entry.who}): ${names.join(' + ')} misses ${rule}`);
    });
    expect(broken).toEqual([]);
  });
  it('names the pieces in the title, not the colours', () => {
    const colours = /siyah|beyaz|gri|ekru|kahve|mavi|lacivert|bordo|yeşil|kırmızı|pembe/;
    for (const { looks } of dressed) for (const look of looks) if (!['monochrome', 'all-black'].includes(look.direction ?? '')) expect(look.title.split(': ')[1] ?? '').not.toMatch(colours);
  });
  it('puts a middle layer in a layered outfit', () => {
    for (const entry of dressed.filter(({ subject }) => subject.moment === 'kat-kat')) expect(wearing(entry).filter(item => item.category === 'Üstler')).toHaveLength(2);
  });
  it('does not answer three different subjects with the same clothes', () => {
    const count = new Map<string, string[]>();
    for (const entry of dressed.slice(0, dressed.length - EVERYDAY.flatMap(subject => subject.who ?? ['', '']).length)) { const key = [entry.who, ...wearing(entry).filter(item => item.category !== 'Ayakkabılar').map(item => item.name).sort()].join('|'); count.set(key, [...(count.get(key) ?? []), entry.subject.ask]); }
    expect([...count].filter(([, subjects]) => subjects.length > 2)).toEqual([]);
  });
  it('does not lend out a name: without its pieces a look is not named, and the gap is told', () => {
    const plainShoes = HIS.filter(item => !/loafer|klasik ayakkabı/.test(item.name)), looks = recommend(plainShoes, { ...DEFAULT_PREFERENCES, directions: ['old-money'] }, 'Günlük', [], [], [], [], { weather: { temperature: 12 }, profile: { name: '', gender: 'Erkek', brands: [], collections: ['Erkek'] } });
    expect(looks.some(outfit => outfit.direction === 'old-money')).toBe(false);
    expect(looks[0].reason).toContain('Old money için dolabına loafer eklenirse tamamlanır.');
    expect(missingFor(HIS, 'old-money')).toBeUndefined();
  });
  it('keeps a moment away from what does not suit it', () => {
    const kinds = (moment: string, who: string) => { const { looks, items } = dressed.find(entry => entry.subject.moment === moment && entry.who === who)!; return looks[0].itemIds.map(id => items.find(item => item.id === id)!); };
    expect(kinds('yagmur', 'Kadın').some(item => /babet|loafer|sandalet|UGG|süet/.test(item.name))).toBe(false);
    expect(kinds('konser', 'Kadın').some(item => /topuklu|babet/.test(item.name))).toBe(false);
    expect(kinds('aksam', 'Kadın').some(item => /eşofman|kapüşonlu|sneaker/.test(item.name))).toBe(false);
  });
  it('gives every look a Turkish name, a line and a stable id', () => {
    expect(new Set(LIBRARY.map(entry => entry.id)).size).toBe(LIBRARY.length);
    expect(LIBRARY.every(entry => entry.tr && entry.line && entry.formulas.every(formula => formula.line))).toBe(true);
  });
});

describe('current outfit standard', () => {
  const wear = (temperature: number, occasion: 'Günlük' | 'İş' = 'Günlük', items = DEMO_ITEMS) => recommend(items, DEFAULT_PREFERENCES, occasion, [], [], [], [], { weather: { temperature } }).slice(0, 5).map(look => look.itemIds.map(id => items.find(item => item.id === id)!));
  it('never leads with a bare top, trousers and shoes while it is cool', () => {
    for (const temperature of [2, 8, 14, 18]) for (const occasion of ['Günlük', 'İş'] as const) for (const look of wear(temperature, occasion)) expect(look.length, look.map(item => item.name).join(' + ')).toBeGreaterThanOrEqual(4);
  });
  it('leaves the first places to outfits with a colour or a soft tone, not only black and blue', () => {
    for (const temperature of [4, 10, 18]) expect(wear(temperature).filter(look => look.some(item => !['Siyah', 'Beyaz', 'Mavi', 'Gri', 'Lacivert'].includes(item.colorName))).length).toBeGreaterThanOrEqual(4);
  });
  it('does not repeat one pair of shoes or trousers through the first five', () => {
    for (const temperature of [4, 10, 18]) for (const category of ['Ayakkabılar', 'Altlar']) expect(new Set(wear(temperature).map(look => look.find(item => item.category === category)!.id)).size).toBeGreaterThanOrEqual(3);
  });
  it('wears a shirt open over a tee on a warm day', () => { expect(wear(25).some(look => look.filter(item => item.category === 'Üstler').length === 2)).toBe(true); });
  it('adds one owned bag that goes with the outfit, and none for sport', () => {
    const bag = { ...DEMO_ITEMS[0], id: 'bag', name: 'Kahve omuz çantası', category: 'Çantalar' as const, subtype: 'Omuz çantası', colorName: 'Kahve', occasions: ['Günlük' as const, 'Spor' as const] };
    const looks = wear(10, 'Günlük', [...DEMO_ITEMS, bag]);
    expect(looks.some(look => look.includes(bag))).toBe(true);
    for (const look of looks.filter(entry => entry.includes(bag))) expect(look.some(item => item !== bag && item.colorName === 'Kahve')).toBe(true);
  });
});

describe('no uniforms', () => {
  const FIRST = DEMO_ITEMS.slice(0, 14), named = (items: Garment[], ids: string[]) => ids.map(id => items.find(item => item.id === id)!);
  const wardrobes: [string, Garment[]][] = [['samples', DEMO_ITEMS], ['first samples', FIRST], ['his', HIS], ['hers', HERS]];
  const looks = (items: Garment[], temperature: number, rain = false) => recommend(items, DEFAULT_PREFERENCES, 'Günlük', [], [], [], [], { weather: { temperature, rain } });
  it('does not offer leather jacket, plain knit or tee, blue jeans and black boots or sneakers', () => {
    for (const [who, items] of wardrobes) for (const temperature of [2, 6, 10, 14, 18]) for (const look of looks(items, temperature)) {
      const parts = named(items, look.itemIds), has = (name: RegExp) => parts.some(item => name.test(item.name.toLocaleLowerCase('tr')));
      const uniform = has(/deri ceket|denim ceket|mont/) && has(/mavi.* jean/) && parts.every(item => ['Siyah', 'Beyaz', 'Gri', 'Mavi', 'Lacivert'].includes(item.colorName)) && parts.length === 4 && !has(/çizgili|desenli/);
      expect(uniform, `${who} ${temperature}: ${parts.map(item => item.name).join(' + ')}`).toBe(false);
    }
  });
  it('still gives the look to someone who chose it by name', () => {
    const rock = recommend(FIRST, { ...DEFAULT_PREFERENCES, directions: ['rock'] }, 'Günlük', [], [], [], [], { weather: { temperature: 6 } });
    expect(rock[0].direction).toBe('rock');
  });
  it('explains an outfit only with pieces that are in it', () => {
    const words: [RegExp, RegExp][] = [[/tişört/, /tişört/], [/gömle[kğ]/, /gömlek/], [/triko/, /triko|örgü|kazak/], [/hırka/, /hırka/], [/yele[kğ]/, /yelek/], [/blazer/, /blazer/], [/kaban/, /kaban/], [/palto/, /palto|kaban/], [/trençkot/, /trençkot/], [/deri ceket/, /deri ceket/], [/jean/, /jean/], [/ete[kğ]/, /etek/], [/loafer/, /loafer/], [/sneaker/, /sneaker|ayakkabı/], [/\bbot(?!ç)/, /bot|postal/], [/çizme/, /çizme/], [/kemer/, /kemer/], [/kapüşon/, /kapüşon/]];
    const wrong = new Set<string>();
    for (const [, items] of wardrobes) for (const temperature of [2, 6, 10, 14, 18, 22, 27]) for (const look of looks(items, temperature)) {
      if (!look.direction) continue;
      const names = named(items, look.itemIds).map(item => item.name.toLocaleLowerCase('tr')).join(' + '), reason = look.reason.toLocaleLowerCase('tr');
      for (const [said, worn] of words) if (said.test(reason) && !worn.test(names)) wrong.add(`${reason} | ${names}`);
    }
    expect([...wrong]).toEqual([]);
  });
});
