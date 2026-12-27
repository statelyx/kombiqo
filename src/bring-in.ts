import { fromEvidence, nameFor, PLAIN } from './analysis-domain';
import { cutIn } from './buy-advice';
import { removeBackground } from './cutout';
import { partOf } from './cutout-domain';
import { COLORS, Garment } from './domain';
import { usualFabric, usualWeather } from './fabrics';
import { habits } from './habits';
import { persistPhoto } from './photos';
import type { Found } from './product-finder';
import { Product, withColour } from './product-link';
import { SUBTYPES } from './wardrobe-tools';

export const newId = () => `item-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
/**
 * Makes a garment of a shop's product and the picture found for it. A studio shot is ready as it is. Otherwise the garment
 * is taken off the photo here, so that it can already hang in its place while the studio makes its picture.
 * Undefined when it turns out to be no garment.
 */
export async function bringIn(product: Omit<Product, 'images'>, found: Found): Promise<Garment | undefined> {
  const seen = fromEvidence(found.evidence), category = product.category ?? seen.category ?? found.category;
  if (!category) return undefined;
  const said = product.category ? product.subtype : seen.subtype, subtype = said && SUBTYPES[category].includes(said) ? said : seen.category === category ? seen.subtype : undefined;
  const colorName = product.colorName ?? seen.colorName, color = COLORS.find(entry => entry.name === colorName) ?? COLORS[0];
  const cut = found.finished ? undefined : await removeBackground(found.image, category === 'Ayakkabılar', partOf(category)).catch(() => undefined);
  return {
    id: newId(), name: (product.name && withColour(product.name, product.shade ?? (seen.colorName === colorName ? seen.shade : colorName))) || (seen.category === category && seen.subtype === subtype && seen.colorName === colorName && seen.name ? seen.name : nameFor(colorName, subtype?.toLocaleLowerCase('tr') ?? PLAIN[category])), brand: product.brand ?? seen.brand, category, subtype, color: color.hex, colorName: color.name, fit: cutIn(product.name) ?? seen.fit ?? 'Düz', ...habits(subtype), ...usualWeather(subtype), fabric: product.fabric ?? seen.fabric ?? usualFabric(subtype), backdrop: 'Krem',
    image: persistPhoto(found.finished ?? cut ?? found.image), ...(found.finished || cut ? { cutout: true, originalImage: persistPhoto(found.image) } : {}), ...(found.finished ? { studio: true } : {}), worn: found.worn || undefined, shop: true,
  };
}
