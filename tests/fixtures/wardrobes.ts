import type { Category, Garment } from '../../src/domain';
const COLOUR: Record<string, string> = { Siyah: '#343432', Beyaz: '#F4F2ED', Kahve: '#826652', Ekru: '#E7DFD0', Gri: '#858585', Lacivert: '#19243B', Mavi: '#819BAD', Pembe: '#CEA5A1', Bordo: '#824B52', 'Kırmızı': '#B23A3A', 'Yeşil': '#7B8469' };
const line = (category: Category, text: string): Garment[] => text.trim().split('\n').map(row => {
  const [name, colorName, fit = 'Düz', color] = row.trim().split('|');
  return { id: name, name, category, color: color ?? COLOUR[colorName], colorName, fit: fit as Garment['fit'], styles: ['Minimal'], occasions: ['Günlük', 'İş', 'Dışarıda'] };
});
/** Two full wardrobes, made up for the tests. */
export const HIS: Garment[] = [
  ...line('Üstler', `Siyah tişört|Siyah
    Beyaz bol tişört|Beyaz|Bol
    Siyah balıkçı yaka triko|Siyah
    Ekru örgü triko|Ekru|Bol
    Gri triko|Gri
    Yeşil hırka|Yeşil|Bol
    Bordo örgü yelek|Bordo
    Mavi gömlek|Mavi
    Beyaz keten gömlek|Beyaz|Bol
    Kırmızı ekose gömlek|Kırmızı|Bol
    Lacivert polo triko|Lacivert
    Gri kapüşonlu|Gri|Bol
    Siyah kapüşonlu|Siyah|Bol
    Bordo sweatshirt|Bordo|Bol
    Lacivert çizgili uzun kollu tişört|Lacivert
    Beyaz polo|Beyaz`),
  ...line('Altlar', `Mavi jean|Mavi
    Açık mavi bol jean|Mavi|Bol|#9DB8D2
    Siyah jean|Siyah
    Gri kumaş pantolon|Gri|Bol|#6F7176
    Kahve fitilli pantolon|Kahve|Düz
    Siyah kumaş pantolon|Siyah
    Bej keten pantolon|Ekru|Bol|#D5C7AC
    Siyah kargo pantolon|Siyah|Bol
    Haki kargo pantolon|Yeşil|Bol
    Gri eşofman altı|Gri
    Bej chino|Ekru|Düz|#CDBA97
    Lacivert şort|Lacivert`),
  ...line('Dış giyim', `Antrasit yün palto|Gri|Düz|#4B4D52
    Camel kaban|Kahve|Düz|#B58A5E
    Bej trençkot|Ekru|Düz|#C9B48F
    Siyah deri ceket|Siyah
    Lacivert blazer|Lacivert
    Gri bol blazer|Gri|Bol
    Siyah şişme mont|Siyah|Bol
    Haki teknik yağmurluk|Yeşil
    Bordo kolej montu|Bordo|Bol
    Kahve süet ceket|Kahve
    Denim ceket|Mavi|Düz|#5E7C99
    Lacivert işçi ceketi|Lacivert`),
  ...line('Ayakkabılar', `Beyaz sneaker|Beyaz
    Siyah sneaker|Siyah
    Gri koşu ayakkabısı|Gri
    Kahve süet loafer|Kahve
    Siyah loafer|Siyah
    Siyah chelsea bot|Siyah
    Siyah klasik ayakkabı|Siyah
    Gri süet retro sneaker|Gri
    Kahve bot|Kahve
    Siyah postal|Siyah
    Kahve sandalet|Kahve`),
];
export const HERS: Garment[] = [
  ...line('Üstler', `Beyaz dar tişört|Beyaz|Dar
    Siyah body|Siyah|Dar
    Beyaz body|Beyaz|Dar
    Ekru örgü triko|Ekru|Bol
    Gri triko|Gri
    Siyah balıkçı yaka|Siyah|Dar
    Pembe hırka|Pembe|Dar
    Kahve hırka|Kahve|Bol
    Beyaz gömlek|Beyaz|Bol
    Ekru saten bluz|Ekru
    Beyaz fırfırlı keten bluz|Beyaz
    Beyaz atlet|Beyaz|Dar
    Gri kapüşonlu|Gri|Bol
    Kırmızı ekose gömlek|Kırmızı|Bol
    Ekru tunik|Ekru|Bol
    Lacivert çizgili tişört|Lacivert
    Beyaz polo|Beyaz`),
  ...line('Altlar', `Mavi düz jean|Mavi
    Açık mavi bol jean|Mavi|Bol|#9DB8D2
    Siyah jean|Siyah
    İspanyol paça lacivert jean|Lacivert|Düz|#2B3A55
    Gri kumaş pantolon|Gri|Bol|#6F7176
    Siyah kumaş pantolon|Siyah
    Ekru keten pantolon|Ekru|Bol
    Siyah tayt|Siyah|Dar
    Gri eşofman altı|Gri
    Ekru saten etek|Ekru
    Kahve süet etek|Kahve
    Siyah etek|Siyah
    Haki kargo pantolon|Yeşil|Bol
    Beyaz pileli etek|Beyaz
    Kırmızı ekose etek|Kırmızı
    Ekru şort|Ekru`),
  ...line('Dış giyim', `Camel yün kaban|Kahve|Bol|#B58A5E
    Siyah kaban|Siyah
    Bej trençkot|Ekru|Düz|#C9B48F
    Siyah deri ceket|Siyah
    Siyah bol blazer|Siyah|Bol
    Siyah şişme mont|Siyah|Bol
    Denim ceket|Mavi`),
  ...line('Ayakkabılar', `Beyaz sneaker|Beyaz
    Siyah loafer|Siyah
    Kahve deri çizme|Kahve|Düz|#5C3A26
    Kahve UGG|Kahve
    Siyah topuklu bot|Siyah
    Siyah topuklu ayakkabı|Siyah
    Gri süet retro sneaker|Gri
    Pembe babet|Pembe
    Siyah babet|Siyah
    Siyah postal|Siyah
    Kahve kovboy çizmesi|Kahve
    Kahve sandalet|Kahve`),
  ...line('Elbiseler', `Siyah elbise|Siyah
    Siyah kadife elbise|Siyah
    Yeşil çiçekli elbise|Yeşil
    Beyaz keten elbise|Beyaz`),
];
