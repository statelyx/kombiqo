import { Asset } from 'expo-asset';
import type { ExpoWebGLRenderingContext } from 'expo-gl';
import { Image, Platform } from 'react-native';
import type { Shape } from './cloth';
import type { Garment } from './domain';
import { photoUri } from './photos';
import { SMALL } from './small-pictures';
import { smallPhoto } from './small-photo';
import { starterFor } from './starters';

const ART = {
  tisort: require('../assets/garments/tisort.png'), cizgili: require('../assets/garments/cizgili.png'), gomlek: require('../assets/garments/gomlek.png'), triko: require('../assets/garments/triko.png'),
  blazer: require('../assets/garments/blazer.png'), mont: require('../assets/garments/mont.png'),
  pantolon: require('../assets/garments/pantolon.png'), jean: require('../assets/garments/jean.png'), sort: require('../assets/garments/sort.png'), etek: require('../assets/garments/etek.png'),
  elbise: require('../assets/garments/elbise.png'), sneaker: require('../assets/garments/sneaker.png'), loafer: require('../assets/garments/loafer.png'), bot: require('../assets/garments/bot.png'),
  canta: require('../assets/garments/canta.png'), sal: require('../assets/garments/sal.png'),
};
type Art = keyof typeof ART;
// Pieces without a photo get the drawing closest to their type, or to what their name says.
export function artFor(item: Pick<Garment, 'category' | 'subtype' | 'name'>): Art {
  const text = `${item.subtype ?? ''} ${item.name}`.toLocaleLowerCase('tr'), says = (...words: string[]) => words.some(word => text.includes(word));
  switch (item.category) {
    case 'Üstler': return says('çizgili') ? 'cizgili' : says('gömlek') ? 'gomlek' : says('triko', 'hırka', 'kazak', 'sweat', 'tunik') ? 'triko' : 'tisort';
    case 'Altlar': return says('etek') ? 'etek' : says('şort') ? 'sort' : says('jean', 'denim', 'kot') ? 'jean' : 'pantolon';
    case 'Dış giyim': return says('mont', 'kaban', 'palto', 'parka') ? 'mont' : 'blazer';
    case 'Elbiseler': return 'elbise';
    case 'Ayakkabılar': return says('bot', 'çizme') ? 'bot' : says('loafer', 'babet', 'topuklu', 'klasik') ? 'loafer' : 'sneaker';
    case 'Çantalar': return 'canta';
    default: return 'sal';
  }
}

export type Picture = { texture: WebGLTexture; aspect: number; drawn: boolean };
type GL = ExpoWebGLRenderingContext;
const drawings = new WeakMap<GL, Map<Art, Promise<Picture>>>();

async function upload(gl: GL, uri: string, drawn: boolean, known: { width: number; height: number } | undefined, now: (() => boolean) | undefined): Promise<Picture | undefined>;
async function upload(gl: GL, uri: string, drawn: boolean, known?: { width: number; height: number }): Promise<Picture>;
async function upload(gl: GL, uri: string, drawn: boolean, known?: { width: number; height: number }, now?: () => boolean): Promise<Picture | undefined> {
  let source: any, size = known;
  if (Platform.OS === 'web') {
    source = new (globalThis as any).Image(); source.src = uri; await source.decode();
    size = { width: source.naturalWidth, height: source.naturalHeight };
  } else {
    if (!uri.startsWith('file://')) throw new Error('Fotoğraf dosyası bulunamadı.');
    source = { localUri: uri };
    size ??= await Image.getSize(uri);
  }
  if (now && !now()) return;
  const texture = gl.createTexture()!;
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  return { texture, aspect: size.width / size.height, drawn };
}
function drawing(gl: GL, name: Art): Promise<Picture> {
  const known = drawings.get(gl) ?? new Map<Art, Promise<Picture>>();
  drawings.set(gl, known);
  let picture = known.get(name);
  if (!picture) {
    picture = Asset.fromModule(ART[name]).downloadAsync().then(asset => upload(gl, asset.localUri ?? asset.uri, true, { width: 512, height: 614 }));
    known.set(name, picture);
  }
  return picture;
}
const photoOf = (item: Garment) => item.category === 'Ayakkabılar' && !item.studio && item.preferredAngle === 'second' && item.secondImage ? item.secondImage : item.image;
/** The small picture of a piece, or nothing when only the full one exists. */
export async function loadSmall(gl: GL, item: Garment): Promise<Picture | undefined> {
  const photo = photoOf(item);
  try {
    if (photo) { const uri = await smallPhoto(photo); return uri ? await upload(gl, uri, false) : undefined; }
    const source = starterFor(item) !== undefined && SMALL[item.art!]; if (!source) return;
    const asset = await Asset.fromModule(source).downloadAsync();
    return await upload(gl, asset.localUri ?? asset.uri, false, asset.width && asset.height ? { width: asset.width, height: asset.height } : undefined);
  } catch { return; }
}
/** The full picture. `known` is its small copy, which has the same proportions. Opening it takes a moment: `now` says at the last instant whether this is still a good time. */
export async function loadTexture(gl: GL, item: Garment): Promise<Picture>;
export async function loadTexture(gl: GL, item: Garment, known: Picture | undefined, now: () => boolean): Promise<Picture | undefined>;
export async function loadTexture(gl: GL, item: Garment, known?: Picture, now?: () => boolean): Promise<Picture | undefined> {
  const photo = photoOf(item), size = known && { width: known.aspect, height: 1 };
  // A photo that cannot be read must not leave a gap on the line.
  if (photo) { try { return await upload(gl, photoUri(photo), false, size, now); } catch { /* fall back to the drawing */ } }
  const starter = starterFor(item);
  if (starter !== undefined) {
    const asset = await Asset.fromModule(starter).downloadAsync();
    return upload(gl, asset.localUri ?? asset.uri, false, asset.width && asset.height ? { width: asset.width, height: asset.height } : undefined, now);
  }
  return drawing(gl, artFor(item));
}

/** The shop tag that hangs from a new piece. */
export async function loadTag(gl: GL): Promise<Picture> {
  const asset = await Asset.fromModule(require('../assets/tag-new.png')).downloadAsync();
  return upload(gl, asset.localUri ?? asset.uri, false, { width: 300, height: 480 });
}

type Line = { points: [number, number][]; width: number };
// Hanger hook: most of a circle over the line, then the neck.
const HOOK: [number, number][] = [...Array.from({ length: 15 }, (_, i): [number, number] => { const a = Math.PI * (1.08 - i / 14 * 1.42); return [Math.cos(a) * .04, -.006 + Math.sin(a) * .04]; }), [.022, -.052], [.006, -.07], [0, -.095], [0, -.2]];
// Shoes, bags and small things stand on a plinth. Only what is worn on the body, or folded over a line, hangs.
export function stands(item: Pick<Garment, 'category' | 'subtype' | 'name' | 'image'>): boolean {
  if (item.category === 'Ayakkabılar' || item.category === 'Çantalar') return true;
  return item.category === 'Aksesuarlar' && !!item.image && !/şal|atkı|eşarp|fular|kravat|kemer|scarf/.test(`${item.subtype ?? ''} ${item.name}`.toLocaleLowerCase('tr'));
}
// Empty space under the sole or the base in our own drawings, as a share of the picture's height.
const UNDER = { shoe: .21, bag: .06 };
/** A photo that still has its background hangs like a print. */
export const isFramed = (item: Garment, picture: Pick<Picture, 'drawn'>) => !picture.drawn && !item.cutout && starterFor(item) === undefined;
// How a piece hangs or stands: the size of its cloth, where it starts from the line or the plinth, and what holds it.
export function hangFor(item: Garment, picture: Pick<Picture, 'aspect' | 'drawn'>): { shape: Shape; strings: Line[]; stand?: boolean } {
  const { aspect } = picture;
  if (stands(item)) {
    const width = Math.min(picture.drawn ? .95 : .82, (picture.drawn ? 1.15 : .8) * aspect), height = width / aspect, under = picture.drawn ? item.category === 'Çantalar' ? UNDER.bag : UNDER.shoe : .01;
    return { shape: { width, height, top: height * (1 - under), stiff: true }, strings: [], stand: true };
  }
  // A studio picture brings its own hanger: the top of its hook, in the middle of the picture, goes over the line.
  if ((item.studio || starterFor(item) !== undefined) && !picture.drawn) {
    // A long coat or dress may reach closer to the floor; held to the height of a shirt it would look like a child's.
    const long = ['Dış giyim', 'Elbiseler'].includes(item.category) ? Math.max(0, Math.min(1, (.68 - aspect) / .08)) * .07 : 0, width = Math.min(1.05, (1.34 + long) * aspect);
    return { shape: { width, height: width / aspect, top: .026, stiff: false }, strings: [] };
  }
  const width = Math.min(1, 1.2 * aspect), height = width / aspect, framed = isFramed(item, picture);
  const upper = ['Üstler', 'Dış giyim', 'Elbiseler'].includes(item.category);
  const shape = (top: number): Shape => ({ width, height, top, stiff: framed });
  if (upper && !framed) {
    const top = picture.drawn ? -.155 : -.22, reach = item.category === 'Elbiseler' ? .15 : Math.min(.27, width * .32);
    return { shape: shape(top), strings: [{ points: HOOK, width: .009 }, { points: [[-reach, -.33], [-reach * .5, -.27], [0, -.2], [reach * .5, -.27], [reach, -.33]], width: .015 }] };
  }
  if (picture.drawn && item.category !== 'Altlar') return { shape: shape(.075), strings: [] };
  // Trousers, skirts and photos with a background hang from two clips.
  const top = picture.drawn ? -.14 : -.2, reach = picture.drawn ? .2 : width * .36;
  return { shape: shape(top), strings: [{ points: HOOK, width: .009 }, { points: [[-reach - .05, -.2], [reach + .05, -.2]], width: .013 }, ...[-reach, reach].map(x => ({ points: [[x, -.18], [x, -.255]] as [number, number][], width: .024 }))] };
}
