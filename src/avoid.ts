import { Contains, FOODS } from './foods';

// What a person may leave out: the allergens Turkish and EU labels must name, then single foods people often
// react to or dislike. `contains` follows the tags in foods.ts and `foods` lists ingredients one by one.
// Keys are stored in the person's record, so an existing key must never be renamed.
// Celery, mustard, lupin and molluscs are label allergens too, but the ingredient lists here do not track them reliably, so
// offering them would promise a check the app cannot make. The screen says to read the label instead.
type Avoid = { label: string; detail?: string; contains?: Contains; foods?: string[] };
const group = <T extends Record<string, Avoid>>(value: T) => value;
const ALLERGENS = group({
  'gluten': { label: 'Gluten', detail: 'Buğday, arpa, yulaf', contains: 'gluten' },
  'süt': { label: 'Süt ürünleri', detail: 'Laktoz dahil', contains: 'süt' },
  'yumurta': { label: 'Yumurta', contains: 'yumurta' },
  'balık': { label: 'Balık ve deniz ürünleri', contains: 'balık' },
  'karides': { label: 'Karides', detail: 'Kabuklu deniz ürünü', foods: ['karides'] },
  'soya': { label: 'Soya', foods: ['tofu', 'soyaSutu', 'mayonez', 'sutluCikolata', 'bitter'] },
  'susam': { label: 'Susam', detail: 'Tahin ve simit dahil', foods: ['susam', 'helva', 'tahin'] },
  'sülfit': { label: 'Sülfit', detail: 'Kuru meyve, şarap', foods: ['kuruKayisi', 'kuruUzum', 'hurma', 'sarap'] },
});
const NUTS = group({
  'kuruyemiş': { label: 'Kuruyemişlerin hepsi', detail: 'Yer fıstığı dahil', contains: 'kuruyemiş' },
  'yer fıstığı': { label: 'Yer fıstığı', foods: ['fistik', 'fistikEzmesi'] },
  'ceviz': { label: 'Ceviz', foods: ['ceviz'] },
  'badem': { label: 'Badem', foods: ['badem'] },
  'fındık': { label: 'Fındık', foods: ['findik'] },
  'antep fıstığı': { label: 'Antep fıstığı', foods: ['antep'] },
  'kaju': { label: 'Kaju', foods: ['kaju'] },
});
const PROTEIN = group({
  'kırmızı et': { label: 'Kırmızı et', foods: ['kiyma', 'kuzu', 'kuzuKiyma', 'dana', 'ciger', 'sucuk', 'salam', 'sosis', 'hamburger', 'iskembe'] },
  'tavuk': { label: 'Tavuk ve hindi', foods: ['tavuk', 'hindi', 'tavukBut', 'tavukDerili', 'kanat', 'nugget'] },
  'mercimek': { label: 'Mercimek', foods: ['mercimek'] },
  'nohut': { label: 'Nohut', foods: ['nohut'] },
  'kuru fasulye': { label: 'Kuru fasulye', foods: ['fasulye'] },
  'bezelye': { label: 'Bezelye', foods: ['bezelye'] },
});
const VEGETABLES = group({
  'domates': { label: 'Domates', detail: 'Salça dahil', foods: ['domates', 'salca', 'ketcap', 'pizza'] },
  'biber': { label: 'Biber', foods: ['biber'] },
  'patlıcan': { label: 'Patlıcan', foods: ['patlican'] },
  'soğan': { label: 'Soğan', foods: ['sogan'] },
  'patates': { label: 'Patates', foods: ['patates', 'patatesKizartma', 'cips'] },
  'havuç': { label: 'Havuç', foods: ['havuc'] },
  'ıspanak': { label: 'Ispanak', foods: ['ispanak'] },
  'brokoli': { label: 'Brokoli ve lahana', detail: 'Karnabahar dahil', foods: ['brokoli', 'lahana', 'karnabahar'] },
  'salatalık': { label: 'Salatalık', foods: ['salatalik', 'tursu'] },
  'mantar': { label: 'Mantar', foods: ['mantar'] },
  'mısır': { label: 'Mısır', foods: ['misir', 'misirUnu'] },
  'zeytin': { label: 'Zeytin', foods: ['zeytin'] },
});
const FRUIT = group({
  'çilek': { label: 'Çilek', foods: ['cilek'] },
  'muz': { label: 'Muz', foods: ['muz'] },
  'narenciye': { label: 'Portakal ve mandalina', foods: ['portakal', 'mandalina', 'portakalSuyu'] },
  'kivi': { label: 'Kivi', foods: ['kiwi'] },
  'elma': { label: 'Elma', foods: ['elma', 'elmaSuyu'] },
  'avokado': { label: 'Avokado', foods: ['avokado'] },
  'kayısı': { label: 'Kayısı', foods: ['kayisi', 'kuruKayisi'] },
  'bal': { label: 'Bal', contains: 'bal' },
  'çikolata': { label: 'Çikolata ve kakao', foods: ['sutluCikolata', 'bitter'] },
});
const ALL = { ...ALLERGENS, ...NUTS, ...PROTEIN, ...VEGETABLES, ...FRUIT };
export type AvoidId = keyof typeof ALL;
export const AVOID: Record<AvoidId, Avoid> = ALL;
export const AVOIDS = Object.keys(ALL) as AvoidId[];
export const AVOID_GROUPS: [title: string, ids: AvoidId[]][] = ([['Sık görülen alerjenler', ALLERGENS], ['Kuruyemişler', NUTS], ['Et ve baklagil', PROTEIN], ['Sebzeler', VEGETABLES], ['Meyve ve tatlılar', FRUIT]] as const).map(([title, items]) => [title, Object.keys(items) as AvoidId[]]);

export const hasAvoided = (food: string, id: AvoidId): boolean => {
  const { contains, foods } = AVOID[id];
  return (!!contains && !!FOODS[food].contains?.includes(contains)) || !!foods?.includes(food);
};
// Which of the person's exclusions a recipe runs into.
export const avoidedIn = (foods: string[], avoid: AvoidId[]): AvoidId[] => avoid.filter(id => foods.some(food => hasAvoided(food, id)));
