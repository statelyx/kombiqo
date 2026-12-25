import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { AppData, Garment } from './domain';
import { GarmentArt } from './garment-art';
import { s, Section } from './page-ui';
import { StatsView } from './stats-view';
import { buyingIdeas } from './stylist';
import { C, T } from './theme';
import { forgotten } from './wardrobe-tools';

function Row({ item, detail, action, onAction, onPress }: { item: Garment; detail: string; action?: string; onAction?: () => void; onPress: () => void }) {
  return <View style={s.line}><Pressable accessibilityRole="button" accessibilityLabel={`${item.name}, parçayı aç`} onPress={onPress} style={s.lineMain}><View style={{ width: 54, height: 62, borderRadius: T.r(13), overflow: 'hidden', backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' }}><GarmentArt item={item} size={48} /></View><View style={{ flex: 1 }}><Text style={s.lineTitle}>{item.name}</Text><Text style={s.muted}>{detail}</Text></View></Pressable>
    {action && <Pressable accessibilityRole="button" accessibilityLabel={`${item.name}, ${action.toLocaleLowerCase('tr')}`} onPress={onAction} style={s.lineAction}><Text style={s.link}>{action}</Text></Pressable>}</View>;
}
/** What the wardrobe tells: what waits in the wash, what is forgotten, and the numbers. */
export function Insight({ data, onGarment, onCombine, onClean }: { data: AppData; onGarment: (item: Garment) => void; onCombine: (item: Garment) => void; onClean: (item: Garment) => void }) {
  const wash = data.items.filter(item => item.laundry), waiting = forgotten(data.items);
  const ideas = useMemo(() => buyingIdeas(data.items, data.preferences, data.profile), [data.items, data.preferences, data.profile]);
  return <>
    {wash.length > 0 && <View style={{ marginBottom: 4 }}><Text accessibilityRole="header" style={[T.title(23), { color: C.ink }]}>Çamaşırda</Text>{wash.map(item => <Row key={item.id} item={item} detail="Kombinlerde önerilmiyor" action="Temiz" onAction={() => onClean(item)} onPress={() => onGarment(item)} />)}</View>}
    {waiting.length > 0 && <Section title="Yeniden keşfet" note="Hiç giymediklerin ve en uzun süredir bekleyenler.">{waiting.map(item => <Row key={item.id} item={item} detail={item.wearCount ? `${item.wearCount} kez giydin` : 'Henüz giymedin'} action="Kombin yap" onAction={() => onCombine(item)} onPress={() => onGarment(item)} />)}</Section>}
    {ideas.length > 0 && <Section title="Dolabını açacak parçalar" note="Bir şey alacaksan önce bunlara bak: dolabındakilerle en çok yeni kombini bunlar kuruyor.">{ideas.map(({ name, looks, item }) => <View key={name} style={[s.line, { gap: 14, paddingVertical: 11 }]}><View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: item.color, borderWidth: 1, borderColor: C.line }} /><View style={{ flex: 1 }}><Text style={s.lineTitle}>{name}</Text><Text style={s.muted}>{looks} yeni kombin</Text></View></View>)}</Section>}
    <Section title="Rakamlarla dolabın"><StatsView items={data.items} onSelect={onGarment} /></Section>
  </>;
}
