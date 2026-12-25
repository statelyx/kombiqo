import { Garment } from './domain';

/** Product pictures of the sample wardrobe. Clothes hang on a hanger that is part of the picture; shoes are seen from the side. */
export const STARTERS: Record<string, number> = {
  'bez-siyah': require('../assets/garments/bez-siyah.png'),
  'blazer-lacivert': require('../assets/garments/blazer-lacivert.png'),
  'ceket-denim': require('../assets/garments/ceket-denim.png'),
  'ceket-deri': require('../assets/garments/ceket-deri.png'),
  'chelsea-siyah': require('../assets/garments/chelsea-siyah.png'),
  'gomlek-beyaz': require('../assets/garments/gomlek-beyaz.png'),
  'jean-mavi': require('../assets/garments/jean-mavi.png'),
  'klasik-siyah': require('../assets/garments/klasik-siyah.png'),
  'loafer-siyah': require('../assets/garments/loafer-siyah.png'),
  'pantolon-siyah': require('../assets/garments/pantolon-siyah.png'),
  'sneaker-beyaz': require('../assets/garments/sneaker-beyaz.png'),
  'tisort-beyaz': require('../assets/garments/tisort-beyaz.png'),
  'tisort-siyah': require('../assets/garments/tisort-siyah.png'),
  'triko-gri': require('../assets/garments/triko-gri.png'),
};
/** The bundled picture of a sample piece. A photo the person added themselves always comes first. */
export const starterFor = (item: Pick<Garment, 'art' | 'image'>): number | undefined => !item.image && item.art ? STARTERS[item.art] : undefined;
