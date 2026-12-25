import type { Occasion, Style } from './domain';

// The style library: what each look is made of, in our own words. Sources and how it was put together: docs/stylist.md.
// Adding a look means adding data here; the engine that uses it is stylist.ts.

export type Kind = 'tisort' | 'body' | 'atlet' | 'bluz' | 'gomlek' | 'polo' | 'triko' | 'balikci' | 'hirka' | 'sweat' | 'kapsonlu' | 'yelek'
  | 'jean' | 'kumas' | 'kargo' | 'esofman' | 'tayt' | 'etek' | 'sort'
  | 'deri' | 'denim' | 'blazer' | 'bomber' | 'sisme' | 'kaban' | 'trenckot' | 'yagmurluk' | 'polar' | 'ceket'
  | 'sneaker' | 'loafer' | 'klasik' | 'bot' | 'postal' | 'cizme' | 'topuklu' | 'ugg' | 'babet' | 'sandalet' | 'elbise' | 'tulum' | 'ek';

export type Formula = {
  top?: Kind[]; bottom?: Kind[]; dress?: true; shoes: Kind[]; outer?: Kind[]; layer?: 'must' | 'never'; palette?: string[];
  /** Least volume of top and bottom. */ loose?: [number, number]; /** The top must sit close to the body or be cut straight. */ slim?: true; /** The coat or jacket is cut wide. */ outerLoose?: true;
  /** Least number of different fabrics. */ fabrics?: number; /** Most different colours, shoes included. */ tones?: number;
  /** 'black': everything black. 'one': one colour in lighter and darker shades. */ tone?: 'black' | 'one'; notBlack?: true;
  /** Average lightness of the clothes, 0-100. */ light?: number; dark?: number; /** Only on warm days. */ warm?: true;
  /** What makes this look recognisable; at least one piece must say so in its name or type. */ marks?: string; line: string;
};
/** `name` is the name used around the world, `tr` the Turkish one shown next to it. */
export type Direction = { id: string; name: string; tr: string; line: string; styles: Style[]; for?: 'Kadın' | 'Erkek'; formulas: Formula[] };
export const CALM = ['Siyah', 'Beyaz', 'Ekru', 'Gri', 'Lacivert', 'Kahve'], RICH = ['Ekru', 'Beyaz', 'Lacivert', 'Gri', 'Kahve', 'Yeşil', 'Mavi', 'Bordo'], EARTH = ['Kahve', 'Ekru', 'Yeşil', 'Bordo', 'Turuncu', 'Beyaz', 'Mavi', 'Lacivert', 'Siyah'];
const COATS: Kind[] = ['kaban', 'trenckot', 'blazer'];
export const DIRECTIONS: Direction[] = [
  { id: 'old-money', name: 'Old money', tr: 'Old money', line: 'Logosuz, iyi kesimli, rahat: triko, pileli pantolon, loafer, uzun palto.', styles: ['Klasik'], formulas: [
    { top: ['triko', 'balikci', 'polo', 'gomlek', 'hirka', 'yelek'], bottom: ['kumas'], shoes: ['loafer', 'klasik', 'bot'], outer: COATS, palette: RICH, line: 'Kumaş pantolon ve sade triko, logoya gerek bırakmaz.' },
    { top: ['triko', 'balikci', 'gomlek'], bottom: ['jean'], shoes: ['loafer', 'bot'], outer: COATS, layer: 'must', palette: RICH, line: 'Düz jean, palto ve deri ayakkabının yanında özenli durur.' },
    { top: ['gomlek', 'polo'], bottom: ['sort', 'kumas'], shoes: ['loafer', 'sandalet'], layer: 'never', palette: RICH, warm: true, line: 'Hafif gömlek ve loafer, yaz rahatlığını toparlar.' }] },
  { id: 'quiet-luxury', name: 'Quiet luxury', tr: 'Sessiz lüks', line: 'Az renk, iyi doku. Tek renk ailesi içinde kat kat giyinmek.', styles: ['Minimal', 'Klasik'], formulas: [
    { top: ['triko', 'balikci', 'body', 'gomlek', 'hirka'], bottom: ['kumas', 'etek'], shoes: ['loafer', 'cizme', 'bot', 'topuklu', 'babet'], outer: ['kaban', 'blazer', 'trenckot'], layer: 'must', palette: CALM, fabrics: 3, line: 'Gösterişi renk değil doku yapıyor.' }] },
  { id: 'dark-academia', name: 'Dark academia', tr: 'Koyu kolej', line: 'Koyu tonlar, yün palto, balıkçı yaka, loafer.', styles: ['Klasik'], formulas: [
    { top: ['balikci', 'triko', 'gomlek', 'yelek', 'hirka'], bottom: ['kumas', 'etek'], shoes: ['loafer', 'klasik', 'bot'], outer: ['kaban', 'blazer'], layer: 'must', palette: ['Siyah', 'Kahve', 'Gri', 'Bordo', 'Yeşil', 'Ekru'], fabrics: 3, line: 'Koyu tonlar ve yün, kitapçı havası verir.' }] },
  { id: 'preppy', name: 'Preppy', tr: 'Kolej', line: 'Kolej çizgisi: gömlek, polo, blazer, canlı tek renk.', styles: ['Klasik', 'Sportif'], formulas: [
    { top: ['gomlek', 'polo', 'triko', 'yelek'], bottom: ['kumas', 'etek', 'sort'], shoes: ['loafer', 'sneaker'], outer: ['blazer', 'bomber'], palette: ['Lacivert', 'Beyaz', 'Bordo', 'Yeşil', 'Ekru', 'Mavi', 'Kırmızı'], line: 'Kolej düzeni, rahat ayakkabıyla yumuşuyor.' }] },
  { id: 'smart-casual', name: 'Smart casual', tr: 'Smart casual', line: 'Bir parça resmî, bir parça rahat: blazer ile jean, triko ile kumaş pantolon.', styles: ['Klasik', 'Minimal'], formulas: [
    { top: ['triko', 'balikci', 'polo', 'gomlek', 'bluz', 'body'], bottom: ['jean'], shoes: ['loafer', 'bot', 'klasik', 'topuklu', 'babet'], outer: ['blazer', 'kaban', 'trenckot'], layer: 'must', line: 'Jean rahatlatıyor, üst katman toparlıyor.' },
    { top: ['tisort', 'triko', 'polo', 'balikci'], bottom: ['kumas'], shoes: ['sneaker', 'loafer', 'bot'], outer: ['blazer', 'kaban', 'trenckot', 'ceket', 'bomber'], line: 'Kumaş pantolon rahat üstle ofisten akşama geçer.' }] },
  { id: 'scandi', name: 'Scandi', tr: 'İskandinav', line: 'Geniş siluet, açık nötrler, kalın örgü ve sağlam ayakkabı.', styles: ['Minimal'], formulas: [
    { top: ['triko', 'balikci', 'sweat', 'hirka'], bottom: ['jean', 'kumas', 'etek'], shoes: ['bot', 'loafer', 'sneaker', 'postal', 'cizme'], outer: ['kaban', 'trenckot'], layer: 'must', palette: [...CALM, 'Mavi'], loose: [1, 1], line: 'Hacimli örgü ve düz alt, sade ama şekilli.' }] },
  { id: 'parisienne', name: 'Parisienne', tr: 'Paris şıklığı', line: 'Jean, iyi bir ceket ve deri ayakkabı; fazlası çabalamış görünür.', styles: ['Minimal', 'Romantik'], for: 'Kadın', formulas: [
    { top: ['triko', 'gomlek', 'body', 'hirka', 'bluz', 'balikci'], bottom: ['jean'], shoes: ['babet', 'loafer', 'cizme', 'bot', 'topuklu'], outer: ['trenckot', 'blazer', 'kaban', 'deri'], layer: 'must', line: 'Jean aynı kalır, farkı ceket ve ayakkabı yapar.' }] },
  { id: 'model-off-duty', name: 'Model off-duty', tr: 'Çekim arası', line: 'Dar bir taban, üstüne büyük bir kaban, ayakta çizme veya bot.', styles: ['Minimal', 'Sokak stili'], for: 'Kadın', formulas: [
    { top: ['body', 'balikci', 'atlet', 'triko', 'tisort'], bottom: ['tayt'], shoes: ['cizme', 'bot', 'postal', 'ugg'], outer: ['kaban', 'sisme', 'blazer', 'deri', 'trenckot'], layer: 'must', line: 'Dar taban bacağı uzatır, hacmi dış katman verir.' },
    { top: ['kapsonlu', 'sweat'], bottom: ['tayt', 'esofman'], shoes: ['cizme', 'bot', 'sneaker', 'ugg'], outer: ['kaban', 'sisme', 'deri'], layer: 'must', loose: [2, 0], line: 'Bol sweatshirt tayta örtü olur, kaban işi şehre taşır.' }] },
  { id: 'office-siren', name: 'Office siren', tr: 'Güçlü ofis', line: 'Vücuda oturan ofis: dar üst, etek veya pileli pantolon, blazer, topuk.', styles: ['Klasik', 'Romantik'], for: 'Kadın', formulas: [
    { top: ['gomlek', 'body', 'balikci', 'bluz', 'yelek'], bottom: ['etek', 'kumas'], shoes: ['topuklu', 'cizme'], outer: ['blazer', 'kaban', 'trenckot'], palette: [...CALM, 'Bordo'], line: 'Net kesim ve güçlü ayakkabı, ofis parçalarını akşama taşır.' }] },
  { id: 'street', name: 'Street', tr: 'Sokak stili', line: 'Bol üst, bol alt, sade sneaker. Güç logoda değil siluette.', styles: ['Sokak stili'], formulas: [
    { top: ['kapsonlu', 'sweat', 'tisort'], bottom: ['jean', 'kargo', 'kumas'], shoes: ['sneaker', 'postal', 'bot'], outer: ['bomber', 'sisme', 'denim', 'deri', 'kaban', 'ceket'], loose: [1.5, 1.5], line: 'Bol üst bol altla konuşur; dar jean bu dengeyi bozar.' },
    { top: ['kapsonlu'], bottom: ['jean', 'kargo', 'kumas'], shoes: ['sneaker', 'bot', 'postal'], outer: ['kaban', 'deri', 'blazer', 'trenckot'], layer: 'must', line: 'Kapüşon, düzgün kesimli dış katmanın ciddiyetini kırıyor.' }] },
  { id: 'hip-hop', name: 'Hip hop', tr: 'Hip hop', line: '90’lar ölçüsü: büyük üst, geniş paça, şişme mont, iri bot veya sneaker.', styles: ['Sokak stili'], formulas: [
    { top: ['kapsonlu', 'sweat', 'tisort'], bottom: ['jean', 'kargo', 'esofman'], shoes: ['bot', 'postal', 'sneaker'], outer: ['sisme', 'bomber'], layer: 'must', loose: [1.5, 1.5], line: 'Mont, üst ve paça aynı bollukta; oran buradan geliyor.' }] },
  { id: 'skater', name: 'Skater', tr: 'Kaykaycı', line: 'Bol jean, kapüşonlu veya açık gömlek, bez ayakkabı.', styles: ['Sokak stili', 'Sportif'], formulas: [
    { top: ['kapsonlu', 'tisort', 'sweat', 'gomlek'], bottom: ['jean', 'kargo', 'sort'], shoes: ['sneaker'], outer: ['bomber', 'denim', 'yagmurluk', 'ceket', 'polar', 'sisme'], loose: [1, 2], line: 'Geniş paça alçak ayakkabının üstüne düşüyor.' }] },
  { id: 'workwear', name: 'Workwear', tr: 'İşçi giyimi', line: 'Ham denim, sağlam ceket, bot. Dayanıklı ve biraz ağır.', styles: ['Sokak stili', 'Klasik'], formulas: [
    { top: ['triko', 'gomlek', 'sweat', 'tisort', 'kapsonlu'], bottom: ['jean', 'kargo'], shoes: ['bot', 'postal'], outer: ['ceket', 'denim', 'sisme', 'polar'], layer: 'must', palette: [...EARTH, 'Gri'], line: 'Sağlam ceket ve bot, sade parçalara ağırlık veriyor.' }] },
  { id: 'rock', name: 'Rock', tr: 'Rock', line: 'Deri, koyu denim ve bot. Tek renk, çok doku.', styles: ['Sokak stili'], formulas: [
    { top: ['balikci', 'triko', 'tisort', 'gomlek', 'body', 'kapsonlu'], bottom: ['jean', 'etek'], shoes: ['bot', 'postal', 'cizme'], outer: ['deri'], layer: 'must', palette: ['Siyah', 'Gri', 'Bordo', 'Beyaz', 'Lacivert'], fabrics: 3, line: 'Deri ceketin sertliğini bot tamamlıyor.' },
    { top: ['balikci', 'triko', 'tisort', 'body'], bottom: ['kumas'], shoes: ['bot', 'postal', 'cizme'], outer: ['deri'], layer: 'must', palette: ['Siyah', 'Gri'], fabrics: 3, line: 'Koyu tek renk içinde deri ve bot öne çıkıyor.' }] },
  { id: 'evening', name: 'Şehirde akşam', tr: 'Akşam', line: 'Elbise veya saten, üstüne net kesimli bir dış katman.', styles: ['Romantik', 'Klasik'], for: 'Kadın', formulas: [
    { dress: true, shoes: ['topuklu', 'cizme', 'bot', 'loafer', 'babet'], outer: ['kaban', 'blazer', 'deri', 'trenckot'], layer: 'must', line: 'Elbise yumuşak, dış katman keskin; ikisi birbirini tamamlıyor.' }] },
  { id: 'boho', name: '70s boho', tr: '70’ler bohem', line: 'Süet, akan etek veya İspanyol paça, toprak tonları ve çizme.', styles: ['Romantik'], formulas: [
    { top: ['bluz', 'triko', 'hirka', 'gomlek', 'body', 'polo', 'yelek', 'balikci'], bottom: ['etek', 'jean', 'kumas'], shoes: ['cizme', 'bot', 'sandalet', 'topuklu', 'loafer'], outer: ['ceket', 'deri', 'kaban', 'denim'], palette: [...EARTH.filter(name => name !== 'Siyah'), 'Sarı'], marks: 'ispanyol|süet|fitilli|kadife|çiçekli|püskül|akan|uzun etek|örgü bluz', line: 'Süet ve toprak tonları, 70’lerin rahatlığını taşıyor.' },
    { dress: true, shoes: ['cizme', 'bot'], outer: ['denim', 'ceket', 'deri', 'kaban'], palette: EARTH, line: 'Akan elbise, çizme ve ceketle yere basıyor.' }] },
  { id: 'coquette', name: 'Coquette', tr: 'Romantik detay', line: 'Dantel, saten, fiyonk. Tatlı ama ölçülü.', styles: ['Romantik'], for: 'Kadın', formulas: [
    { top: ['bluz', 'hirka', 'body', 'atlet', 'triko', 'gomlek'], bottom: ['etek', 'jean'], shoes: ['babet', 'topuklu', 'loafer'], outer: ['kaban', 'blazer', 'trenckot', 'denim'], palette: ['Pembe', 'Beyaz', 'Ekru', 'Siyah', 'Bordo', 'Mavi', 'Kırmızı'], marks: 'dantel|saten|fiyonk|kurdele|fırfır|ipek', line: 'Tek bir romantik detay yeter; gerisi sade kalıyor.' }] },
  { id: 'balletcore', name: 'Balletcore', tr: 'Bale esintisi', line: 'Oturan üst, küçük hırka, etek, babet; pudra ve beyaz.', styles: ['Romantik'], for: 'Kadın', formulas: [
    { top: ['hirka', 'body', 'atlet', 'triko'], bottom: ['etek', 'tayt'], shoes: ['babet'], outer: ['kaban', 'trenckot', 'blazer'], palette: ['Pembe', 'Beyaz', 'Ekru', 'Gri', 'Siyah'], line: 'Oturan üst ve babet, etekle hafif bir çizgi kuruyor.' }] },
  { id: 'cottagecore', name: 'Cottagecore', tr: 'Kır evi', line: 'Çiçekli elbise, fırfırlı bluz, doğal kumaş, soluk renk.', styles: ['Romantik'], for: 'Kadın', formulas: [
    { dress: true, shoes: ['babet', 'bot', 'sandalet', 'klasik'], outer: ['denim', 'ceket', 'trenckot', 'kaban'], palette: ['Ekru', 'Beyaz', 'Yeşil', 'Kahve', 'Pembe', 'Mavi', 'Bordo', 'Sarı'], marks: 'çiçekli|keten|fırfır|dantel|pamuklu', line: 'Soluk renk ve doğal kumaş, elbiseyi kendi hâlinde bırakıyor.' },
    { top: ['bluz', 'hirka', 'triko'], bottom: ['etek'], shoes: ['babet', 'bot', 'sandalet', 'klasik'], outer: ['denim', 'ceket', 'trenckot', 'kaban'], palette: ['Ekru', 'Beyaz', 'Yeşil', 'Kahve', 'Pembe', 'Mavi', 'Bordo', 'Sarı'], marks: 'çiçekli|keten|fırfır|dantel|pamuklu', line: 'Hacimli kol ve akan etek, doğal kumaşla yumuşuyor.' }] },
  { id: 'coastal', name: 'Coastal grandmother', tr: 'Sahil zarafeti', line: 'Bol keten, açık renk, sandalet veya loafer. Rahat ama temiz.', styles: ['Minimal', 'Klasik'], for: 'Kadın', formulas: [
    { top: ['gomlek', 'triko', 'hirka', 'bluz', 'tisort'], bottom: ['kumas', 'etek', 'sort'], shoes: ['sandalet', 'loafer', 'babet'], outer: ['trenckot', 'blazer'], palette: ['Beyaz', 'Ekru', 'Mavi', 'Pembe', 'Kahve'], loose: [1, 1], light: 55, line: 'Açık ve bol parçalar deniz kenarı rahatlığı veriyor.' }] },
  { id: 'clean-girl', name: 'Clean girl', tr: 'Tertemiz sade', line: 'En çok üç ton, düzgün kesim, bakımlı ayakkabı.', styles: ['Minimal'], for: 'Kadın', formulas: [
    { top: ['atlet', 'body', 'tisort', 'gomlek', 'triko', 'hirka'], bottom: ['jean', 'kumas', 'etek'], shoes: ['babet', 'loafer', 'sneaker', 'sandalet'], outer: ['trenckot', 'blazer'], palette: ['Beyaz', 'Ekru', 'Kahve', 'Gri', 'Siyah'], tones: 3, light: 50, line: 'Üç tonu geçmiyor, bu yüzden her parça temiz görünüyor.' }] },
  { id: 'all-black', name: 'All black', tr: 'Baştan aşağı siyah', line: 'Hepsi siyah, dokular farklı: deri, yün, denim, örgü.', styles: ['Minimal', 'Sokak stili'], formulas: [
    { top: ['tisort', 'triko', 'balikci', 'gomlek', 'body', 'kapsonlu', 'atlet', 'polo', 'bluz'], bottom: ['jean', 'kumas', 'etek', 'kargo'], shoes: ['bot', 'loafer', 'sneaker', 'postal', 'klasik', 'cizme', 'topuklu', 'babet'], outer: ['deri', 'kaban', 'blazer', 'sisme', 'trenckot', 'bomber'], tone: 'black', fabrics: 3, line: 'Renk yok, bütün iş dokularda.' }] },
  { id: 'monochrome', name: 'Monochrome', tr: 'Tek renk', line: 'Aynı rengin açığı ve koyusu, farklı kumaşlarda.', styles: ['Minimal', 'Klasik'], formulas: [
    { top: ['triko', 'balikci', 'gomlek', 'hirka', 'bluz', 'body', 'polo', 'tisort', 'sweat'], bottom: ['kumas', 'etek', 'jean'], shoes: ['loafer', 'bot', 'cizme', 'sneaker', 'topuklu', 'babet', 'klasik', 'sandalet'], outer: ['kaban', 'blazer', 'trenckot', 'ceket'], tone: 'one', line: 'Tek rengin tonları boyu uzatır; ayakkabı küçük bir ara veriyor.' }] },
  { id: 'nineties', name: '90s minimalist', tr: '90’lar sadeliği', line: 'Düz jean veya sade etek, oturan üst, loafer. Süs yok.', styles: ['Minimal'], formulas: [
    { top: ['balikci', 'gomlek', 'body', 'atlet', 'tisort', 'triko'], bottom: ['jean', 'etek', 'kumas'], shoes: ['loafer', 'babet', 'topuklu', 'klasik'], outer: ['deri', 'blazer', 'trenckot', 'kaban'], palette: ['Siyah', 'Beyaz', 'Ekru', 'Lacivert'], tones: 3, loose: [0, 1], line: 'Düz paça, oturan üst ve deri ayakkabı; başka bir şeye gerek yok.' }] },
  { id: 'y2k', name: 'Y2K', tr: '2000’ler', line: 'Küçük üst, bol veya kargo alt, parlak bir ayrıntı.', styles: ['Sokak stili'], for: 'Kadın', formulas: [
    { top: ['atlet', 'body', 'tisort', 'hirka'], bottom: ['jean', 'kargo', 'etek'], shoes: ['sneaker', 'topuklu', 'cizme', 'postal'], outer: ['deri', 'bomber', 'denim', 'sisme'], slim: true, loose: [0, 2], line: 'Küçük üst, bol altın üstünde 2000’lerin oranını kuruyor.' }] },
  { id: 'vintage-street', name: 'Vintage streetwear', tr: 'Vintage sokak', line: 'Kolej montu veya yıkanmış denim, bol üst, geniş paça.', styles: ['Sokak stili'], formulas: [
    { top: ['sweat', 'tisort', 'kapsonlu'], bottom: ['jean', 'kargo', 'kumas'], shoes: ['sneaker', 'bot', 'postal'], outer: ['bomber', 'denim'], layer: 'must', loose: [1.5, 1.5], marks: 'kolej|varsity|vintage|yıkanmış|soluk|baskılı|denim|bomber', line: 'Kolej montu ve yıkanmış jean, 90’lardan kalmış gibi.' }] },
  { id: 'grunge', name: '90s grunge', tr: 'Grunge', line: 'Ekose gömlek, eskimiş jean, postal; fazla düzgün durmamalı.', styles: ['Sokak stili'], formulas: [
    { top: ['gomlek', 'tisort', 'kapsonlu', 'triko'], bottom: ['jean'], shoes: ['postal', 'bot', 'sneaker'], outer: ['deri', 'denim', 'kaban', 'ceket'], palette: ['Siyah', 'Gri', 'Bordo', 'Yeşil', 'Kırmızı', 'Beyaz', 'Kahve', 'Lacivert'], marks: 'ekose|kareli|oduncu|yırtık|eskitme|soluk', line: 'Ekose ve eskimiş denim, postalın ağırlığıyla tutuyor.' },
    { dress: true, shoes: ['postal', 'bot'], outer: ['deri', 'denim', 'ceket'], layer: 'must', palette: ['Siyah', 'Gri', 'Bordo', 'Yeşil', 'Mavi'], line: 'İnce elbise, ağır bot ve ceketle sertleşiyor.' }] },
  { id: 'grandpa', name: 'Eclectic grandpa', tr: 'Dede dolabı', line: 'Örgü yelek veya hırka, yüksek bel pantolon, loafer, bir tane şaşırtan renk.', styles: ['Klasik'], formulas: [
    { top: ['hirka', 'yelek'], bottom: ['kumas', 'jean'], shoes: ['loafer', 'klasik', 'sneaker'], outer: ['trenckot', 'kaban', 'blazer', 'ceket'], loose: [1, 1], line: 'Hırka ve loafer dededen, oranlar bugünden.' },
    { top: ['triko', 'gomlek', 'polo'], bottom: ['kumas'], shoes: ['loafer', 'klasik', 'sneaker'], outer: ['trenckot', 'kaban', 'blazer', 'ceket'], marks: 'tüvit|fitilli|kadife|ekose|desenli|jakar|baklava', line: 'Fitilli veya desenli tek parça, sade kombini konuşturuyor.' }] },
  { id: 'eighties', name: 'Retro 80s', tr: '80’ler', line: 'Geniş omuz, yüksek bel jean, sade üst.', styles: ['Romantik', 'Sokak stili'], formulas: [
    { top: ['tisort', 'body', 'gomlek', 'bluz', 'atlet'], bottom: ['jean'], shoes: ['loafer', 'topuklu', 'sneaker', 'bot'], outer: ['blazer', 'denim', 'deri', 'bomber'], layer: 'must', outerLoose: true, line: 'Omuzlar geniş, bel yüksek; 80’lerin çizgisi bu.' }] },
  { id: 'oversized-blazer', name: 'Oversized blazer', tr: 'Bol blazer', line: 'Bol blazer altında oturan bir parça; hacim tek yerde.', styles: ['Minimal', 'Klasik'], formulas: [
    { top: ['tisort', 'body', 'atlet', 'balikci', 'gomlek', 'triko'], bottom: ['kumas', 'jean', 'tayt', 'etek', 'sort'], shoes: ['loafer', 'sneaker', 'topuklu', 'babet', 'cizme', 'bot'], outer: ['blazer'], layer: 'must', outerLoose: true, slim: true, line: 'Hacim blazerda kalıyor, içi sade ve oturuyor.' }] },
  { id: 'baggy', name: 'Baggy jeans', tr: 'Bol jean', line: 'Bol jean, üstte oturan veya kısa bir parça, görünen ayakkabı.', styles: ['Sokak stili', 'Minimal'], formulas: [
    { top: ['body', 'atlet', 'balikci', 'triko', 'gomlek', 'polo', 'tisort'], bottom: ['jean'], shoes: ['sneaker', 'loafer', 'bot', 'topuklu', 'babet'], outer: ['blazer', 'deri', 'trenckot', 'bomber', 'kaban', 'denim'], slim: true, loose: [0, 2], line: 'Bol olan yalnız jean; üst oturunca oran kuruluyor.' }] },
  { id: 'biker', name: 'Biker', tr: 'Motorcu', line: 'Bele gelen deri ceket, sade üst, bot. Kalın kazak yok.', styles: ['Sokak stili'], formulas: [
    { top: ['tisort', 'atlet', 'body', 'gomlek'], bottom: ['jean', 'kumas', 'tayt', 'etek'], shoes: ['bot', 'postal', 'cizme'], outer: ['deri'], layer: 'must', palette: ['Siyah', 'Beyaz', 'Gri', 'Kahve', 'Yeşil'], line: 'İnce üst, deri ceketi bele oturtuyor; bot çizgiyi kapatıyor.' }] },
  { id: 'gorpcore', name: 'Gorpcore', tr: 'Dağdan şehre', line: 'Teknik mont, kargo veya yürüyüş pantolonu, koşu ayakkabısı. Baştan aşağı siyah değil.', styles: ['Sportif', 'Sokak stili'], formulas: [
    { top: ['sweat', 'kapsonlu', 'tisort', 'triko'], bottom: ['kargo', 'esofman', 'kumas'], shoes: ['sneaker', 'bot'], outer: ['yagmurluk', 'sisme', 'polar'], layer: 'must', tones: 4, notBlack: true, line: 'Teknik katman havaya hazır, gerisi sade.' }] },
  { id: 'techwear', name: 'Techwear', tr: 'Teknik giyim', line: 'Koyu renk, su tutmayan mont, dar paçalı kargo, spor taban.', styles: ['Sokak stili', 'Sportif'], formulas: [
    { top: ['kapsonlu', 'sweat', 'tisort', 'balikci', 'triko'], bottom: ['kargo', 'esofman'], shoes: ['sneaker', 'postal'], outer: ['yagmurluk', 'sisme', 'bomber'], layer: 'must', palette: ['Siyah', 'Gri', 'Yeşil', 'Lacivert'], dark: 45, line: 'Koyu ve teknik; cepler süs değil, iş görüyor.' }] },
  { id: 'soft-boy', name: 'Soft boy', tr: 'Yumuşak tonlar', line: 'Hırka, yumuşak triko, bol pantolon, soluk renk, alçak sneaker.', styles: ['Romantik', 'Minimal'], for: 'Erkek', formulas: [
    { top: ['hirka', 'triko', 'sweat', 'kapsonlu', 'gomlek'], bottom: ['jean', 'kumas'], shoes: ['sneaker', 'bot', 'loafer'], outer: ['kaban', 'bomber', 'trenckot', 'denim'], palette: ['Ekru', 'Beyaz', 'Kahve', 'Yeşil', 'Pembe', 'Mor', 'Mavi', 'Gri'], loose: [1.5, 1], light: 45, line: 'Bol örgü ve soluk renk, sert bir şey bırakmıyor.' }] },
  { id: 'western', name: 'Western', tr: 'Batı', line: 'Kovboy çizmesi veya süet ceket; ikisinden biri yeter.', styles: ['Romantik', 'Sokak stili'], formulas: [
    { top: ['gomlek', 'triko', 'body', 'tisort', 'bluz', 'balikci'], bottom: ['jean', 'etek'], shoes: ['cizme', 'bot'], outer: ['denim', 'ceket', 'deri', 'kaban'], palette: EARTH, marks: 'kovboy|western|püskül|süet ceket', line: 'Tek bir western parça var, kostüm havası yok.' },
    { dress: true, shoes: ['cizme', 'bot'], outer: ['denim', 'ceket', 'deri'], palette: EARTH, marks: 'kovboy|western|püskül|süet ceket', line: 'Elbise sade, western olan yalnız bir parça.' }] },
  { id: 'business-casual', name: 'Business casual', tr: 'Rahat ofis', line: 'Kumaş pantolon veya etek, düzgün üst, loafer. Tek bir güçlü parça.', styles: ['Klasik', 'Minimal'], formulas: [
    { top: ['gomlek', 'bluz', 'triko', 'balikci', 'yelek', 'polo'], bottom: ['kumas', 'etek'], shoes: ['loafer', 'topuklu', 'babet', 'klasik', 'cizme'], outer: ['blazer', 'trenckot', 'kaban'], palette: [...CALM, 'Bordo', 'Mavi', 'Yeşil'], line: 'Toplantıya da yemeğe de aynı kombinle gidilir.' }] },
  { id: 'minimal', name: 'Minimalist capsule', tr: 'Az parça, çok kombin', line: 'Birbirine uyan az parça: sade üst, düz alt, iyi bir kat.', styles: ['Minimal'], formulas: [
    { top: ['tisort', 'gomlek', 'triko', 'balikci', 'body'], bottom: ['kumas', 'jean', 'etek'], shoes: ['sneaker', 'loafer', 'bot', 'babet'], outer: ['trenckot', 'kaban', 'blazer'], layer: 'must', palette: CALM, tones: 3, line: 'Her parça ötekiyle de uyar; dolapta az yer tutar.' }] },
  { id: 'clean-sneaker', name: 'Minimalist sneakers', tr: 'Sade sneaker', line: 'Düz beyaz veya siyah sneaker, kumaş pantolon, düzgün üst.', styles: ['Minimal', 'Klasik'], formulas: [
    { top: ['triko', 'balikci', 'polo', 'gomlek'], bottom: ['kumas'], shoes: ['sneaker'], outer: ['blazer', 'kaban', 'trenckot'], tones: 4, line: 'Kumaş pantolonu rahatlatan sade sneaker; gerisi düzgün.' },
    { top: ['polo', 'gomlek', 'tisort'], bottom: ['sort'], shoes: ['sneaker'], layer: 'never', tones: 3, warm: true, line: 'Düzgün şort ve temiz sneaker, spor salonuna benzemiyor.' }] },
  { id: 'linen', name: 'Summer linen', tr: 'Yaz keteni', line: 'Keten gömlek veya pantolon, bel oturur, loafer veya sandalet.', styles: ['Klasik', 'Minimal'], formulas: [
    { top: ['gomlek', 'polo', 'tisort', 'atlet', 'bluz'], bottom: ['kumas', 'sort', 'etek'], shoes: ['loafer', 'sandalet', 'sneaker', 'babet'], outer: ['blazer', 'denim'], marks: 'keten', line: 'Keten kırışır, güzelliği orada; altı ve üstü sade tut.' }] },
  { id: 'sportswear', name: 'Sportswear', tr: 'Spor giyim', line: 'Eşofman altı, üstüne şehirli bir dış katman.', styles: ['Sportif'], formulas: [
    { top: ['sweat', 'kapsonlu', 'tisort', 'triko', 'balikci'], bottom: ['esofman'], shoes: ['sneaker'], outer: ['kaban', 'bomber', 'trenckot', 'deri', 'sisme'], layer: 'must', line: 'Eşofmanın rahatlığını düzgün bir dış katman toparlıyor.' },
    { top: ['sweat', 'kapsonlu', 'tisort', 'atlet', 'body'], bottom: ['esofman', 'tayt', 'sort'], shoes: ['sneaker'], layer: 'never', line: 'Harekete uygun, takım gibi duran sade parçalar.' }] },
  { id: 'athleisure', name: 'Athleisure', tr: 'Spor şık', line: 'Tayt veya eşofman, üstüne trençkot, blazer ya da deri ceket.', styles: ['Sportif', 'Minimal'], for: 'Kadın', formulas: [
    { top: ['sweat', 'kapsonlu', 'tisort', 'triko', 'atlet', 'body'], bottom: ['tayt', 'esofman'], shoes: ['sneaker', 'ugg', 'postal'], outer: ['trenckot', 'blazer', 'deri', 'kaban', 'sisme'], layer: 'must', line: 'Spor parçalar altta, şehirli kat üstte.' }] },
  { id: 'riviera', name: 'Riviera', tr: 'Akdeniz yazı', line: 'Açık renkler, hafif gömlek, sandalet veya loafer.', styles: ['Minimal', 'Romantik', 'Klasik'], formulas: [
    { top: ['gomlek', 'polo', 'atlet', 'bluz', 'body'], bottom: ['kumas', 'sort', 'etek'], shoes: ['sandalet', 'loafer', 'sneaker', 'babet'], layer: 'never', palette: ['Beyaz', 'Ekru', 'Mavi', 'Kahve', 'Yeşil', 'Lacivert', 'Pembe'], light: 50, warm: true, line: 'Açık renkler ve hafif kumaş sıcakta hava alır.' }] },
  { id: 'resort', name: 'Resort wear', tr: 'Tatil', line: 'Tek parça elbise veya şort takım, sandalet. Az parça, bol hava.', styles: ['Romantik', 'Minimal'], formulas: [
    { dress: true, shoes: ['sandalet', 'babet', 'sneaker'], layer: 'never', warm: true, line: 'Tek parça elbise, düz ayakkabıyla gün boyu rahat.' },
    { top: ['gomlek', 'bluz', 'atlet', 'tisort'], bottom: ['sort', 'etek'], shoes: ['sandalet'], layer: 'never', warm: true, line: 'Şort ve sandalet, üstte hafif bir gömlek yeter.' }] },
];

/** Pieces with a strong voice: they belong to the looks listed (`only`) or stay out of them (`not`). */
export const STRONG: { marks: RegExp; only?: string[]; not?: string[] }[] = [
  { marks: /ekose|kareli|oduncu/, only: ['grunge', 'skater', 'street', 'vintage-street', 'workwear', 'grandpa', 'preppy', 'western', 'soft-boy', 'hip-hop', 'dark-academia'] },
  { marks: /leopar|baskılı|puantiyeli/, only: ['y2k', 'street', 'skater', 'hip-hop', 'vintage-street', 'grunge', 'eighties', 'grandpa', 'parisienne', 'evening', 'resort', 'boho'] },
  { marks: /kovboy|western|püskül/, only: ['western', 'boho', 'y2k', 'grunge'] },
  { marks: /chelsea/, not: ['hip-hop', 'street', 'workwear', 'gorpcore', 'skater', 'techwear', 'vintage-street'] },
];

/** Not a style but a situation that any style can meet: the weather, the road, the evening. */
export type Moment = { id: string; name: string; line: string; weather: { temperature: number; rain?: boolean }; occasion?: Occasion; prefer: Kind[]; avoid: Kind[]; /** Directions that suit it. */ suits?: string[] };
export const MOMENTS: Moment[] = [
  { id: 'kis', name: 'Kış', line: 'Soğukta önce kaban seçilir, gerisi ona uyar.', weather: { temperature: 5 }, prefer: ['kaban', 'balikci', 'triko', 'bot', 'cizme'], avoid: ['sandalet', 'babet', 'sort'] },
  { id: 'rahat-kis', name: 'Sıcacık kış', line: 'Kalın örgü ve sıcak ayakkabı; rahat ama özensiz değil.', weather: { temperature: 3 }, prefer: ['triko', 'balikci', 'hirka', 'ugg', 'cizme', 'kaban', 'sisme'], avoid: ['topuklu', 'babet', 'blazer', 'denim'] },
  { id: 'soguk-sokak', name: 'Soğukta sokak', line: 'Şişme mont ve kapüşonlu üst üste; paça da aynı bollukta.', weather: { temperature: 4 }, prefer: ['sisme', 'kapsonlu', 'postal', 'bot', 'kargo'], avoid: ['loafer', 'klasik', 'gomlek'], suits: ['street', 'hip-hop', 'techwear', 'gorpcore', 'vintage-street', 'skater'] },
  { id: 'sonbahar', name: 'Sonbahar', line: 'Hafif bir kat ve sıcak bir renk mevsimi anlatmaya yeter.', weather: { temperature: 13 }, prefer: ['triko', 'trenckot', 'bot', 'cizme', 'ceket', 'deri'], avoid: ['sandalet', 'sort', 'sisme'] },
  { id: 'kat-kat', name: 'Kat kat giyim', line: 'İnceden kalına: içte gömlek veya balıkçı, ortada örgü, üstte palto.', weather: { temperature: 10 }, prefer: ['kaban', 'trenckot', 'yelek', 'hirka', 'balikci', 'triko', 'gomlek'], avoid: ['sandalet', 'sort', 'atlet'] },
  { id: 'ilkbahar', name: 'İlkbahar', line: 'Trençkot ve açık renk; kışlık koyular geri çekiliyor.', weather: { temperature: 16 }, prefer: ['trenckot', 'blazer', 'denim', 'gomlek', 'babet', 'loafer', 'sneaker'], avoid: ['sisme', 'kaban', 'ugg'] },
  { id: 'gecis', name: 'Bahardan yaza', line: 'Sabah serin, öğlen sıcak: kolay çıkan ince bir kat.', weather: { temperature: 19 }, prefer: ['gomlek', 'blazer', 'denim', 'trenckot', 'loafer', 'kumas', 'polo'], avoid: ['kaban', 'sisme', 'balikci', 'cizme'] },
  { id: 'yaz', name: 'Yaz', line: 'Az kat, hafif kumaş, açık ayakkabı.', weather: { temperature: 29 }, prefer: ['gomlek', 'polo', 'sandalet', 'loafer', 'sort', 'atlet'], avoid: ['bot', 'cizme', 'postal'] },
  { id: 'avrupa-yazi', name: 'Avrupa’da yaz tatili', line: 'Taş sokakta yürünür, akşam yemeğine de gidilir.', weather: { temperature: 27 }, prefer: ['gomlek', 'kumas', 'elbise', 'sandalet', 'loafer', 'etek'], avoid: ['topuklu', 'esofman', 'kapsonlu'], suits: ['riviera', 'linen', 'resort', 'coastal', 'old-money'] },
  { id: 'yagmur', name: 'Yağmurlu gün', line: 'Su tutmayan ayakkabı, uzun mont ve yere değmeyen paça.', weather: { temperature: 12, rain: true }, prefer: ['trenckot', 'yagmurluk', 'bot', 'postal', 'cizme'], avoid: ['babet', 'loafer', 'sandalet', 'ugg', 'topuklu'] },
  { id: 'havaalani', name: 'Havaalanı', line: 'Rahat pantolon, yumuşak üst; en ağır ayakkabı ve kaban üstünde, bavul hafif.', weather: { temperature: 14 }, prefer: ['triko', 'kumas', 'esofman', 'trenckot', 'kaban', 'sneaker', 'loafer', 'balikci', 'hirka'], avoid: ['topuklu', 'postal', 'sandalet', 'etek'] },
  { id: 'kahve', name: 'Kahve molası', line: 'Çabalamış görünmeyen, yine de düşünülmüş bir kombin.', weather: { temperature: 14 }, prefer: ['trenckot', 'deri', 'triko', 'hirka', 'jean', 'loafer', 'sneaker', 'babet'], avoid: ['klasik', 'topuklu'] },
  { id: 'aksam', name: 'Akşam yemeği', line: 'Tek bir şık parça öne çıkıyor, yanındakiler sakin.', weather: { temperature: 14 }, occasion: 'Dışarıda', prefer: ['elbise', 'etek', 'topuklu', 'cizme', 'blazer', 'body', 'bluz', 'klasik', 'loafer'], avoid: ['esofman', 'kapsonlu', 'sweat', 'sneaker', 'ugg', 'sisme', 'polar'], suits: ['evening', 'parisienne', 'quiet-luxury', 'office-siren', 'coquette', 'old-money', 'all-black'] },
  { id: 'konser', name: 'Konser', line: 'Saatlerce ayakta kalınır: sağlam ayakkabı, çıkınca belde taşınan ince kat.', weather: { temperature: 16 }, occasion: 'Dışarıda', prefer: ['deri', 'bot', 'postal', 'sneaker', 'jean', 'atlet', 'body', 'tisort'], avoid: ['topuklu', 'babet', 'kaban', 'klasik'], suits: ['biker', 'rock', 'grunge', 'y2k', 'western', 'vintage-street'] },
];

/** Every subject the library was asked to know, and where it lives. tests/stylist.test.ts dresses each of them. */
export type Subject = { ask: string; who?: 'Kadın' | 'Erkek'; direction?: string; moment?: string };
export const SUBJECTS: Subject[] = [
  { ask: 'Winter outfit men aesthetic', who: 'Erkek', moment: 'kis' }, { ask: 'Autumn outfit ideas for women', who: 'Kadın', moment: 'sonbahar' }, { ask: 'Spring capsule wardrobe women', who: 'Kadın', moment: 'ilkbahar' },
  { ask: 'Summer linen outfits men', who: 'Erkek', direction: 'linen', moment: 'yaz' }, { ask: 'Fall layering outfits aesthetic', moment: 'kat-kat' }, { ask: 'Cozy winter outfits women', who: 'Kadın', moment: 'rahat-kis' },
  { ask: 'Transitional outfits spring to summer', moment: 'gecis' }, { ask: 'Summer European vacation outfits', moment: 'avrupa-yazi' }, { ask: 'Rainy day outfit aesthetic', moment: 'yagmur' },
  { ask: 'Cold weather streetwear men', who: 'Erkek', moment: 'soguk-sokak' }, { ask: 'Old money outfit men aesthetic', who: 'Erkek', direction: 'old-money' }, { ask: 'Quiet luxury outfits women', who: 'Kadın', direction: 'quiet-luxury' },
  { ask: 'Effortless chic outfits Parisian', who: 'Kadın', direction: 'parisienne' }, { ask: 'Smart casual men outfit ideas', who: 'Erkek', direction: 'smart-casual' }, { ask: 'Business casual outfits for women', who: 'Kadın', direction: 'business-casual' },
  { ask: 'Minimalist capsule wardrobe aesthetic', direction: 'minimal' }, { ask: 'Dark academia outfit ideas', direction: 'dark-academia' }, { ask: 'All black outfits aesthetic men', who: 'Erkek', direction: 'all-black' },
  { ask: 'Monochrome outfits women aesthetic', who: 'Kadın', direction: 'monochrome' }, { ask: 'Classy date night outfits women', who: 'Kadın', moment: 'aksam' }, { ask: 'Streetwear outfits men aesthetic', who: 'Erkek', direction: 'street' },
  { ask: 'Athleisure outfits women casual', who: 'Kadın', direction: 'athleisure' }, { ask: 'Baggy jeans outfit ideas', direction: 'baggy' }, { ask: 'Gorpcore outfits men', who: 'Erkek', direction: 'gorpcore' },
  { ask: 'Clean girl aesthetic outfits', who: 'Kadın', direction: 'clean-girl' }, { ask: 'Airport outfit ideas comfy', moment: 'havaalani' }, { ask: 'Oversized blazer outfit ideas', direction: 'oversized-blazer' },
  { ask: 'Skater boy outfits aesthetic', who: 'Erkek', direction: 'skater' }, { ask: 'Coffee run outfit ideas', moment: 'kahve' }, { ask: 'Sporty chic outfits women', who: 'Kadın', direction: 'athleisure', moment: 'kahve' },
  { ask: '90s minimalist outfits women', who: 'Kadın', direction: 'nineties' }, { ask: 'Y2K aesthetic outfits', who: 'Kadın', direction: 'y2k' }, { ask: 'Vintage streetwear men', who: 'Erkek', direction: 'vintage-street' },
  { ask: '70s boho chic outfits', who: 'Kadın', direction: 'boho' }, { ask: 'Grunge outfit ideas 90s', direction: 'grunge' }, { ask: 'Eclectic grandpa outfits', direction: 'grandpa' },
  { ask: 'Retro 80s outfits aesthetic', direction: 'eighties' }, { ask: 'Scandi girl style outfits', who: 'Kadın', direction: 'scandi' }, { ask: 'Coastal grandmother outfits', who: 'Kadın', direction: 'coastal' },
  { ask: 'Coquette aesthetic outfits', who: 'Kadın', direction: 'coquette' }, { ask: 'Cottagecore outfit ideas', who: 'Kadın', direction: 'cottagecore' }, { ask: 'Biker aesthetic outfits', direction: 'biker' },
  { ask: 'Techwear outfits men', who: 'Erkek', direction: 'techwear' }, { ask: 'Soft boy aesthetic outfits', who: 'Erkek', direction: 'soft-boy' }, { ask: 'Western chic outfits', direction: 'western' },
  { ask: 'Resort wear outfits women', who: 'Kadın', direction: 'resort' }, { ask: 'Workwear aesthetic men', who: 'Erkek', direction: 'workwear' }, { ask: 'Balletcore outfits ideas', who: 'Kadın', direction: 'balletcore' },
  { ask: 'Concert outfit ideas aesthetic', moment: 'konser' }, { ask: 'Minimalist sneakers outfits men', who: 'Erkek', direction: 'clean-sneaker' },
];
