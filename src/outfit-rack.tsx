import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Garment, Outfit } from './domain';
import { GarmentArt } from './garment-art';
import { below, Rail } from './rail';
import { displayed } from './studio';
import { STAGE, T } from './theme';
import { typeOf } from './wardrobe-tools';

const ORDER = ['Dış giyim', 'Üstler', 'Elbiseler', 'Altlar'];
const short = (item: Garment) => ['Etek', 'Şort'].includes(item.subtype ?? '');
// Height of a hanging piece as a share of the scene, and its width as a share of that height.
const shape = (item: Garment): [number, number] => item.category === 'Altlar' ? (short(item) ? [.52, .8] : [.84, .42]) : item.category === 'Elbiseler' ? [.84, .62] : item.category === 'Dış giyim' ? [.66, .78] : [.62, .76];

// A cut-out photo has no hanger and fills its frame, unlike our product pictures: drawn at the same size it would look much larger.
const bare = (item: Garment) => !!displayed(item).image && !item.studio;
const BARE = .8;
// Boots fill the height of their picture, so they are set higher or the floor would cut their soles.
const TALL = ['Bot', 'Postal', 'Trekking botu', 'Çizme'];

export const partsOf = (outfit: Outfit, items: Garment[]) => outfit.itemIds.flatMap(id => items.find(item => item.id === id) ?? []);

/** An outfit the way a shop shows it: clothes side by side on their hangers, shoes and bag on the floor. */
export function OutfitRack({ parts, height, onSelect, label, plain }: { parts: Garment[]; height: number; onSelect?: (item: Garment) => void; label?: string; /** Without its own wall and floor, for a page that already is one. */ plain?: boolean }) {
  const [width, setWidth] = useState(0);
  const hung = ORDER.flatMap(category => parts.filter(item => item.category === category)), floor = parts.filter(item => !ORDER.includes(item.category));
  const natural = hung.map(item => { const [tall, wide] = shape(item); return tall * wide * height; });
  // The rail climbs to the right, as it does in the wardrobe.
  const rise = hung.length > 1 ? height * .075 : 0;
  // Four pieces on one rail overlap a little, the first in front, so that each stays large enough to be seen.
  const room = width * .95, sum = natural.reduce((total, value) => total + value, 0), lap = hung.length > 3 ? 1.36 : hung.length === 3 ? 1.06 : 1, scale = Math.min(1, room * lap / (sum || 1));
  const tight = sum * scale > room, gap = !hung.length ? 0 : tight ? (room - sum * scale) / (hung.length - 1) : (width - sum * scale) / (hung.length + 1);
  let x = tight ? width * .025 - gap : 0;
  const places = hung.map((item, index) => { const tall = shape(item)[0] * height * scale, wide = natural[index] * scale, left = x + gap; x = left + wide; const own = bare(item) ? tall * BARE : tall; return { item, size: own / 1.2, left: left + wide / 2 - own / 2.4, top: height * .045 + rise * below((left + wide / 2) / width) + (tall - own) * .55 }; });
  // Shoes stand below the tops, and beside a dress or trousers that reach the floor.
  const long = hung.length === 1, size = Math.min(height * .42, width * (long ? .32 : .33));
  const standing = floor.map((item, index) => { const own = index ? size * .62 : size; return { item, size: own, left: long ? width * .97 - size - index * own * .3 : width * .05 + (index ? size * .9 + (index - 1) * own * .8 : 0), top: height * .965 - own * (item.category !== 'Ayakkabılar' ? 1.16 : TALL.includes(typeOf(item) ?? '') ? 1.07 : .92) }; });
  return <View accessible={!onSelect} accessibilityLabel={onSelect ? undefined : label ?? parts.map(item => item.name).join(', ')} onLayout={event => setWidth(event.nativeEvent.layout.width)} style={{ height, borderRadius: T.r(Math.min(24, height / 7)), overflow: 'hidden', backgroundColor: plain ? 'transparent' : STAGE.wall }}>
    {!plain && <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '27%', backgroundColor: STAGE.floor }} />}
    {hung.length > 0 && <View style={{ position: 'absolute', left: 0, right: 0, top: height * .045 + 2 - Math.max(3, height * .0145) / 2 }}><Rail rise={rise} width={width} color={STAGE.line} thick={Math.max(3, height * .0145)} /></View>}
    {width > 0 && [...places.reverse(), ...standing].map(place => <Pressable key={place.item.id} disabled={!onSelect} accessibilityRole={onSelect ? 'button' : undefined} accessibilityLabel={onSelect ? `${place.item.name}, parçayı aç` : undefined} onPress={() => onSelect?.(place.item)} style={{ position: 'absolute', left: place.left, top: place.top }}><GarmentArt item={{ ...place.item, backdrop: place.item.cutout ? 'Şeffaf' : place.item.backdrop }} size={place.size} lifted /></Pressable>)}
  </View>;
}
