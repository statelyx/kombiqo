/**
 * Shops offered for bringing in past purchases. Front pages only: where a shop keeps its orders changes, and the person
 * knows the way. Amazon is left out on purpose, its conditions forbid reading account data for other apps.
 */
export const SHOPS: { name: string; url: string }[] = [
  { name: 'Zara', url: 'https://www.zara.com/tr/' }, { name: 'Trendyol', url: 'https://www.trendyol.com/' }, { name: 'Boyner', url: 'https://www.boyner.com.tr/' }, { name: 'Mavi', url: 'https://www.mavi.com/' },
  { name: 'H&M', url: 'https://www2.hm.com/tr_tr/' }, { name: 'Bershka', url: 'https://www.bershka.com/tr/' }, { name: 'Pull & Bear', url: 'https://www.pullandbear.com/tr/' }, { name: 'Stradivarius', url: 'https://www.stradivarius.com/tr/' }, { name: 'Massimo Dutti', url: 'https://www.massimodutti.com/tr/' }, { name: 'Mango', url: 'https://shop.mango.com/tr' },
  { name: 'LC Waikiki', url: 'https://www.lcw.com/' }, { name: 'Koton', url: 'https://www.koton.com/' }, { name: 'DeFacto', url: 'https://www.defacto.com.tr/' }, { name: 'Hepsiburada', url: 'https://www.hepsiburada.com/' }, { name: 'SHEIN', url: 'https://m.shein.com/tr/' }, { name: 'ASOS', url: 'https://www.asos.com/' }, { name: 'Nike', url: 'https://www.nike.com/tr/' }, { name: 'Adidas', url: 'https://www.adidas.com.tr/' },
];
export const isClosedShop = (url: string) => { try { return /(^|\.)amazon\.[a-z.]+$/i.test(new URL(url).hostname); } catch { return true; } };
