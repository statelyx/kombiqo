import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppData, CATEGORIES, Category, Garment, Outfit } from './domain';
import { Chip } from './feature-ui';
import { GarmentArt } from './garment-art';
import { basketOf, cleanLeft, loads, setLaundry, washable, washDue, wearsSinceWash } from './laundry';
import { partsOf } from './outfit-rack';
import { Big, BottomSheet, FullPage, Line, Section, s } from './page-ui';
import { C, T } from './theme';

const LEFT: Partial<Record<Category, string>> = { 'Üstler': 'üst', 'Altlar': 'alt', Elbiseler: 'elbise' };
const worn = (item: Garment) => { const times = wearsSinceWash(item); return times ? `Yıkamadan beri ${times} kez giydin` : item.category; };

function Tile({ item, label, icon, onPress }: { item: Garment; label: string; icon: 'checkmark' | 'add'; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`${item.name}, ${label}`} onPress={onPress} style={({ pressed }) => ({ width: '31%', gap: 5, opacity: pressed ? .6 : 1 })}>
    <View style={{ aspectRatio: .86, borderRadius: T.r(16), borderWidth: 1, borderColor: C.line, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}><GarmentArt item={item} size={74} />
      <View style={{ position: 'absolute', right: 6, top: 6, width: 26, height: 26, borderRadius: 13, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={icon} size={16} color={C.coral} /></View></View>
    <Text numberOfLines={2} style={[s.muted, { textAlign: 'center' }]}>{item.name}</Text>
  </Pressable>;
}
const Grid = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: '3.5%', rowGap: 14 }}>{children}</View>;

/** The laundry basket: what waits for the wash, sorted into loads, and what could join it. */
export function LaundryPage({ data, onChange, onClose }: { data: AppData; onChange: React.Dispatch<React.SetStateAction<AppData>>; onClose: () => void }) {
  const [washed, setWashed] = useState<string[]>([]), [adding, setAdding] = useState(false), [category, setCategory] = useState<Category>('Üstler');
  const basket = basketOf(data.items), left = cleanLeft(data.items), due = data.items.filter(washDue), clean = data.items.filter(item => !item.laundry && !item.wanted);
  const move = (items: Garment[], laundry: boolean) => { const ids = items.map(item => item.id); onChange(previous => setLaundry(previous, ids, laundry)); setWashed(laundry ? [] : ids); };
  const offered = CATEGORIES.filter(value => clean.some(item => item.category === value)), shown = offered.includes(category) ? category : offered[0];
  return <FullPage title="Kirli sepeti" onClose={onClose} footer={basket.length > 0 && <View style={{ paddingHorizontal: 22, paddingVertical: 10, borderTopWidth: 1, borderColor: C.line }}><Big label={basket.length > 1 ? `${basket.length} parçanın hepsi temiz` : 'Temizlendi'} icon="checkmark" onPress={() => move(basket, false)} /></View>}>
    {basket.length > 0 ? <><Text style={[T.title(27), { color: C.ink }]}>{basket.length} parça yıkanmayı bekliyor</Text>
      <Text style={[s.muted, { marginTop: 4 }]}>Temizlenene kadar kombinlerinde önerilmezler. Temizlenen parçaya dokun, askısına dönsün.</Text>
      {left.length > 0 && <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>{left.map(({ category: kind, count }) => <View key={kind} accessible style={[s.panel, { flex: 1, paddingVertical: 12 }]}><Text style={[T.title(26), { color: count < 3 ? C.coral : C.ink }]}>{count}</Text><Text style={s.muted}>temiz {LEFT[kind]} kaldı</Text></View>)}</View>}</>
      : <View style={[s.panel, { padding: 20, gap: 6 }]}><Text style={[T.title(24), { color: C.ink }]}>{washed.length ? 'Hepsi tertemiz.' : 'Sepetin boş.'}</Text><Text style={s.muted}>{washed.length ? 'Parçaların yeniden kombinlerinde.' : 'Kirlenen parçayı buraya at. Temizlenene kadar sana önerilmez.'}</Text></View>}
    {washed.length > 0 && <Line icon="arrow-undo-outline" title={`${washed.length} parça dolabına döndü`} action="Geri al" onAction={() => { onChange(previous => setLaundry(previous, washed, true)); setWashed([]); }} last />}
    {loads(basket).map(load => <Section key={load.name} title={load.name} note={load.note}>
      <Grid>{load.items.map(item => <Tile key={item.id} item={item} label="temizlendi" icon="checkmark" onPress={() => move([item], false)} />)}</Grid>
      {load.items.length > 1 && <Pressable accessibilityRole="button" accessibilityLabel={`${load.name}, hepsi temizlendi`} onPress={() => move(load.items, false)} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={s.link}>Bu {load.items.length} parça temizlendi</Text></Pressable>}
    </Section>)}
    {due.length > 0 && <Section title="Yıkama vakti gelmiş olabilir" note="Son yıkamadan beri kaç kez giydiğine göre.">{due.map((item, index) => <Line key={item.id} title={item.name} detail={worn(item)} action="Sepete at" actionLabel={`${item.name}, sepete at`} onAction={() => move([item], true)} last={index === due.length - 1} />)}</Section>}
    {clean.length > 0 && <View style={{ marginTop: 20 }}><Line icon="add-outline" title="Sepete parça at" detail={adding ? 'Kirlenen parçaya dokun' : 'Dolabından seç'} action={adding ? 'Kapat' : undefined} onAction={() => setAdding(false)} onPress={adding ? undefined : () => setAdding(true)} last />
      {adding && <><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 10 }}>{offered.map(value => <Chip key={value} label={value} selected={shown === value} onPress={() => setCategory(value)} />)}</ScrollView>
        <Grid>{clean.filter(item => item.category === shown).map(item => <Tile key={item.id} item={item} label="sepete at" icon="add" onPress={() => move([item], true)} />)}</Grid></>}</View>}
  </FullPage>;
}

/** After a day: which of the worn pieces go in the basket. Those that are due are already ticked. */
export function UndressSheet({ outfit, data, onClose, onDone }: { outfit: Outfit; data: AppData; onClose: () => void; onDone: (ids: string[]) => void }) {
  const parts = partsOf(outfit, data.items).filter(item => !item.laundry && !['Ayakkabılar', 'Çantalar'].includes(item.category)).sort((a, b) => Number(washable(b)) - Number(washable(a)));
  const [chosen, setChosen] = useState(() => parts.filter(washDue).map(item => item.id));
  return <BottomSheet title="Hangileri kirlendi?" note="Sepete attığın parça temizlenene kadar önerilmez. Kalanlar askısına döner." onClose={onClose}>
    <View>{parts.map(item => { const on = chosen.includes(item.id); return <Pressable key={item.id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={item.name} onPress={() => setChosen(now => on ? now.filter(id => id !== item.id) : [...now, item.id])} style={[s.line, { gap: 13, minHeight: 72 }]}>
      <View style={{ width: 50, height: 58, borderRadius: T.r(13), overflow: 'hidden', backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' }}><GarmentArt item={item} size={44} /></View>
      <View style={{ flex: 1 }}><Text style={s.lineTitle}>{item.name}</Text><Text style={s.muted}>{worn(item)}</Text></View><Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={25} color={on ? C.coral : C.rail} /></Pressable>; })}</View>
    <Big label={chosen.length ? `${chosen.length} parçayı sepete at` : 'Parça seç'} icon="basket-outline" disabled={!chosen.length} onPress={() => onDone(chosen)} />
  </BottomSheet>;
}
