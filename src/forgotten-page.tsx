import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { prettyDate } from './day-date';
import { AppData, Garment, Outfit } from './domain';
import { freshOutfits, Waiting } from './forgotten';
import { GarmentArt } from './garment-art';
import { OutfitRack, partsOf } from './outfit-rack';
import { Big, FullPage, Line, s } from './page-ui';
import type { Conditions } from './stylist';
import { C, T } from './theme';

export const waitText = ({ days, never }: Waiting) => never ? `${days} gündür dolabında, giydiğini hiç işaretlemedin` : `${days} gündür giymedin`;
type Props = { data: AppData; pieces: Waiting[]; start?: string; weather?: Conditions; onClose: () => void; onPlace: (outfit: Outfit) => void; onOpen: (outfit: Outfit) => void; onGarment: (item: Garment) => void; onRest: (item: Garment) => void };

/** One forgotten piece at a time, with three outfits it has not been seen in yet. */
export function ForgottenPage({ data, pieces, start, weather, onClose, onPlace, onOpen, onGarment, onRest }: Props) {
  const [chosen, setChosen] = useState(start), [shown, setShown] = useState<string[]>([]);
  const entry = pieces.find(({ item }) => item.id === chosen) ?? pieces[0], item = entry?.item;
  const fresh = useMemo(() => item ? freshOutfits(data, item, { weather, shown }) : [], [data, item?.id, weather, shown]);
  const more = useMemo(() => fresh.length === 3 && freshOutfits(data, item!, { weather, shown: [...shown, ...fresh.map(outfit => outfit.id)], count: 1 }).length > 0, [fresh]);
  const pick = (id?: string) => { setChosen(id); setShown([]); };
  if (!entry) return <FullPage title="Unuttukların" onClose={onClose}><View style={[s.panel, { padding: 20, gap: 6 }]}><Text style={[T.title(24), { color: C.ink }]}>Unuttuğun parça kalmadı</Text><Text style={s.muted}>Uzun süre giymediğin bir parça olursa burada üç yeni kombinle çıkar.</Text></View></FullPage>;
  return <FullPage title="Unuttukların" onClose={onClose}>
    {pieces.length > 1 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingBottom: 16 }}>{pieces.map(({ item: piece }) => { const on = piece.id === item.id; return <Pressable key={piece.id} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={piece.name} onPress={() => pick(piece.id)} style={{ width: 66, height: 78, borderRadius: T.r(15), borderWidth: 2, borderColor: on ? C.ink : 'transparent', backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}><GarmentArt item={piece} size={56} /></Pressable>; })}</ScrollView>}
    <Pressable accessibilityRole="button" accessibilityLabel={`${item.name}, parçayı aç`} onPress={() => onGarment(item)} style={[s.panel, { flexDirection: 'row', alignItems: 'center', gap: 16 }]}>
      <View style={{ width: 118, height: 136, alignItems: 'center', justifyContent: 'center' }}><GarmentArt item={item} size={112} tile={C.tile} /></View>
      <View style={{ flex: 1, gap: 4 }}><Text accessibilityRole="header" style={[T.title(25), { color: C.ink }]}>{item.name}</Text><Text style={s.text}>{waitText(entry)}</Text>{item.lastWorn && <Text style={s.muted}>Son giydiğin gün: {prettyDate(item.lastWorn)}</Text>}</View>
    </Pressable>
    <Text accessibilityRole="header" style={[T.title(23), { color: C.ink, marginTop: 26 }]}>{!fresh.length ? 'Şimdilik yeni kombin çıkmadı' : fresh.length === 3 ? 'Onunla üç yeni kombin' : fresh.length === 2 ? 'Onunla iki yeni kombin' : 'Onunla yeni bir kombin'}</Text>
    <Text style={s.muted}>{fresh.length === 3 ? 'Hiçbirini daha önce kaydetmedin veya planlamadın.' : fresh.length ? 'Temiz parçalarınla bu kadarı çıktı. Dolabın büyüdükçe artar.' : 'Yanına uyan temiz bir üst, alt ve ayakkabı olunca burada görünür. Parçanın kullanım alanları da öneriyi etkiler.'}</Text>
    <View style={{ gap: 26, marginTop: 14 }}>{fresh.map(outfit => <View key={outfit.id}><OutfitRack parts={partsOf(outfit, data.items)} height={240} />
      <Text style={[T.title(20), { color: C.ink, marginTop: 12 }]}>{outfit.title}</Text><Text style={s.muted}>{outfit.reason}</Text>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}><Big flex={1} label="Güne koy" icon="calendar-outline" onPress={() => onPlace(outfit)} /><Big flex={1} secondary label="Düzenle" onPress={() => onOpen(outfit)} /></View></View>)}</View>
    <View style={{ marginTop: 20 }}>
      {(more || shown.length > 0) && <Line icon="shuffle-outline" title={more ? 'Başka kombinler göster' : 'Baştan göster'} onPress={() => setShown(more ? [...shown, ...fresh.map(outfit => outfit.id)] : [])} />}
      <Line icon="moon-outline" title="Bu parçayı şimdilik gösterme" detail="Bir ay boyunca burada çıkmaz, kombinlere girmeye devam eder" onPress={() => { pick(undefined); onRest(item); }} last />
    </View>
  </FullPage>;
}
