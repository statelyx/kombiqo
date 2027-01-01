import { AppData, Category, COLORS, Fit, Garment, Occasion, Outfit, outfitId, Style } from './domain';
import { turkeyDate } from './turkey-date';

export const SEASONS = ['Kış', 'İlkbahar', 'Yaz', 'Sonbahar'] as const;
export type Season = typeof SEASONS[number];
export const WARDROBES = ['Erkek', 'Kadın'] as const;
export type Wardrobe = typeof WARDROBES[number];
/** `pieces` are picture names from starters.ts, from the outer layer to the shoes. */
export type Look = { id: string; wardrobe: Wardrobe; season: Season; title: string; note: string; occasion: Occasion; pieces: string[] };

type Piece = Omit<Garment, 'id' | 'color' | 'art'> & { hex?: string };
const W: Season[] = ['Kış', 'Sonbahar'], M: Season[] = ['İlkbahar', 'Sonbahar'], S: Season[] = ['Yaz', 'İlkbahar'], NOT_SUMMER: Season[] = ['Sonbahar', 'Kış', 'İlkbahar'], A: Season[] = [...SEASONS];
const DAILY: Occasion[] = ['Günlük', 'Dışarıda'], WORK: Occasion[] = ['Günlük', 'İş', 'Dışarıda'], SMART: Occasion[] = ['Günlük', 'İş', 'Dışarıda', 'Davet'];
type More = { collection?: string; rainReady?: true; /** The exact shade, when the name's own colour is too far off. */ hex?: string };
const piece = (name: string, category: Category, subtype: string, colorName: string, fit: Fit, styles: Style[], occasions: Occasion[], seasons: Season[], warmth: Garment['warmth'], { collection = 'Unisex', rainReady, hex }: More = {}): Piece =>
  ({ name, category, subtype, colorName, fit, styles, occasions, seasons, warmth, collection, ...(rainReady ? { rainReady } : {}), ...(hex ? { hex } : {}) });

export const PIECES: Record<string, Piece> = {
  // Pictures shared with the sample wardrobe.
  'tisort-beyaz': piece('Beyaz tişört', 'Üstler', 'Tişört', 'Beyaz', 'Düz', ['Minimal', 'Sokak stili'], DAILY, A, 'Hafif'),
  'tisort-siyah': piece('Siyah tişört', 'Üstler', 'Tişört', 'Siyah', 'Düz', ['Minimal', 'Sokak stili'], DAILY, A, 'Hafif'),
  'ceket-denim': piece('Denim ceket', 'Dış giyim', 'Denim ceket', 'Mavi', 'Düz', ['Sokak stili', 'Minimal'], DAILY, M, 'Orta'),
  'ceket-deri': piece('Siyah deri ceket', 'Dış giyim', 'Deri ceket', 'Siyah', 'Düz', ['Sokak stili', 'Klasik'], DAILY, M, 'Orta'),
  'loafer-siyah': piece('Siyah loafer', 'Ayakkabılar', 'Loafer', 'Siyah', 'Düz', ['Klasik', 'Minimal'], SMART, M, 'Orta'),
  'chelsea-siyah': piece('Siyah chelsea bot', 'Ayakkabılar', 'Chelsea bot', 'Siyah', 'Düz', ['Klasik', 'Minimal'], SMART, W, 'Sıcak', { rainReady: true }),
  'blazer-lacivert': piece('Lacivert blazer', 'Dış giyim', 'Blazer', 'Lacivert', 'Düz', ['Klasik', 'Minimal'], SMART, M, 'Orta'),
  'gomlek-beyaz': piece('Beyaz gömlek', 'Üstler', 'Gömlek', 'Beyaz', 'Düz', ['Klasik', 'Minimal'], SMART, A, 'Orta'),
  'triko-gri': piece('Gri triko', 'Üstler', 'Triko', 'Gri', 'Bol', ['Minimal', 'Klasik', 'Romantik'], WORK, W, 'Sıcak'),
  // Shoes the owner asked for; the pictures are our own and carry no brand's design marks.
  'retro-gri': piece('Gri çizgili retro sneaker', 'Ayakkabılar', 'Retro sneaker', 'Gri', 'Düz', ['Sokak stili', 'Minimal'], DAILY, [...M, 'Yaz'], 'Orta'),
  'postal-siyah': piece('Siyah deri postal', 'Ayakkabılar', 'Postal', 'Siyah', 'Düz', ['Sokak stili', 'Klasik'], DAILY, W, 'Sıcak', { rainReady: true }),
  'loafer-kahve': piece('Kahve kalın tabanlı loafer', 'Ayakkabılar', 'Loafer', 'Kahve', 'Düz', ['Klasik', 'Minimal'], SMART, [...M, 'Yaz'], 'Orta'),
  'sneaker-siyah': piece('Siyah deri sneaker', 'Ayakkabılar', 'Sneaker', 'Siyah', 'Düz', ['Minimal', 'Sokak stili'], WORK, A, 'Orta'),
  'sneaker-bej': piece('Beyaz ve bej deri sneaker', 'Ayakkabılar', 'Sneaker', 'Beyaz', 'Düz', ['Minimal', 'Sportif'], DAILY, A, 'Orta'),
  'kosu-bej': piece('Haki koşu ayakkabısı', 'Ayakkabılar', 'Koşu ayakkabısı', 'Yeşil', 'Düz', ['Sportif', 'Sokak stili'], DAILY, A, 'Orta', { hex: '#6F6B3E' }),
  'bot-suet': piece('Kahve süet işçi botu', 'Ayakkabılar', 'Bot', 'Kahve', 'Düz', ['Sokak stili', 'Klasik'], DAILY, W, 'Sıcak'),
  'bot-trekking': piece('Koyu kahve deri trekking botu', 'Ayakkabılar', 'Trekking botu', 'Kahve', 'Düz', ['Sportif', 'Sokak stili'], DAILY, W, 'Sıcak'),
  'bot-kalin': piece('Siyah kalın tabanlı bot', 'Ayakkabılar', 'Bot', 'Siyah', 'Düz', ['Minimal', 'Sokak stili'], SMART, W, 'Sıcak', { rainReady: true }),
  // Pictures made for the capsules.
  'palto-antrasit': piece('Antrasit yün palto', 'Dış giyim', 'Palto', 'Gri', 'Düz', ['Klasik', 'Minimal'], SMART, ['Kış'], 'Sıcak'),
  'mont-siyah': piece('Siyah kapitone mont', 'Dış giyim', 'Şişme mont', 'Siyah', 'Bol', ['Sokak stili', 'Sportif'], DAILY, ['Kış'], 'Sıcak', { rainReady: true }),
  'balikci-ekru': piece('Ekru balıkçı yaka triko', 'Üstler', 'Balıkçı yaka', 'Ekru', 'Düz', ['Klasik', 'Minimal'], WORK, W, 'Sıcak'),
  'kapsonlu-gri': piece('Gri kapüşonlu sweatshirt', 'Üstler', 'Kapüşonlu', 'Gri', 'Bol', ['Sokak stili', 'Sportif'], DAILY, W, 'Orta'),
  'triko-zeytin': piece('Zeytin yeşili triko', 'Üstler', 'Triko', 'Yeşil', 'Düz', ['Minimal', 'Klasik'], WORK, NOT_SUMMER, 'Orta'),
  'triko-bordo': piece('Bordo triko', 'Üstler', 'Triko', 'Bordo', 'Bol', ['Klasik', 'Romantik'], WORK, W, 'Orta', { hex: '#571C27' }),
  'pantolon-kahve': piece('Kahve pileli pantolon', 'Altlar', 'Pantolon', 'Kahve', 'Bol', ['Klasik', 'Minimal'], WORK, A, 'Orta'),
  'pantolon-gri': piece('Antrasit pileli pantolon', 'Altlar', 'Pantolon', 'Gri', 'Bol', ['Klasik', 'Minimal'], SMART, NOT_SUMMER, 'Orta'),
  'bot-kahve': piece('Kahve chelsea bot', 'Ayakkabılar', 'Chelsea bot', 'Kahve', 'Düz', ['Sokak stili', 'Klasik'], WORK, W, 'Sıcak'),
  'polo-ekru': piece('Ekru kısa kollu triko', 'Üstler', 'Triko', 'Ekru', 'Düz', ['Klasik', 'Minimal'], WORK, S, 'Hafif', { collection: 'Erkek' }),
  'chino-bej': piece('Bej chino pantolon', 'Altlar', 'Pantolon', 'Ekru', 'Düz', ['Klasik', 'Minimal'], WORK, M, 'Orta', { collection: 'Erkek' }),
  'gomlek-mavi': piece('Açık mavi gömlek', 'Üstler', 'Gömlek', 'Mavi', 'Bol', ['Minimal', 'Klasik'], WORK, A, 'Hafif'),
  'pantolon-ekru': piece('Ekru pantolon', 'Altlar', 'Pantolon', 'Ekru', 'Bol', ['Minimal', 'Romantik'], WORK, S, 'Hafif'),
  'palto-camel': piece('Camel yün palto', 'Dış giyim', 'Palto', 'Kahve', 'Düz', ['Klasik', 'Romantik'], SMART, W, 'Sıcak', { hex: '#A78663' }),
  'kazak-orgu': piece('Ekru uzun kazak', 'Üstler', 'Triko', 'Ekru', 'Bol', ['Minimal', 'Romantik'], DAILY, W, 'Sıcak', { collection: 'Kadın' }),
  'jean-acik': piece('Açık mavi jean', 'Altlar', 'Jean', 'Mavi', 'Düz', ['Sokak stili', 'Minimal'], DAILY, A, 'Orta'),
  'cizme-kahve': piece('Kahve deri çizme', 'Ayakkabılar', 'Çizme', 'Kahve', 'Düz', ['Klasik', 'Romantik'], SMART, W, 'Sıcak', { collection: 'Kadın', rainReady: true }),
  'elbise-triko': piece('Kahve triko elbise', 'Elbiseler', 'Elbise', 'Kahve', 'Düz', ['Klasik', 'Romantik'], SMART, W, 'Sıcak', { collection: 'Kadın' }),
  'trenckot-bej': piece('Bej trençkot', 'Dış giyim', 'Trençkot', 'Ekru', 'Düz', ['Klasik', 'Minimal'], SMART, M, 'Orta', { collection: 'Kadın', rainReady: true }),
  'etek-saten': piece('Ekru midi etek', 'Altlar', 'Etek', 'Ekru', 'Düz', ['Romantik', 'Klasik'], SMART, NOT_SUMMER, 'Hafif', { collection: 'Kadın' }),
  'sandalet-bantli': piece('Taba bantlı sandalet', 'Ayakkabılar', 'Sandalet', 'Kahve', 'Düz', ['Romantik', 'Minimal'], SMART, ['Yaz'], 'Hafif', { collection: 'Kadın' }),
  'sandalet-kahve': piece('Kahve deri sandalet', 'Ayakkabılar', 'Sandalet', 'Kahve', 'Düz', ['Minimal', 'Sokak stili'], DAILY, ['Yaz'], 'Hafif', { collection: 'Erkek' }),
  'elbise-beyaz': piece('Beyaz yazlık elbise', 'Elbiseler', 'Elbise', 'Beyaz', 'Düz', ['Romantik', 'Minimal'], [...DAILY, 'Davet'], ['Yaz'], 'Hafif', { collection: 'Kadın' }),
  // Colours that carry this season's looks: tobacco, chocolate, butter, cherry, cobalt, washed denim.
  'palto-siyah': piece('Siyah yün palto', 'Dış giyim', 'Palto', 'Siyah', 'Düz', ['Klasik', 'Minimal'], SMART, W, 'Sıcak', { hex: '#2A2A2C' }),
  'palto-lacivert': piece('Lacivert yün palto', 'Dış giyim', 'Palto', 'Lacivert', 'Düz', ['Klasik', 'Minimal'], SMART, W, 'Sıcak', { hex: '#1E273B' }),
  'balikci-siyah': piece('Siyah balıkçı yaka triko', 'Üstler', 'Balıkçı yaka', 'Siyah', 'Düz', ['Minimal', 'Klasik'], SMART, W, 'Sıcak', { hex: '#2B2B2D' }),
  'balikci-tutun': piece('Tütün rengi balıkçı yaka triko', 'Üstler', 'Balıkçı yaka', 'Kahve', 'Düz', ['Klasik', 'Minimal'], WORK, W, 'Sıcak', { hex: '#7A5A41' }),
  'triko-ekru': piece('Ekru örgü triko', 'Üstler', 'Triko', 'Ekru', 'Bol', ['Minimal', 'Klasik'], WORK, NOT_SUMMER, 'Orta'),
  'triko-cizgili': piece('Lacivert çizgili triko', 'Üstler', 'Triko', 'Beyaz', 'Bol', ['Klasik', 'Minimal'], WORK, NOT_SUMMER, 'Orta'),
  'triko-visne': piece('Vişne kırmızısı triko', 'Üstler', 'Triko', 'Kırmızı', 'Bol', ['Klasik', 'Romantik'], WORK, NOT_SUMMER, 'Orta', { hex: '#8C1F2B' }),
  'triko-tereyagi': piece('Tereyağı sarısı triko', 'Üstler', 'Triko', 'Sarı', 'Bol', ['Klasik', 'Minimal'], WORK, NOT_SUMMER, 'Orta', { hex: '#E8DCB6' }),
  'triko-kobalt': piece('Kobalt mavi triko', 'Üstler', 'Triko', 'Mavi', 'Bol', ['Klasik', 'Sokak stili'], WORK, W, 'Orta', { hex: '#2D4B85' }),
  'triko-pudra': piece('Pudra pembe triko', 'Üstler', 'Triko', 'Pembe', 'Bol', ['Romantik', 'Minimal'], WORK, NOT_SUMMER, 'Orta', { hex: '#DDC1C0' }),
  'triko-kiremit': piece('Kiremit triko', 'Üstler', 'Triko', 'Turuncu', 'Bol', ['Klasik', 'Sokak stili'], WORK, W, 'Orta', { hex: '#9A5236' }),
  'deri-kahve': piece('Çikolata kahve deri ceket', 'Dış giyim', 'Deri ceket', 'Kahve', 'Düz', ['Sokak stili', 'Klasik'], DAILY, M, 'Orta', { hex: '#4C3024' }),
  'blazer-gri': piece('Gri blazer', 'Dış giyim', 'Blazer', 'Gri', 'Düz', ['Klasik', 'Minimal'], SMART, M, 'Orta', { hex: '#6C6D70' }),
  'blazer-kahve': piece('Çikolata kahve blazer', 'Dış giyim', 'Blazer', 'Kahve', 'Düz', ['Klasik', 'Minimal'], SMART, M, 'Orta', { hex: '#5C4333' }),
  'gomlek-tereyagi': piece('Tereyağı sarısı gömlek', 'Üstler', 'Gömlek', 'Sarı', 'Bol', ['Minimal', 'Romantik'], WORK, S, 'Hafif', { hex: '#F1E8C6' }),
  'gomlek-cizgili': piece('Mavi çizgili gömlek', 'Üstler', 'Gömlek', 'Mavi', 'Bol', ['Klasik', 'Minimal'], SMART, A, 'Orta', { hex: '#C3D2E2' }),
  'jean-ekru': piece('Ekru jean', 'Altlar', 'Jean', 'Ekru', 'Düz', ['Minimal', 'Klasik'], WORK, A, 'Orta'),
  'jean-indigo': piece('Koyu indigo jean', 'Altlar', 'Jean', 'Lacivert', 'Düz', ['Klasik', 'Sokak stili'], WORK, A, 'Orta', { hex: '#232C40' }),
  'jean-gri': piece('Yıkanmış gri jean', 'Altlar', 'Jean', 'Gri', 'Düz', ['Sokak stili', 'Minimal'], DAILY, A, 'Orta'),
  'loafer-bordo': piece('Bordo loafer', 'Ayakkabılar', 'Loafer', 'Bordo', 'Düz', ['Klasik', 'Minimal'], SMART, A, 'Orta', { hex: '#4B1B23' }),
  // Pictures still to be made; a look waits for them.
  'ceket-suet': piece('Taba gömlek ceket', 'Dış giyim', 'Ceket', 'Kahve', 'Düz', ['Klasik', 'Sokak stili'], WORK, M, 'Orta', { hex: '#8A5F3E' }),
  'canta-suet': piece('Kahve deri çanta', 'Çantalar', 'Omuz çantası', 'Kahve', 'Düz', ['Klasik', 'Minimal', 'Romantik'], SMART, A, 'Orta', { hex: '#5C4333' }),
  'yelek-orgu': piece('Desenli örgü süveter', 'Üstler', 'Yelek', 'Bordo', 'Bol', ['Klasik'], WORK, NOT_SUMMER, 'Orta'),
};

const look = (id: string, wardrobe: Wardrobe, season: Season, title: string, note: string, occasion: Occasion, pieces: string[]): Look => ({ id, wardrobe, season, title, note, occasion, pieces });
export const LOOKS: Look[] = [
  // Men, winter
  look('e-kis-kahve', 'Erkek', 'Kış', 'Kahvenin üç tonu', 'Camel, tütün ve espresso üst üste. Renk tek, kumaş üç: yün, örgü ve süet. Paltoyu açık bırak.', 'Dışarıda', ['palto-camel', 'balikci-tutun', 'pantolon-kahve', 'bot-suet']),
  look('e-kis-kontrast', 'Erkek', 'Kış', 'Siyahın altında ekru', 'Üst tamamen siyah, ekru denim ortayı açıyor. Balıkçı yakayı içeri sok, bel çizgisi görünsün.', 'Dışarıda', ['palto-siyah', 'balikci-siyah', 'jean-ekru', 'chelsea-siyah']),
  look('e-kis-flanel', 'Erkek', 'Kış', 'Griye bordo', 'Bordo trikonun altından beyaz yaka çıkıyor, aynı bordo loaferda tekrar ediyor.', 'İş', ['palto-antrasit', 'triko-bordo', 'gomlek-beyaz', 'pantolon-gri', 'loafer-bordo']),
  look('e-kis-lacivert', 'Erkek', 'Kış', 'Lacivert palto, çizgili yaka', 'Gri triko ve gri jean aynı tonda; çizgili gömleğin yakası ile manşeti dışarıda kalsın.', 'Dışarıda', ['palto-lacivert', 'triko-gri', 'gomlek-cizgili', 'jean-gri', 'loafer-bordo']),
  look('e-kis-sokak', 'Erkek', 'Kış', 'Kapüşon ve süet', 'Mont ile kapüşonlu spor, pantolon pileli. Süet bot spor havayı şehre çekiyor.', 'Günlük', ['mont-siyah', 'kapsonlu-gri', 'pantolon-kahve', 'bot-suet']),
  // Men, spring
  look('e-ilk-omuz', 'Erkek', 'İlkbahar', 'Omuzda tereyağı', 'Trikoyu giyme, omzuna at. Çizgili gömlek ve ekru denim, lacivert blazerı ofisten çıkarıyor.', 'İş', ['blazer-lacivert', 'gomlek-cizgili', 'triko-tereyagi', 'jean-ekru', 'loafer-kahve']),
  look('e-ilk-takim', 'Erkek', 'İlkbahar', 'Takım, ama rahat', 'Blazer ve pileli pantolon aynı gri. Kravat yerine tişört, klasik ayakkabı yerine sneaker.', 'Dışarıda', ['blazer-gri', 'tisort-beyaz', 'pantolon-gri', 'sneaker-bej']),
  look('e-ilk-denim', 'Erkek', 'İlkbahar', 'Mavi ile çikolata', 'Denim ceket, çizgili triko ve kahve pileli pantolon. Paçayı bir kat kıvır, bordo loafer görünsün.', 'Günlük', ['ceket-denim', 'triko-cizgili', 'pantolon-kahve', 'loafer-bordo']),
  look('e-ilk-koyu', 'Erkek', 'İlkbahar', 'Yıkanmış gri, düz siyah', 'Blazer resmî, yıkanmış jean değil. Siyah tişört ve siyah deri sneaker ikisini bağlıyor.', 'Dışarıda', ['blazer-gri', 'tisort-siyah', 'jean-gri', 'sneaker-siyah']),
  look('e-ilk-suet', 'Erkek', 'İlkbahar', 'Taba ve açık mavi', 'Taba ceket, açık mavi gömleğin yanında ısınıyor. Gömleğin bir ucunu dışarıda bırak.', 'Günlük', ['ceket-suet', 'gomlek-mavi', 'jean-ekru', 'loafer-kahve']),
  look('e-ilk-haki', 'Erkek', 'İlkbahar', 'Zeytin ve haki', 'Zeytin triko ile haki koşu ayakkabısı aynı aileden. Denim ceket ve ekru jean ikisinin arasını açıyor.', 'Günlük', ['ceket-denim', 'triko-zeytin', 'jean-ekru', 'kosu-bej']),
  // Men, summer
  look('e-yaz-acik', 'Erkek', 'Yaz', 'Önü açık gömlek', 'Açık mavi gömlek ceket gibi, içinde beyaz tişört. Ekru pileli pantolon bol insin.', 'Dışarıda', ['gomlek-mavi', 'tisort-beyaz', 'pantolon-ekru', 'loafer-kahve']),
  look('e-yaz-tereyagi', 'Erkek', 'Yaz', 'Tereyağı ve çikolata', 'Açık sarı gömlek koyu kahveyle yumuşuyor. Kolları iki kat kıvır, gömleğin önü açık.', 'Dışarıda', ['gomlek-tereyagi', 'tisort-beyaz', 'pantolon-kahve', 'loafer-bordo']),
  look('e-yaz-cizgi', 'Erkek', 'Yaz', 'Çizgi ve ekru denim', 'Çizgili gömleği tişörtün üstüne aç. Gri retro sneaker şıklığı kırıyor.', 'Günlük', ['gomlek-cizgili', 'tisort-beyaz', 'jean-ekru', 'retro-gri']),
  look('e-yaz-polo', 'Erkek', 'Yaz', 'İnce örgü, pileli pantolon', 'Kısa kollu ince triko ve pileli pantolon, akşam yemeğinde gömleğin yerini tutuyor. Trikoyu içeri sok.', 'Dışarıda', ['polo-ekru', 'pantolon-kahve', 'loafer-kahve', 'canta-suet']),
  look('e-yaz-terlik', 'Erkek', 'Yaz', 'Çizgi ve deri sandalet', 'Çizgili gömlek önü açık, kolları sıvalı. Kahve pantolon ile düz deri sandalet aynı tonda bitiyor.', 'Günlük', ['gomlek-cizgili', 'tisort-beyaz', 'pantolon-kahve', 'sandalet-kahve']),
  // Men, autumn
  look('e-son-deri', 'Erkek', 'Sonbahar', 'Çikolata deri, koyu denim', 'Siyah deri yerine kahve. Ekru örgü ortayı aydınlatıyor, süet bot rengi aşağı taşıyor.', 'Dışarıda', ['deri-kahve', 'triko-ekru', 'jean-indigo', 'bot-suet']),
  look('e-son-kiremit', 'Erkek', 'Sonbahar', 'Kiremit ve ekru', 'Kiremit triko mavi denimin karşısında parlıyor. Ekru jean ve koyu kahve bot sakinleştiriyor.', 'Günlük', ['ceket-denim', 'triko-kiremit', 'jean-ekru', 'bot-trekking']),
  look('e-son-kampus', 'Erkek', 'Sonbahar', 'Kampüs katmanı', 'Kahve blazer, zeytin triko, açık mavi yaka. Üç katman ince, omuzda yığılma yok.', 'İş', ['blazer-kahve', 'triko-zeytin', 'gomlek-mavi', 'chino-bej', 'loafer-kahve']),
  look('e-son-gece', 'Erkek', 'Sonbahar', 'Siyah doku', 'Deri, örgü ve postal siyah; yıkanmış gri jean araya hava veriyor.', 'Dışarıda', ['ceket-deri', 'balikci-siyah', 'jean-gri', 'postal-siyah']),
  look('e-son-suveter', 'Erkek', 'Sonbahar', 'Süveter günü', 'Desenli süveter beyaz gömleğin üstünde. Koyu denim ve kahve loafer kolej havasını bugüne getiriyor.', 'Günlük', ['yelek-orgu', 'gomlek-beyaz', 'jean-indigo', 'loafer-kahve']),
  // Women, winter
  look('k-kis-visne', 'Kadın', 'Kış', 'Vişne ve camel', 'Tek canlı parça triko. Bordo loafer kırmızıyı koyultup aşağıda tekrar ediyor.', 'Dışarıda', ['palto-camel', 'triko-visne', 'pantolon-kahve', 'loafer-bordo']),
  look('k-kis-tereyagi', 'Kadın', 'Kış', 'Lacivert altında tereyağı', 'Açık sarı triko ve açık denim koyu paltonun içinde ışık gibi. Çizgili yaka dışarıda.', 'Günlük', ['palto-lacivert', 'triko-tereyagi', 'gomlek-cizgili', 'jean-acik', 'bot-kalin']),
  look('k-kis-pudra', 'Kadın', 'Kış', 'Griye pudra', 'Antrasit palto ve pileli pantolon sert, pudra triko yumuşak. Beyaz yaka araya giriyor.', 'İş', ['palto-antrasit', 'triko-pudra', 'gomlek-beyaz', 'pantolon-gri', 'loafer-bordo']),
  look('k-kis-saten', 'Kadın', 'Kış', 'Siyah yün, ekru etek', 'Siyahın ortasında ekru etek ışık gibi. Balıkçı yakayı eteğin içine sok, çizme etek ucunun altında kaybolsun.', 'Davet', ['palto-siyah', 'balikci-siyah', 'etek-saten', 'cizme-kahve', 'canta-suet']),
  look('k-kis-orgu', 'Kadın', 'Kış', 'Açık örgü, ekru denim', 'Uzun kazak ve ekru jean aynı tonda; siyah mont çerçeve oluyor.', 'Günlük', ['mont-siyah', 'kazak-orgu', 'jean-ekru', 'bot-trekking']),
  // Women, spring
  look('k-ilk-blazer', 'Kadın', 'İlkbahar', 'Gri blazer, sarı triko', 'Erkek kesim blazer, tereyağı triko ve ekru denim. Beyaz yakayı trikonun üstüne çıkar.', 'İş', ['blazer-gri', 'triko-tereyagi', 'gomlek-beyaz', 'jean-ekru', 'loafer-bordo']),
  look('k-ilk-denizci', 'Kadın', 'İlkbahar', 'Çizgili triko, lacivert blazer', 'Çizgi, ekru denim ve siyah loafer. Blazerın kollarını sıva, çizgili manşet görünsün.', 'Dışarıda', ['blazer-lacivert', 'triko-cizgili', 'jean-ekru', 'loafer-siyah']),
  look('k-ilk-pudra', 'Kadın', 'İlkbahar', 'Pudra, çizgi, bordo', 'Çizgili gömlek trikonun altından taşıyor. Bordo loafer pembeyi tatlılıktan kurtarıyor.', 'Günlük', ['triko-pudra', 'gomlek-cizgili', 'pantolon-ekru', 'loafer-bordo']),
  look('k-ilk-trenc', 'Kadın', 'İlkbahar', 'Trençkot ve bir tutam kırmızı', 'Trikoyu omzuna bağla. Trençkot ve açık denim sakin, bütün iş kırmızıda.', 'Dışarıda', ['trenckot-bej', 'gomlek-cizgili', 'triko-visne', 'jean-acik', 'retro-gri']),
  // Women, summer
  look('k-yaz-tereyagi', 'Kadın', 'Yaz', 'Sarı gömlek, açık denim', 'Tereyağı ve açık mavi. Gömleğin önü açık, tişört içeride, kollar sıvalı.', 'Günlük', ['gomlek-tereyagi', 'tisort-beyaz', 'jean-acik', 'loafer-kahve']),
  look('k-yaz-cizgi', 'Kadın', 'Yaz', 'Çizgili gömlek, bol ekru', 'Gömleği bol pantolonun beline yarım sok. Topuğu bej olan beyaz sneaker ekruyu yakalıyor.', 'Dışarıda', ['gomlek-cizgili', 'tisort-beyaz', 'pantolon-ekru', 'sneaker-bej']),
  look('k-yaz-mavi', 'Kadın', 'Yaz', 'Açık mavi ve çikolata', 'Gömlek ceket gibi açık. Koyu kahve pantolon yaz mavisini ağırlaştırmadan topluyor.', 'Dışarıda', ['gomlek-mavi', 'tisort-beyaz', 'pantolon-kahve', 'loafer-bordo']),
  look('k-yaz-elbise', 'Kadın', 'Yaz', 'Beyaz elbise, açık mavi gömlek', 'Gömleği elbisenin üstüne aç, uçlarını belde bağla. Taba sandalet ve kahve çanta aynı aileden.', 'Dışarıda', ['elbise-beyaz', 'gomlek-mavi', 'sandalet-bantli', 'canta-suet']),
  // Women, autumn
  look('k-son-deri', 'Kadın', 'Sonbahar', 'Çikolata deri, ekru yaka', 'Kısa deri ceket, ince balıkçı yaka, koyu denim. Loafer bordo, kahveden bir ton canlı.', 'Dışarıda', ['deri-kahve', 'balikci-ekru', 'jean-indigo', 'loafer-bordo']),
  look('k-son-kobalt', 'Kadın', 'Sonbahar', 'Kobalt ve çikolata', 'Kahve blazerın içinden kobalt çıkıyor. Ekru jean ve kahve bot gerisini sakin tutuyor.', 'İş', ['blazer-kahve', 'triko-kobalt', 'jean-ekru', 'bot-kahve']),
  look('k-son-sert', 'Kadın', 'Sonbahar', 'Deri ve pudra', 'Siyah deri ile kalın taban sert, pudra triko yumuşak. Beyaz gömlek ucu alttan görünsün.', 'Dışarıda', ['ceket-deri', 'triko-pudra', 'gomlek-beyaz', 'jean-gri', 'bot-kalin']),
  look('k-son-etek', 'Kadın', 'Sonbahar', 'Çizgi, taba, ekru', 'Çizgili trikonun ucunu eteğin beline sok. Taba ceket ile kahve çizme eteği iki yandan ısıtıyor.', 'Dışarıda', ['ceket-suet', 'triko-cizgili', 'etek-saten', 'cizme-kahve']),
  look('k-son-elbise', 'Kadın', 'Sonbahar', 'Örgü elbise, deri ceket', 'Kahve üstüne kahve: örgü ve deri. Ceket kısa, elbise uzun; oran buradan geliyor.', 'Dışarıda', ['deri-kahve', 'elbise-triko', 'cizme-kahve', 'canta-suet']),
];

const pieceId = (art: string) => `kapsul-${art}`;
export function garmentOf(art: string): Garment {
  const { hex, ...found } = PIECES[art];
  return { ...found, id: pieceId(art), art, color: hex ?? COLORS.find(entry => entry.name === found.colorName)!.hex };
}
/** Only complete looks are shown: a piece without a product picture would fall back to a drawing. */
export const looksFor = (wardrobe: Wardrobe, season: Season, hasPicture: (art: string) => boolean) =>
  LOOKS.filter(entry => entry.wardrobe === wardrobe && entry.season === season && entry.pieces.every(hasPicture));

/** The look as an ordinary outfit, so saving, planning a day and marking it worn work as usual. */
export function outfitOf(entry: Look): Outfit {
  const itemIds = entry.pieces.map(pieceId);
  return { id: outfitId(itemIds, entry.occasion), itemIds, occasion: entry.occasion, title: entry.title, reason: entry.note };
}
export const missingPieces = (data: AppData, entry: Look) => entry.pieces.filter(art => !data.items.some(item => item.id === pieceId(art)));
/** Adds what is not in the wardrobe yet. Pieces that are already there keep the person's own edits. */
export const addLook = (data: AppData, entry: Look): AppData => ({ ...data, onboarded: true, items: [...data.items, ...missingPieces(data, entry).map(art => ({ ...garmentOf(art), addedAt: turkeyDate() }))] });

export const seasonOf = (date: Date): Season => (['Kış', 'İlkbahar', 'Yaz', 'Sonbahar'] as const)[Math.floor(((date.getMonth() + 1) % 12) / 3)];
export const wardrobeOf = (data: AppData): Wardrobe => {
  const chosen = data.profile?.collections ?? [];
  return chosen.includes('Kadın') && !chosen.includes('Erkek') || !chosen.length && data.profile?.gender === 'Kadın' ? 'Kadın' : 'Erkek';
};
