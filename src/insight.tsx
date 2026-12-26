import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { AppData, Garment } from './domain';
import { GarmentArt } from './garment-art';
import { waitText } from './forgotten-page';
import { forgottenPieces, Waiting } from './forgotten';
import { basketOf, washDue } from './laundry';
import { Line, s, Section } from './page-ui';
import { StatsView } from './stats-view';
import { buyingIdeas } from './stylist';
import { C, T } from './theme';
import { useAhead } from './use-ahead';

function Row({ item, detail, action, onAction, onPress }: { item: Garment; detail: string; action?: string; onAction?: () => void; onPress: () => void }) {
  return <View style={s.line}><Pressable accessibilityRole="button" accessibilityLabel={`${item.name}, parçayı aç`} onPress={onPress} style={s.lineMain}><View style={{ width: 54, height: 62, borderRadius: T.r(13), overflow: 'hidden', backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' }}><GarmentArt item={item} size={48} /></View><View style={{ flex: 1 }}><Text style={s.lineTitle}>{item.name}</Text><Text style={s.muted}>{detail}</Text></View></Pressable>
    {action && <Pressable accessibilityRole="button" accessibilityLabel={`${item.name}, ${action.toLocaleLowerCase('tr')}`} onPress={onAction} style={s.lineAction}><Text style={s.link}>{action}</Text></Pressable>}</View>;
}
/** What the wardrobe tells: what waits in the wash, what is forgotten, and the numbers. */
export function Insight({ data, waiting, onGarment, onForgotten, onBasket }: { data: AppData; waiting: Waiting[]; onGarment: (item: Garment) => void; onForgotten: (item: Garment) => void; onBasket: () => void }) {
  const wash = basketOf(data.items).length, due = data.items.filter(washDue).length, forgotten = forgottenPieces(waiting), rows = (forgotten.length ? forgotten : waiting).slice(0, forgotten.length ? 4 : 2);
  const { value: ideas = [] } = useAhead(() => buyingIdeas(data.items, data.preferences, data.profile), [data.items, data.preferences, data.profile]);
  return <>
    {data.items.length > 0 && <Line icon="basket-outline" title={wash ? `Kirli sepetinde ${wash} parça var` : 'Kirli sepetin boş'} detail={due ? `${due} parçanın yıkama vakti gelmiş olabilir` : wash ? 'Temizlenenleri askısına döndür' : 'Kirlenen parça temizlenene kadar önerilmez'} onPress={onBasket} last />}
    {data.items.some(item => !item.demo) && <Section title="Unuttukların" note={forgotten.length ? 'Üç haftadır giymediklerin. Her birini yeni kombinlerle dene.' : waiting.length ? 'Üç haftadır giymediğin bir parça yok. En çok bekleyenler bunlar.' : 'Üç haftadır giymediğin bir parça yok. Olursa burada üç yeni kombinle çıkar.'}>{rows.map(entry => <Row key={entry.item.id} item={entry.item} detail={waitText(entry)} action="Kombinleri" onAction={() => onForgotten(entry.item)} onPress={() => onGarment(entry.item)} />)}</Section>}
    {ideas.length > 0 && <Section title="Dolabını açacak parçalar" note="Bir şey alacaksan önce bunlara bak: dolabındakilerle en çok yeni kombini bunlar kuruyor.">{ideas.map(({ name, looks, item }) => <View key={name} style={[s.line, { gap: 14, paddingVertical: 11 }]}><View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: item.color, borderWidth: 1, borderColor: C.line }} /><View style={{ flex: 1 }}><Text style={s.lineTitle}>{name}</Text><Text style={s.muted}>{looks} yeni kombin</Text></View></View>)}</Section>}
    <Section title="Rakamlarla dolabın"><StatsView items={data.items} onSelect={onGarment} /></Section>
  </>;
}
