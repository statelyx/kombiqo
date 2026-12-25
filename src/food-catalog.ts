import type MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';

// How foods and dishes are browsed and drawn: every id from foods.ts and dishes.ts sits in one category
// and shows that category's icon unless ICONS gives it a closer one. Order is the order on screen.
export type FoodIcon = ComponentProps<typeof MaterialCommunityIcons>['name'];
export type Category = { name: string; icon: FoodIcon; ids: string[] };
export const CATEGORIES: Category[] = [
  { name: 'Kahvaltı', icon: 'egg-fried', ids: ['menemen', 'yumurta', 'sahanda', 'sucukluYumurta', 'beyazPeynir', 'kasar', 'zeytin', 'simit', 'tostKasarli', 'tostKarisik', 'pogaca', 'acma', 'bal', 'recel', 'tereyagi', 'cilbir', 'kuymak', 'sucuk', 'salam', 'sosis', 'yulaf', 'fistikEzmesi', 'helva', 'kruvasan'] },
  { name: 'Çorba', icon: 'pot-steam', ids: ['mercimekCorbasi', 'ezogelin', 'tarhana', 'yayla', 'domatesCorbasi', 'tavukCorbasi', 'sebzeCorbasi'] },
  { name: 'Baklagil', icon: 'bowl-mix', ids: ['kuruFasulye', 'etliKuru', 'nohutYemegi', 'etliNohut', 'yesilMercimek', 'barbunya', 'piyaz', 'humus', 'mercimek', 'nohut', 'fasulye', 'tofu'] },
  { name: 'Et ve tavuk', icon: 'food-steak', ids: ['kofte', 'kuruKofte', 'tavukSis', 'sis', 'adana', 'iskender', 'donerEt', 'donerTavuk', 'durumEt', 'durumTavuk', 'tavukSote', 'etSote', 'tavukFirin', 'schnitzel', 'etliPatates', 'icliKofte', 'cigKofte', 'tavuk', 'tavukBut', 'tavukDerili', 'kanat', 'hindi', 'kiyma', 'kuzuKiyma', 'dana', 'kuzu', 'ciger'] },
  { name: 'Balık', icon: 'fish', ids: ['balikIzgara', 'hamsiTava', 'balikEkmek', 'somon', 'levrek', 'alabalik', 'hamsi', 'ton', 'karides'] },
  { name: 'Pilav ve makarna', icon: 'rice', ids: ['pilav', 'bulgurPilavi', 'nohutluPilav', 'tavukluPilav', 'icPilav', 'makarnaYagli', 'makarnaSoslu', 'makarnaKiymali', 'makarnaKremali', 'manti', 'pirinc', 'bulgur', 'makarnaSade', 'makarna', 'eriste'] },
  { name: 'Ekmek ve hamur işi', icon: 'baguette', ids: ['beyazEkmek', 'ekmek', 'pide', 'lahmacun', 'pideKiymali', 'pideKasarli', 'borekPeynirli', 'borekKiymali', 'borekIspanakli', 'sigara', 'gozleme', 'pizza', 'hamburger', 'yufka', 'un', 'irmik'] },
  { name: 'Sebze', icon: 'sprout', ids: ['tazeFasulyeZy', 'karniyarik', 'imambayildi', 'musakka', 'biberDolma', 'yaprakSarma', 'lahanaSarma', 'ispanakYemegi', 'bamyaYemegi', 'bezelyeYemegi', 'pirasaYemegi', 'kabakYemegi', 'karnabaharYemegi', 'mucver', 'kizartma', 'patatesPure', 'kumpir', 'patates', 'patatesKizartma', 'domates', 'salatalik', 'biber', 'marul', 'sogan', 'havuc', 'ispanak', 'brokoli', 'misir', 'mantar', 'enginar', 'tazeFasulye', 'bezelye', 'bamya', 'pirasa', 'lahana', 'karnabahar', 'patlican', 'kabak', 'yaprak', 'maydanoz', 'avokado'] },
  { name: 'Salata ve meze', icon: 'leaf', ids: ['cobanSalata', 'cacik', 'yogurt', 'suzme', 'haydari', 'kisir', 'rusSalatasi', 'tursu', 'zeytinyagi', 'aycicek', 'mayonez', 'ketcap', 'salca', 'krema'] },
  { name: 'Meyve', icon: 'food-apple', ids: ['elma', 'muz', 'portakal', 'mandalina', 'cilek', 'uzum', 'armut', 'kiwi', 'karpuz', 'kavun', 'incir', 'kayisi', 'hurma', 'kuruKayisi', 'kuruUzum'] },
  { name: 'Atıştırmalık', icon: 'peanut', ids: ['ceviz', 'badem', 'findik', 'fistik', 'antep', 'kaju', 'cekirdek', 'susam', 'cips', 'kraker', 'biskuvi', 'nugget'] },
  { name: 'Tatlı', icon: 'cupcake', ids: ['sutlac', 'baklava', 'kunefe', 'muhallebi', 'revani', 'irmikHelvasi', 'asure', 'lokma', 'dondurma', 'kek', 'sutluCikolata', 'bitter', 'seker'] },
  { name: 'İçecek', icon: 'cup', ids: ['ayran', 'cay', 'sekerliCay', 'turkKahvesi', 'turkKahvesiSekerli', 'kahve', 'latte', 'sut', 'tamSut', 'kefir', 'soyaSutu', 'portakalSuyu', 'kola', 'bira', 'sarap', 'su'] },
];
const ICONS: Record<string, FoodIcon> = {
  yumurta: 'egg', beyazPeynir: 'cheese', kasar: 'cheese', simit: 'chart-donut', tostKasarli: 'bread-slice', tostKarisik: 'bread-slice', pogaca: 'bread-slice', acma: 'chart-donut', bal: 'beehive-outline', sucuk: 'sausage', sosis: 'sausage', salam: 'sausage', yulaf: 'barley', kruvasan: 'food-croissant', fistikEzmesi: 'peanut', kuymak: 'cheese', zeytin: 'fruit-cherries',
  tavukSis: 'food-drumstick', donerTavuk: 'food-drumstick', durumTavuk: 'taco', durumEt: 'taco', cigKofte: 'taco', tavukSote: 'food-drumstick', tavukFirin: 'food-drumstick', schnitzel: 'food-drumstick', tavuk: 'food-drumstick', tavukBut: 'food-drumstick', tavukDerili: 'food-drumstick', kanat: 'food-drumstick', hindi: 'food-turkey', sis: 'grill', adana: 'grill',
  makarnaYagli: 'noodles', makarnaSoslu: 'noodles', makarnaKiymali: 'noodles', makarnaKremali: 'noodles', makarnaSade: 'noodles', makarna: 'noodles', eriste: 'noodles', manti: 'bowl-mix', bulgur: 'barley', beyazEkmek: 'bread-slice', ekmek: 'bread-slice', un: 'barley', irmik: 'barley', pizza: 'pizza', lahmacun: 'pizza', hamburger: 'hamburger',
  patatesKizartma: 'french-fries', kizartma: 'french-fries', havuc: 'carrot', misir: 'corn', mantar: 'mushroom', biber: 'chili-mild', biberDolma: 'chili-mild', cacik: 'bowl', yogurt: 'bowl', suzme: 'bowl', haydari: 'bowl', zeytinyagi: 'bottle-tonic-outline', aycicek: 'bottle-tonic-outline', mayonez: 'bottle-tonic-outline', ketcap: 'bottle-tonic-outline',
  portakal: 'fruit-citrus', mandalina: 'fruit-citrus', uzum: 'fruit-grapes', kuruUzum: 'fruit-grapes', karpuz: 'fruit-watermelon', cekirdek: 'seed', susam: 'seed', kraker: 'cookie', biskuvi: 'cookie', nugget: 'food-drumstick', dondurma: 'ice-cream', kek: 'cake-variant', sutluCikolata: 'candy', bitter: 'candy', sutlac: 'bowl', muhallebi: 'bowl', asure: 'bowl-mix',
  cay: 'tea', sekerliCay: 'tea', turkKahvesi: 'coffee', turkKahvesiSekerli: 'coffee', kahve: 'coffee', latte: 'coffee', kola: 'bottle-soda-classic', bira: 'beer', sarap: 'glass-wine', su: 'cup-water',
};
const BY_ID = Object.fromEntries(CATEGORIES.flatMap(({ icon, ids }) => ids.map(id => [id, icon])));
export const iconOf = (id?: string): FoodIcon => (id && (ICONS[id] ?? BY_ID[id])) || 'silverware-fork-knife';
export const MEAL_ICON: Record<string, FoodIcon> = { 'Kahvaltı': 'egg-fried', 'Öğle': 'pot-steam', 'Akşam': 'silverware-fork-knife', 'Ara öğün': 'food-apple' };
