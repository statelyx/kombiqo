import { nameFor } from './analysis-domain';
import { AppData, Category, COLORS, Fit, Garment, Occasion, OCCASIONS, Outfit, recommend, tastes } from './domain';
import { habits } from './habits';
import { Conditions, traits, unwearable } from './stylist';
import { isRaw, SUBTYPES, typeOf } from './wardrobe-tools';

// What a friend who knows the wardrobe would say before the person pays: is there one like it already, and what does it go with.

/** A product as far as it is known. The advice waits until `category`, `subtype` and `colorName` are there: nothing is guessed. */
export type Thought = { name?: string; brand?: string; category?: Category; subtype?: string; colorName?: string; /** Absent when nobody said how it is cut. */ fit?: Fit; image?: string; originalImage?: string; cutout?: boolean; studio?: boolean };
export type Likeness = { item: Garment; /** Nothing that is known tells the two apart. */ twin: boolean; note: string };
export type Idea = { outfit: Outfit; season: string; /** It comes up by itself among the best the wardrobe can do, without asking for the product. */ best: boolean };
export type Advice = {
  /** The person has no pieces of their own yet, so the sample wardrobe answered. */ sample: boolean;
  alike: Likeness[];
  /** Different outfits, told apart by the clothes and shoes in them. Plain ones are only filled in when there is nothing better. */ ideas: Idea[]; plain: boolean;
  /** The search stops at a number of outfits, so there may be more. */ more: boolean;
  /** Pieces of their own it is worn with most. */ partners: Garment[];
  /** Pieces of the same category that say too little to be compared, or a product that does. */ unsure: boolean;
  /** What the wardrobe lacks for any outfit with it: not the product's fault. */ lacks: string[];
  /** The wardrobe the ideas are made from, the product included. */ items: Garment[];
};
export const THOUGHT = 'almadan-once';

/** Types that have to be known before anything is said. A dress, a bag or a belt says enough by its category. */
export const needsType = (category: Category) => ['Üstler', 'Altlar', 'Dış giyim', 'Ayakkabılar'].includes(category);
export const isComplete = (thought: Thought) => !!thought.category && !!thought.colorName && (!needsType(thought.category) || !!thought.subtype);

/** Shops put the cut in the name. */
export function cutIn(name = ''): Fit | undefined {
  const text = ` ${name.toLocaleLowerCase('tr').replace(/[^\p{L}]+/gu, ' ')} `;
  return / (oversize|oversized|bol|wide|baggy|loose|relaxed|geniş|balon) /.test(text) ? 'Bol' : / (slim|skinny|dar|fitted) /.test(text) ? 'Dar' : / (regular|straight|düz) (fit|kesim|leg) | düz paça /.test(text) ? 'Düz' : undefined;
}
export function candidateOf(thought: Thought): Garment {
  const category = thought.category!, colour = COLORS.find(entry => entry.name === thought.colorName) ?? COLORS[0];
  return {
    id: THOUGHT, name: thought.name?.trim() || nameFor(colour.name, (thought.subtype ?? category).toLocaleLowerCase('tr')), category, subtype: thought.subtype && SUBTYPES[category].includes(thought.subtype) ? thought.subtype : undefined,
    brand: thought.brand, color: colour.hex, colorName: colour.name, fit: thought.fit ?? 'Düz', styles: habits(thought.subtype).styles, occasions: habits(thought.subtype).occasions,
    image: thought.image, originalImage: thought.originalImage, cutout: thought.cutout, studio: thought.studio,
  };
}

const NEAR = [['Siyah', 'Lacivert'], ['Beyaz', 'Ekru'], ['Kırmızı', 'Bordo']];
/** The kind a piece surely has. One saved without a type and with a name that does not say it cannot be compared. */
function sureKind(item: Garment): string | undefined {
  const { kind, text } = traits(item), type = typeOf(item);
  if (kind === 'ek') return type;
  if (type || !['tisort', 'kumas', 'ceket', 'sneaker'].includes(kind)) return kind;
  return /tişört|t-?shirt|pantolon|ceket|sneaker|spor ayakkabı/.test(text) ? kind : undefined;
}
const CLOTH = /süet|nubuk|kadife|saten|ipek|keten|deri|denim|yün|kaşmir|tüvit|fitilli/;
/** Compares what is known about two pieces: kind, colour, fabric, pattern, cut. It never looks at the photos, and must not say it does. */
export function likeness(thought: Garment, item: Garment, fit?: Fit): Likeness | undefined {
  const kind = sureKind(thought);
  if (thought.category !== item.category) return undefined;
  if (thought.category === 'Çantalar' && thought.colorName === item.colorName && (!kind || !sureKind(item))) return { item, twin: false, note: 'Aynı renkte bir çanta' };
  if (!kind || kind !== sureKind(item)) return undefined;
  const a = traits(thought), b = traits(item), types = [typeOf(thought), typeOf(item)], sameType = !types[0] || !types[1] || types[0] === types[1];
  if (thought.colorName !== item.colorName) return sameType && a.pattern === b.pattern && NEAR.some(pair => pair.includes(thought.colorName) && pair.includes(item.colorName)) ? { item, twin: false, note: `Aynı tür, yakın renk: ${item.colorName.toLocaleLowerCase('tr')}` } : undefined;
  const cut = !!fit && item.category !== 'Ayakkabılar' && kind !== 'ek' && fit !== item.fit;
  const cloth = [a.text, b.text].map(text => text.match(CLOTH)?.[0]), apart = [!sameType && 'türü', cloth[0] !== cloth[1] && 'kumaşı', a.pattern !== b.pattern && 'deseni', cut && 'kesimi'].filter((word): word is string => !!word);
  // A name that is silent about the cloth or the pattern does not prove a difference.
  const told = !sameType || cut || (!!cloth[0] && !!cloth[1] && cloth[0] !== cloth[1]) || (!!a.pattern && !!b.pattern && a.pattern !== b.pattern);
  return { item, twin: !apart.length, note: apart.length ? `Aynı renk, ${apart.join(' ve ')} farklı${told && apart.length === 1 ? '' : ' olabilir'}` : 'Aynı tür, aynı renk' };
}

/** A year in Türkiye in three days: a summer dress asked about in December is judged in summer. */
const YEAR: [string, Conditions][] = [['Soğuk günler', { temperature: 6 }], ['Ilık günler', { temperature: 17 }], ['Sıcak günler', { temperature: 27 }]];
const LIMIT = 12;

export async function adviseOn(data: AppData, thought: Thought, pause: () => Promise<void> = async () => {}): Promise<Advice> {
  const candidate = candidateOf(thought), own = data.items.filter(item => !item.demo && !item.wanted), sample = !own.length;
  const wardrobe = sample ? data.items.filter(item => !item.wanted) : own;
  const alike = wardrobe.flatMap(item => likeness(candidate, item, thought.fit) ?? []).sort((a, b) => Number(b.twin) - Number(a.twin));
  const unsure = !sureKind(candidate) || wardrobe.some(item => item.category === candidate.category && !sureKind(item));
  // A piece in the wash, or one still waiting for its picture, is owned all the same.
  const usable = wardrobe.map(item => item.laundry || isRaw(item) ? { ...item, laundry: false, cutout: true } : item), has = (category: Category) => candidate.category === category || usable.some(item => item.category === category);
  const lacks = [...(has('Elbiseler') || (has('Üstler') && has('Altlar')) ? [] : [...(has('Üstler') ? [] : ['üst']), ...(has('Altlar') ? [] : ['alt'])]), ...(has('Ayakkabılar') ? [] : ['ayakkabı'])];
  // A top still needs trousers when the only other way out is a dress it is not part of.
  if (candidate.category === 'Üstler' && !has('Altlar') && !lacks.includes('alt')) lacks.unshift('alt');
  if (candidate.category === 'Altlar' && !has('Üstler') && !lacks.includes('üst')) lacks.unshift('üst');
  const found = new Map<string, Idea>(), dull = new Map<string, Idea>();
  let more = false;
  if (!lacks.length) {
    const worn = YEAR.filter(([, weather]) => !unwearable(candidate, weather)), usual = candidate.occasions, all = { ...candidate, occasions: [...OCCASIONS], cutout: true };
    const category = new Map([...usable, all].map(item => [item.id, item.category]));
    const extra = ['Çantalar', 'Aksesuarlar'].includes(candidate.category), coat = ['Dış giyim', 'Elbiseler'].includes(candidate.category);
    const colours = new Map(usable.map(item => [item.id, item.colorName]));
    const look = async (occasions: Occasion[]) => {
      for (const occasion of occasions) for (const [season, weather] of worn) {
        await pause();
        const ask = (pinned?: string) => recommend([...usable, all], tastes(data), occasion, [], [], data.feedback, data.profile?.brands, { pinned, profile: data.profile, weather }).filter(outfit => outfit.itemIds.includes(candidate.id));
        // First the outfits it wins a place in, then the ones that can be made when it has to be there.
        const chosen = extra ? [] : ask();
        await pause();
        const outfits = ask(candidate.id);
        for (const [index, outfit] of [...chosen, ...outfits].entries()) {
          // The stylist adds a bag to any outfit when told to; it belongs there when its colour comes back.
          if (extra && !outfit.itemIds.some(id => colours.get(id) === candidate.colorName)) continue;
          // Another coat or bag does not make another outfit, unless that is what is being bought.
          const key = outfit.itemIds.filter(id => id === candidate.id || !['Çantalar', ...(coat ? [] : ['Dış giyim'])].includes(category.get(id)!)).sort().join('|'), into = outfit.direction ? found : dull;
          if (!into.has(key)) into.set(key, { outfit, season, best: index < chosen.length });
          else if (index < chosen.length) into.get(key)!.best = true;
        }
        if (outfits.length >= LIMIT) more = true;
      }
    };
    await look(usual);
    if (!found.size) await look(OCCASIONS.filter(occasion => !usual.includes(occasion)));
  }
  const plain = !found.size && dull.size > 0, ideas = [...(plain ? dull : found).values()].sort((a, b) => Number(b.best) - Number(a.best)), times = new Map<string, number>();
  for (const { outfit } of ideas) for (const id of outfit.itemIds) if (id !== candidate.id) times.set(id, (times.get(id) ?? 0) + 1);
  const items = [...wardrobe, candidate], partners = [...times].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id]) => wardrobe.find(item => item.id === id)!);
  return { sample, alike, ideas, plain, more: more && ideas.length >= LIMIT, partners, unsure, lacks, items };
}

/** The answer in one line and the reason in the next. It advises for the person, never for the shop. */
export function verdict({ alike, ideas, plain, more, lacks, sample, unsure, items }: Advice): { title: string; text: string } {
  const twins = alike.filter(entry => entry.twin).length, whose = sample ? 'Örnek dolapla' : 'Dolabınla', best = ideas.filter(idea => idea.best).length;
  const kind = items.find(item => item.id === THOUGHT)!.category, makes = `${whose} ${more ? 'en az ' : ''}${ideas.length} ${plain ? 'sade ' : ''}kombin oluyor`;
  // How it does against what the wardrobe can already do. A bag is not chosen that way, and a dress stands apart from tops and trousers.
  const rank = ['Çantalar', 'Aksesuarlar', 'Elbiseler'].includes(kind) || plain || !ideas.length ? '' : best ? best === ideas.length ? ideas.length === 1 ? 'Bu kombin, dolabının en iyileri arasına giriyor.' : 'Hepsi dolabının en iyi kombinleri arasına giriyor.' : `${best === 1 ? 'Biri' : `${best} tanesi`} dolabının en iyi kombinleri arasına giriyor.` : 'Uyuyor ama dolabının en iyi kombinlerine girmiyor; onsuz da güçlü seçeneklerin var.';
  if (twins) return { title: twins === 1 ? 'Buna çok benzer bir parçan var' : `Buna çok benzer ${twins} parçan var`, text: `${ideas.length ? `${makes}. Ama almadan` : 'Almadan'} önce ${twins === 1 ? 'aşağıdaki parçana' : 'aşağıdaki parçalarına'} bak: aynı işi görüyorsa paran cebinde kalsın.` };
  if (lacks.length) return { title: 'Bunu söylemek için erken', text: `Kombin kurabilmem için dolabında ${lacks.map(word => word === 'ayakkabı' ? word : `${word} giyim`).join(' ve ')} yok. Kıyafetlerini ekledikçe daha doğru yanıt veririm.` };
  if (!ideas.length) return { title: `${whose} kombin olmuyor`, text: 'Dolabındakilerle iyi duran bir eşleşme bulamadım. Alırsan yanına başka bir parça daha gerekebilir.' };
  if (plain) return { title: makes, text: 'Uyuyor ama dolabına farklı bir görünüm katmıyor.' };
  const near = alike.length ? 'Aşağıdaki benzerine de bir bak.' : sample ? 'Bu yanıt örnek parçalara göre; kendi kıyafetlerini ekleyince sana göre olur.' : unsure ? '' : 'Dolabında benzeri de yok.';
  return { title: makes, text: [rank, ideas.length < 4 && 'Az sayıda parçanla uyuyor, sık giyeceksen düşün.', near].filter(Boolean).join(' ') };
}
