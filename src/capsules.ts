import { AppData, Category, COLORS, Fit, Garment, Occasion, Outfit, outfitId, Style } from './domain';

export const SEASONS = ['Kış', 'İlkbahar', 'Yaz', 'Sonbahar'] as const;
export type Season = typeof SEASONS[number];
export const WARDROBES = ['Erkek', 'Kadın'] as const;
export type Wardrobe = typeof WARDROBES[number];
/** `pieces` are picture names from starters.ts, from the outer layer to the shoes. */
export type Look = { id: string; wardrobe: Wardrobe; season: Season; title: string; note: string; occasion: Occasion; pieces: string[] };

type Piece = Omit<Garment, 'id' | 'color' | 'art'>;
const W: Season[] = ['Kış', 'Sonbahar'], M: Season[] = ['İlkbahar', 'Sonbahar'], S: Season[] = ['Yaz', 'İlkbahar'], A: Season[] = [...SEASONS];
const DAILY: Occasion[] = ['Günlük', 'Dışarıda'], WORK: Occasion[] = ['Günlük', 'İş', 'Dışarıda'], SMART: Occasion[] = ['Günlük', 'İş', 'Dışarıda', 'Davet'];
const piece = (name: string, category: Category, subtype: string, colorName: string, fit: Fit, styles: Style[], occasions: Occasion[], seasons: Season[], warmth: Garment['warmth'], collection = 'Unisex', rainReady?: boolean): Piece =>
  ({ name, category, subtype, colorName, fit, styles, occasions, seasons, warmth, collection, ...(rainReady ? { rainReady } : {}) });

export const PIECES: Record<string, Piece> = {
  // Pictures shared with the sample wardrobe.
  'tisort-beyaz': piece('Beyaz tişört', 'Üstler', 'Tişört', 'Beyaz', 'Düz', ['Minimal', 'Sokak stili'], DAILY, A, 'Hafif'),
  'tisort-siyah': piece('Siyah tişört', 'Üstler', 'Tişört', 'Siyah', 'Düz', ['Minimal', 'Sokak stili'], DAILY, A, 'Hafif'),
  'pantolon-siyah': piece('Siyah pantolon', 'Altlar', 'Pantolon', 'Siyah', 'Düz', ['Klasik', 'Minimal'], SMART, A, 'Orta'),
  'jean-mavi': piece('Mavi jean', 'Altlar', 'Jean', 'Mavi', 'Düz', ['Minimal', 'Sokak stili'], DAILY, A, 'Orta'),
  'ceket-denim': piece('Denim ceket', 'Dış giyim', 'Denim ceket', 'Mavi', 'Düz', ['Sokak stili', 'Minimal'], DAILY, M, 'Orta'),
  'ceket-deri': piece('Siyah deri ceket', 'Dış giyim', 'Deri ceket', 'Siyah', 'Düz', ['Sokak stili', 'Klasik'], DAILY, M, 'Orta'),
  'loafer-siyah': piece('Siyah loafer', 'Ayakkabılar', 'Loafer', 'Siyah', 'Düz', ['Klasik', 'Minimal'], SMART, M, 'Orta'),
  'klasik-siyah': piece('Siyah bağcıklı ayakkabı', 'Ayakkabılar', 'Klasik ayakkabı', 'Siyah', 'Düz', ['Klasik'], SMART, W, 'Orta'),
  'chelsea-siyah': piece('Siyah chelsea bot', 'Ayakkabılar', 'Chelsea bot', 'Siyah', 'Düz', ['Klasik', 'Minimal'], SMART, W, 'Sıcak', 'Unisex', true),
  'sneaker-beyaz': piece('Beyaz sneaker', 'Ayakkabılar', 'Sneaker', 'Beyaz', 'Düz', ['Minimal', 'Sokak stili', 'Sportif'], DAILY, A, 'Hafif'),
  'bez-siyah': piece('Siyah bez ayakkabı', 'Ayakkabılar', 'Sneaker', 'Siyah', 'Düz', ['Sokak stili', 'Minimal'], DAILY, S, 'Hafif'),
  'blazer-lacivert': piece('Lacivert blazer', 'Dış giyim', 'Blazer', 'Lacivert', 'Düz', ['Klasik', 'Minimal'], SMART, M, 'Orta'),
  'gomlek-beyaz': piece('Beyaz gömlek', 'Üstler', 'Gömlek', 'Beyaz', 'Düz', ['Klasik', 'Minimal'], SMART, A, 'Orta'),
  'triko-gri': piece('Gri triko', 'Üstler', 'Triko', 'Gri', 'Bol', ['Minimal', 'Klasik', 'Romantik'], WORK, W, 'Sıcak'),
  // Shoes the owner asked for; the pictures are our own and carry no brand's design marks.
  'retro-gri': piece('Gri çizgili retro sneaker', 'Ayakkabılar', 'Retro sneaker', 'Gri', 'Düz', ['Sokak stili', 'Minimal'], DAILY, [...M, 'Yaz'], 'Orta'),
  'postal-siyah': piece('Siyah deri postal', 'Ayakkabılar', 'Postal', 'Siyah', 'Düz', ['Sokak stili', 'Klasik'], DAILY, W, 'Sıcak', 'Unisex', true),
  'kosu-bej': piece('Bej örgü koşu ayakkabısı', 'Ayakkabılar', 'Koşu ayakkabısı', 'Ekru', 'Düz', ['Sportif', 'Sokak stili'], [...DAILY, 'Spor'], S, 'Hafif'),
  'loafer-kahve': piece('Kahve kalın tabanlı loafer', 'Ayakkabılar', 'Loafer', 'Kahve', 'Düz', ['Klasik', 'Minimal'], SMART, M, 'Orta'),
  'sneaker-siyah': piece('Siyah deri sneaker', 'Ayakkabılar', 'Sneaker', 'Siyah', 'Düz', ['Minimal', 'Sokak stili'], WORK, A, 'Orta'),
  'sneaker-bej': piece('Beyaz ve bej deri sneaker', 'Ayakkabılar', 'Sneaker', 'Beyaz', 'Düz', ['Minimal', 'Sportif'], DAILY, A, 'Orta'),
  'bot-suet': piece('Kahve süet işçi botu', 'Ayakkabılar', 'Bot', 'Kahve', 'Düz', ['Sokak stili', 'Klasik'], DAILY, W, 'Sıcak'),
  'bot-trekking': piece('Koyu kahve deri trekking botu', 'Ayakkabılar', 'Trekking botu', 'Kahve', 'Düz', ['Sportif', 'Sokak stili'], DAILY, W, 'Sıcak'),
  'bot-kalin': piece('Siyah kalın tabanlı bot', 'Ayakkabılar', 'Bot', 'Siyah', 'Düz', ['Minimal', 'Sokak stili'], SMART, W, 'Sıcak', 'Unisex', true),
  // Pictures made for the capsules.
  'palto-antrasit': piece('Antrasit yün palto', 'Dış giyim', 'Palto', 'Gri', 'Düz', ['Klasik', 'Minimal'], SMART, ['Kış'], 'Sıcak'),
  'mont-siyah': piece('Siyah şişme mont', 'Dış giyim', 'Şişme mont', 'Siyah', 'Bol', ['Sokak stili', 'Sportif'], DAILY, ['Kış'], 'Sıcak', 'Unisex', true),
  'balikci-ekru': piece('Ekru balıkçı yaka triko', 'Üstler', 'Balıkçı yaka', 'Ekru', 'Düz', ['Klasik', 'Minimal'], WORK, W, 'Sıcak'),
  'kapsonlu-gri': piece('Gri kapüşonlu sweatshirt', 'Üstler', 'Kapüşonlu', 'Gri', 'Bol', ['Sokak stili', 'Sportif'], DAILY, W, 'Orta'),
  'triko-zeytin': piece('Zeytin yeşili triko', 'Üstler', 'Triko', 'Yeşil', 'Düz', ['Minimal', 'Klasik'], WORK, W, 'Orta'),
  'triko-bordo': piece('Bordo triko', 'Üstler', 'Triko', 'Bordo', 'Bol', ['Klasik', 'Romantik'], WORK, W, 'Orta'),
  'pantolon-kahve': piece('Kahve pileli pantolon', 'Altlar', 'Pantolon', 'Kahve', 'Bol', ['Klasik', 'Minimal'], WORK, [...W, 'İlkbahar'], 'Orta'),
  'pantolon-gri': piece('Antrasit pileli pantolon', 'Altlar', 'Pantolon', 'Gri', 'Bol', ['Klasik', 'Minimal'], SMART, W, 'Orta', 'Erkek'),
  'bot-kahve': piece('Kahve chelsea bot', 'Ayakkabılar', 'Chelsea bot', 'Kahve', 'Düz', ['Sokak stili', 'Klasik'], WORK, W, 'Sıcak'),
  'ceket-bej': piece('Bej kısa ceket', 'Dış giyim', 'Ceket', 'Ekru', 'Düz', ['Minimal', 'Klasik'], WORK, M, 'Orta', 'Erkek'),
  'tisort-cizgili': piece('Çizgili uzun kollu tişört', 'Üstler', 'Tişört', 'Lacivert', 'Düz', ['Minimal', 'Klasik'], DAILY, M, 'Hafif'),
  'polo-ekru': piece('Ekru triko polo', 'Üstler', 'Polo', 'Ekru', 'Düz', ['Klasik', 'Minimal'], WORK, S, 'Hafif', 'Erkek'),
  'chino-bej': piece('Bej chino pantolon', 'Altlar', 'Pantolon', 'Ekru', 'Düz', ['Klasik', 'Minimal'], WORK, M, 'Orta', 'Erkek'),
  'sort-bej': piece('Bej şort', 'Altlar', 'Şort', 'Ekru', 'Düz', ['Minimal', 'Sokak stili'], DAILY, ['Yaz'], 'Hafif', 'Erkek'),
  'sort-haki': piece('Haki şort', 'Altlar', 'Şort', 'Yeşil', 'Bol', ['Sokak stili', 'Sportif'], DAILY, ['Yaz'], 'Hafif', 'Erkek'),
  'sandalet-kahve': piece('Kahve deri sandalet', 'Ayakkabılar', 'Sandalet', 'Kahve', 'Düz', ['Minimal', 'Sokak stili'], DAILY, ['Yaz'], 'Hafif', 'Erkek'),
  'gomlek-mavi': piece('Açık mavi gömlek', 'Üstler', 'Gömlek', 'Mavi', 'Bol', ['Minimal', 'Klasik'], WORK, S, 'Hafif'),
  'pantolon-ekru': piece('Ekru pantolon', 'Altlar', 'Pantolon', 'Ekru', 'Bol', ['Minimal', 'Romantik'], WORK, S, 'Hafif'),
  'kosu-gri': piece('Gri koşu ayakkabısı', 'Ayakkabılar', 'Koşu ayakkabısı', 'Gri', 'Düz', ['Sportif', 'Sokak stili'], [...DAILY, 'Spor'], A, 'Hafif'),
  'palto-camel': piece('Camel yün palto', 'Dış giyim', 'Palto', 'Kahve', 'Düz', ['Klasik', 'Romantik'], SMART, W, 'Sıcak', 'Kadın'),
  'kazak-orgu': piece('Ekru saç örgülü kazak', 'Üstler', 'Triko', 'Ekru', 'Bol', ['Minimal', 'Romantik'], DAILY, W, 'Sıcak', 'Kadın'),
  'jean-acik': piece('Açık mavi jean', 'Altlar', 'Jean', 'Mavi', 'Düz', ['Sokak stili', 'Minimal'], DAILY, A, 'Orta'),
  'cizme-kahve': piece('Kahve deri çizme', 'Ayakkabılar', 'Çizme', 'Kahve', 'Düz', ['Klasik', 'Romantik'], SMART, W, 'Sıcak', 'Kadın', true),
  'bot-topuklu': piece('Siyah topuklu bot', 'Ayakkabılar', 'Bot', 'Siyah', 'Düz', ['Klasik', 'Sokak stili'], SMART, W, 'Orta', 'Kadın', true),
  'elbise-triko': piece('Kahve triko elbise', 'Elbiseler', 'Elbise', 'Kahve', 'Düz', ['Klasik', 'Romantik'], SMART, W, 'Sıcak', 'Kadın'),
  'trenckot-bej': piece('Bej trençkot', 'Dış giyim', 'Trençkot', 'Ekru', 'Düz', ['Klasik', 'Minimal'], SMART, M, 'Orta', 'Kadın', true),
  'hirka-pembe': piece('Pudra pembe hırka', 'Üstler', 'Hırka', 'Pembe', 'Düz', ['Romantik', 'Klasik'], WORK, M, 'Orta', 'Kadın'),
  'etek-saten': piece('Ekru saten midi etek', 'Altlar', 'Etek', 'Ekru', 'Düz', ['Romantik', 'Klasik'], SMART, M, 'Hafif', 'Kadın'),
  'atlet-beyaz': piece('Beyaz fitilli atlet', 'Üstler', 'Atlet', 'Beyaz', 'Dar', ['Minimal', 'Sokak stili'], DAILY, S, 'Hafif', 'Kadın'),
  'sort-denim': piece('Açık mavi denim şort', 'Altlar', 'Şort', 'Mavi', 'Düz', ['Sokak stili', 'Minimal'], DAILY, ['Yaz'], 'Hafif', 'Kadın'),
  'sandalet-bantli': piece('Taba bantlı sandalet', 'Ayakkabılar', 'Sandalet', 'Kahve', 'Düz', ['Romantik', 'Minimal'], SMART, ['Yaz'], 'Hafif', 'Kadın'),
  'elbise-beyaz': piece('Beyaz keten elbise', 'Elbiseler', 'Elbise', 'Beyaz', 'Bol', ['Romantik', 'Minimal'], [...DAILY, 'Davet'], ['Yaz'], 'Hafif', 'Kadın'),
};

const look = (id: string, wardrobe: Wardrobe, season: Season, title: string, note: string, occasion: Occasion, pieces: string[]): Look => ({ id, wardrobe, season, title, note, occasion, pieces });
export const LOOKS: Look[] = [
  look('e-kis-1', 'Erkek', 'Kış', 'Şehirde soğuk gün', 'Uzun yün palto, balıkçı yakayla sıcak ve derli toplu durur.', 'İş', ['palto-antrasit', 'balikci-ekru', 'pantolon-siyah', 'chelsea-siyah']),
  look('e-kis-2', 'Erkek', 'Kış', 'Hafta sonu rahatlığı', 'Şişme montun hacmini düz jean dengeler.', 'Günlük', ['mont-siyah', 'kapsonlu-gri', 'jean-mavi', 'sneaker-beyaz']),
  look('e-kis-3', 'Erkek', 'Kış', 'Toprak tonları', 'Zeytin yeşili ve kahve, koyu paltonun altında öne çıkar.', 'Dışarıda', ['palto-antrasit', 'triko-zeytin', 'pantolon-kahve', 'bot-kahve']),
  look('e-ilk-1', 'Erkek', 'İlkbahar', 'Çizgili klasik', 'İnce bej ceket, serin sabahlar için yeter.', 'Günlük', ['ceket-bej', 'tisort-cizgili', 'jean-mavi', 'sneaker-beyaz']),
  look('e-ilk-2', 'Erkek', 'İlkbahar', 'Ofisten akşama', 'Triko polo gömlekten rahat, tişörtten özenli.', 'İş', ['polo-ekru', 'pantolon-kahve', 'loafer-siyah']),
  look('e-ilk-3', 'Erkek', 'İlkbahar', 'Denim katmanı', 'Siyah ve bejin arasına denim ceket girer.', 'Dışarıda', ['ceket-denim', 'tisort-siyah', 'chino-bej', 'bez-siyah']),
  look('e-yaz-1', 'Erkek', 'Yaz', 'Sade yaz', 'Beyaz ve bej, sıcak günün en kolay ikilisi.', 'Günlük', ['tisort-beyaz', 'sort-bej', 'sandalet-kahve']),
  look('e-yaz-2', 'Erkek', 'Yaz', 'Yaz akşamı', 'Açık mavi ve ekru, akşam yemeğine de uyar.', 'Dışarıda', ['gomlek-mavi', 'pantolon-ekru', 'sneaker-beyaz']),
  look('e-yaz-3', 'Erkek', 'Yaz', 'Şehirde hareketli gün', 'Haki şort ve rahat ayakkabı uzun yürüyüşler için.', 'Günlük', ['tisort-siyah', 'sort-haki', 'kosu-gri']),
  look('e-son-1', 'Erkek', 'Sonbahar', 'Bordo ve antrasit', 'Tek canlı renk trikoda, gerisi sakin.', 'İş', ['triko-bordo', 'pantolon-gri', 'klasik-siyah']),
  look('e-son-2', 'Erkek', 'Sonbahar', 'Deri ve kapüşon', 'Deri ceketin sertliğini gri sweatshirt yumuşatır.', 'Dışarıda', ['ceket-deri', 'kapsonlu-gri', 'jean-mavi', 'chelsea-siyah']),
  look('e-son-3', 'Erkek', 'Sonbahar', 'Yaprak tonları', 'Zeytin, bej ve kahve birbirine yakın tonlar.', 'Günlük', ['triko-zeytin', 'chino-bej', 'bot-kahve']),
  look('k-kis-1', 'Kadın', 'Kış', 'Camel palto günü', 'Açık renk triko ve jean, paltoyu günlük hâle getirir.', 'Dışarıda', ['palto-camel', 'balikci-ekru', 'jean-acik', 'cizme-kahve']),
  look('k-kis-2', 'Kadın', 'Kış', 'Karda sıcacık', 'Örgü kazak ve şişme mont, en soğuk gün için.', 'Günlük', ['mont-siyah', 'kazak-orgu', 'pantolon-siyah', 'bot-topuklu']),
  look('k-kis-3', 'Kadın', 'Kış', 'Triko elbise', 'Elbise ve çizme aynı tonda, bütün olarak uzun durur.', 'İş', ['palto-antrasit', 'elbise-triko', 'cizme-kahve']),
  look('k-ilk-1', 'Kadın', 'İlkbahar', 'Trençkot klasiği', 'Yağmur ihtimali olan günler için hazır.', 'Günlük', ['trenckot-bej', 'tisort-beyaz', 'jean-acik', 'sneaker-beyaz']),
  look('k-ilk-2', 'Kadın', 'İlkbahar', 'Mavi ve ekru', 'İki açık ton bir arada, ferah bir çizgi.', 'Dışarıda', ['gomlek-mavi', 'pantolon-ekru', 'sneaker-beyaz']),
  look('k-ilk-3', 'Kadın', 'İlkbahar', 'Pudra ve saten', 'Saten eteğin parlaklığını yumuşak hırka dengeler.', 'İş', ['hirka-pembe', 'etek-saten', 'loafer-siyah']),
  look('k-yaz-1', 'Kadın', 'Yaz', 'Sahil yürüyüşü', 'Beyaz atlet ve ekru pantolon, sıcakta ferah durur.', 'Dışarıda', ['atlet-beyaz', 'pantolon-ekru', 'sandalet-bantli']),
  look('k-yaz-2', 'Kadın', 'Yaz', 'Denim şort', 'Üç parça, düşünmeden giyilecek bir yaz kombini.', 'Günlük', ['atlet-beyaz', 'sort-denim', 'sneaker-beyaz']),
  look('k-yaz-3', 'Kadın', 'Yaz', 'Beyaz elbise', 'Tek parça elbise ve taba sandalet yeter.', 'Davet', ['elbise-beyaz', 'sandalet-bantli']),
  look('k-son-1', 'Kadın', 'Sonbahar', 'Bordo ve saten', 'Kalın triko, ince eteği sonbahara taşır.', 'İş', ['triko-bordo', 'etek-saten', 'cizme-kahve']),
  look('k-son-2', 'Kadın', 'Sonbahar', 'Örgü ve pile', 'Ekru örgü, kahve pantolonla ısınır.', 'Günlük', ['kazak-orgu', 'pantolon-kahve', 'bot-topuklu']),
  look('k-son-3', 'Kadın', 'Sonbahar', 'Deri ceket', 'Balıkçı yaka ve jean, deri ceketle akşama hazır.', 'Dışarıda', ['ceket-deri', 'balikci-ekru', 'jean-mavi', 'bot-topuklu']),
  look('e-ilk-4', 'Erkek', 'İlkbahar', 'Bej ve siyah, spor taban', 'Koşu ayakkabısı chinoyu hafifletir, gerisi sade kalır.', 'Günlük', ['tisort-siyah', 'chino-bej', 'kosu-bej']),
  look('e-ilk-5', 'Erkek', 'İlkbahar', 'Kampüs klasiği', 'Oxford çizgisi: blazer, gömlek ve chino; kalın taban onu bugüne taşır.', 'İş', ['blazer-lacivert', 'gomlek-mavi', 'chino-bej', 'loafer-kahve']),
  look('e-ilk-6', 'Erkek', 'İlkbahar', 'Siyah taban', 'Kumaş pantolon ile siyah sneaker tek çizgi olur, denim ceket üstte ayrılır.', 'Dışarıda', ['ceket-denim', 'tisort-beyaz', 'pantolon-siyah', 'sneaker-siyah']),
  look('e-son-4', 'Erkek', 'Sonbahar', 'Gri üstüne gri', 'Çizgili retro sneaker, gri trikoyla aynı tonda durur.', 'Günlük', ['triko-gri', 'pantolon-siyah', 'retro-gri']),
  look('e-son-5', 'Erkek', 'Sonbahar', 'Deri ve postal', 'Deri ceketin altında örgü ve kumaş pantolon; ağırlığı postal verir.', 'Dışarıda', ['ceket-deri', 'triko-gri', 'pantolon-gri', 'postal-siyah']),
  look('e-son-6', 'Erkek', 'Sonbahar', 'Atölye', 'Düz jean ve süet işçi botu, bordo trikoyla sıcak durur.', 'Günlük', ['triko-bordo', 'jean-mavi', 'bot-suet']),
  look('e-son-7', 'Erkek', 'Sonbahar', 'Dağdan şehre', 'Trekking botu, pileli pantolon ve zeytin trikoyla şehre iner.', 'Günlük', ['triko-zeytin', 'pantolon-kahve', 'bot-trekking']),
  look('k-ilk-4', 'Kadın', 'İlkbahar', 'Beyaz gömlek, açık jean', 'Bej ayrıntılı sneaker, en sade ikiliyi tamamlar.', 'Günlük', ['gomlek-beyaz', 'jean-acik', 'sneaker-bej']),
  look('k-son-4', 'Kadın', 'Sonbahar', 'Kalın taban', 'Kalın tabanlı bot ince pantolonu yere bastırır, deri ceket üstte toplar.', 'Dışarıda', ['ceket-deri', 'triko-gri', 'pantolon-siyah', 'bot-kalin']),
];

const pieceId = (art: string) => `kapsul-${art}`;
export function garmentOf(art: string): Garment {
  const found = PIECES[art];
  return { ...found, id: pieceId(art), art, color: COLORS.find(entry => entry.name === found.colorName)!.hex };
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
export const addLook = (data: AppData, entry: Look): AppData => ({ ...data, onboarded: true, items: [...data.items, ...missingPieces(data, entry).map(garmentOf)] });

export const seasonOf = (date: Date): Season => (['Kış', 'İlkbahar', 'Yaz', 'Sonbahar'] as const)[Math.floor(((date.getMonth() + 1) % 12) / 3)];
export const wardrobeOf = (data: AppData): Wardrobe => {
  const chosen = data.profile?.collections ?? [];
  return chosen.includes('Kadın') && !chosen.includes('Erkek') || !chosen.length && data.profile?.gender === 'Kadın' ? 'Kadın' : 'Erkek';
};
