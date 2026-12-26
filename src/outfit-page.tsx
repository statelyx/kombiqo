import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { DailyOutfit, dailyOccasion } from './daily';
import { AppData, Garment, OCCASIONS, Occasion, Outfit, rateOutfit, recommend, tastes } from './domain';
import { readingOf, heard, suitOf, shadeOf, GOOD } from './colouring';
import { Chip } from './feature-ui';
import { Inspiration } from './inspiration';
import { basketOf, washNote } from './laundry';
import { OutfitRack, partsOf } from './outfit-rack';
import { Big, FullPage, Line, RoundButton, s } from './page-ui';
import { SwipeDeck } from './swipe-card';
import { available, isRaw } from './wardrobe-tools';
import { MOMENTS } from './style-library';
import { C, T } from './theme';
import { useAhead, useGrowing } from './use-ahead';

const REASONS = ['Tarz', 'Renk', 'Kesim', 'Fazla açık', 'Fazla kapalı', 'Fazla resmi'];
type Change = React.Dispatch<React.SetStateAction<AppData>>;
// Where someone is going comes before the seasons.
const PLACES_FIRST = ['hafta-sonu', 'kahve', 'aksam', 'konser', 'okul', 'gorusme', 'dugun', 'yagmur', 'havaalani'], SITUATIONS = [...PLACES_FIRST.flatMap(id => MOMENTS.find(entry => entry.id === id) ?? []), ...MOMENTS.filter(entry => !PLACES_FIRST.includes(entry.id))];
type DiscoverProps = { data: AppData; daily?: DailyOutfit; occasion: Occasion; pinned?: string; onOccasion: (occasion: Occasion) => void; onPin: (id?: string) => void; onChange: Change; onPlace: (outfit: Outfit) => void; onOpen: (outfit: Outfit) => void; onGarment: (item: Garment) => void; onWardrobe: () => void; onColours: () => void; onBasket: () => void };

export const matchesFor = (data: AppData, occasion: Occasion, pinned?: string, moment?: string) => recommend(data.items, tastes(data), occasion, data.saved, [...data.rejected, ...data.saved.map(entry => entry.id)], data.feedback, data.profile?.brands, { pinned, profile: data.profile, moment });
/** One suggestion at a time: pass, keep it, or put it on a day. */
export function Discover({ data, daily, occasion, pinned, onOccasion, onPin, onChange, onPlace, onOpen, onGarment, onWardrobe, onColours, onBasket }: DiscoverProps) {
  const [offset, setOffset] = useState(0), [lead, setLead] = useState<Outfit>(), [undo, setUndo] = useState<{ outfit: Outfit; answers: Pick<AppData, 'saved' | 'rejected' | 'feedback'> }>(), [inspiration, setInspiration] = useState(false), [moment, setMoment] = useState<string>();
  const { value: found } = useAhead(() => matchesFor(data, occasion, pinned, moment), [data, occasion, pinned, moment]);
  // While a new answer is worked out the earlier list stays, without what was just answered.
  const matches = (found ?? []).filter(entry => !data.rejected.includes(entry.id) && !data.saved.some(kept => kept.id === entry.id));
  // The outfit of the day comes first, so the widget and this page agree.
  const ranked = daily && !pinned && !moment && occasion === dailyOccasion(data) && matches.length ? [daily.outfit, ...matches.filter(entry => entry.id !== daily.outfit.id)] : matches;
  // The card seen underneath is the one that comes next, also when the new answer changes the ranking or drops it from the list.
  const kept = lead && !data.rejected.includes(lead.id) && !data.saved.some(entry => entry.id === lead.id) && partsOf(lead, data.items.filter(item => available(item, data.profile))).length === lead.itemIds.length ? lead : undefined;
  const ideas = kept && !ranked.some(entry => entry.id === kept.id) ? [kept, ...ranked] : ranked;
  const at = Math.max(0, ideas.findIndex(entry => entry.id === kept?.id)), outfit = ideas.length ? ideas[(at + offset) % ideas.length] : undefined, after = ideas.length > 1 ? ideas[(at + offset + 1) % ideas.length] : undefined, pin = data.items.find(item => item.id === pinned), last = data.feedback?.[data.feedback.length - 1];
  const washing = basketOf(data.items).length, raw = data.items.filter(isRaw).length, reading = heard(data.profile), flatters = reading && outfit ? partsOf(outfit, data.items).filter(item => suitOf(item, reading) >= GOOD).sort((a, b) => suitOf(b, reading) - suitOf(a, reading))[0] : undefined;
  function rate(liked: boolean) {
    if (!outfit) return;
    setUndo({ outfit, answers: { saved: data.saved, rejected: data.rejected, feedback: data.feedback } });
    onChange(previous => rateOutfit(previous, outfit, liked)); setLead(after); setOffset(0);
  }
  const card = (entry: Outfit) => ({ key: entry.id, view: <View style={{ backgroundColor: C.bg }}><OutfitRack parts={partsOf(entry, data.items)} height={360} onSelect={onGarment} />
    <Text numberOfLines={1} style={[T.title(22), { color: C.ink, marginTop: 14 }]}>{entry.title}</Text><Text numberOfLines={2} style={[s.muted, { minHeight: 38 }]}>{entry.reason}</Text></View> });
  return <>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>{OCCASIONS.map(value => <Chip key={value} label={value} selected={!moment && occasion === value} onPress={() => { setMoment(undefined); onOccasion(value); setLead(undefined); setOffset(0); }} />)}{SITUATIONS.map(entry => <Chip key={entry.id} label={entry.name} selected={moment === entry.id} onPress={() => { setMoment(entry.id); if (entry.occasion) onOccasion(entry.occasion); setLead(undefined); setOffset(0); }} />)}</ScrollView>
    {pin && <Line icon="pin-outline" title={`${pin.name} ile`} detail="Bütün öneriler bu parçayı içeriyor" action="Kaldır" onAction={() => { onPin(undefined); setLead(undefined); setOffset(0); }} last />}
    {!found ? <View style={{ marginTop: 14, height: 480 }}><OutfitRack parts={[]} height={360} /></View> : !outfit ? <View style={[s.panel, { marginTop: 14, padding: 20, gap: 12 }]}><Text style={[T.title(23), { color: C.ink }]}>{data.rejected.length ? 'Önerileri bitirdin' : data.saved.length ? 'Bu tur tamamlandı' : 'Birkaç parça daha lazım'}</Text><Text style={s.muted}>{occasion} için bir üst, bir alt (veya elbise) ve ayakkabı gerekiyor. Parçaların kullanım alanlarını sayfalarından düzenleyebilirsin.</Text>
      <Big label={data.rejected.length ? 'Geçtiklerimi geri getir' : 'Gardıroba git'} onPress={() => data.rejected.length ? onChange(previous => ({ ...previous, rejected: [] })) : onWardrobe()} />{washing > 0 && <Big secondary label={`Kirli sepetine bak · ${washing}`} icon="basket-outline" onPress={onBasket} />}</View>
      : <View style={{ marginTop: 14 }}><SwipeDeck top={card(outfit)} under={after && card(after)} onRate={rate} actions={answer => <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}><RoundButton icon="close" label="Bana göre değil" onPress={() => answer(false)} /><Big flex={1} label="Güne koy" icon="calendar-outline" onPress={() => onPlace(outfit)} /><RoundButton icon="bookmark-outline" label="Kombini kaydet" onPress={() => answer(true)} /></View>} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}><TextButton label="Parça değiştir" onPress={() => onOpen(outfit)} />{undo && <TextButton label="Geri al" onPress={() => { onChange(previous => ({ ...previous, ...undo.answers })); setUndo(undefined); setLead(undo.outfit); setOffset(0); }} />}<TextButton label="Başka göster" onPress={() => setOffset(value => value + 1)} /></View></View>}
    {flatters && <Line icon="color-palette-outline" title={`${shadeOf(flatters)!.name}, sana yakışan renklerden`} detail={`${flatters.name} yüzüne yakın duruyor`} onPress={onColours} last />}
    {undo && last?.liked === false && <View style={{ marginTop: 6, gap: 8 }}><Text style={s.muted}>Son öneriyi neden geçtin? İsteğe bağlı.</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>{REASONS.map(reason => <Chip key={reason} label={reason} selected={last.reason === reason} onPress={() => onChange(previous => ({ ...previous, feedback: previous.feedback?.map((vote, index, all) => index === all.length - 1 ? { ...vote, reason } : vote) }))} />)}</ScrollView></View>}
    {raw > 0 && <View style={{ marginTop: 14 }}><Line icon="camera-outline" title={`${raw} parça fotoğrafını bekliyor`} detail="Arka planı temizlenmemiş fotoğraflar kombinde gösterilmez" action="Gör" onAction={onWardrobe} last /></View>}
    <View style={{ marginTop: 14 }}><Line icon="image-outline" title="İlham fotoğrafından kur" detail="Beğendiğin görünümü kendi parçalarınla yap" onPress={() => setInspiration(true)} last={!!readingOf(data.profile?.coloring)} />{!readingOf(data.profile?.coloring) && <Line icon="color-palette-outline" title="Sana yakışan renkleri bul" detail="Kombinlerin tenine, saçına ve gözlerine de baksın" onPress={onColours} last />}</View>
    {inspiration && <FullPage title="İlham fotoğrafı" onClose={() => setInspiration(false)}><Inspiration data={data} onSelect={item => { setInspiration(false); setOffset(0); onPin(item.id); }} /></FullPage>}
  </>;
}
function TextButton({ label, onPress }: { label: string; onPress: () => void }) { return <Pressable accessibilityRole="button" onPress={onPress} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={s.link}>{label}</Text></Pressable>; }

export function Saved({ data, onPlace, onOpen, onRemove, onGarment, onDiscover }: { data: AppData; onPlace: (outfit: Outfit) => void; onOpen: (outfit: Outfit) => void; onRemove: (outfit: Outfit) => void; onGarment: (item: Garment) => void; onDiscover: () => void }) {
  const built = useGrowing(data.saved.length);
  if (!data.saved.length) return <View style={[s.panel, { padding: 20, gap: 12 }]}><Text style={[T.title(23), { color: C.ink }]}>İlk favorin seni bekliyor</Text><Text style={s.muted}>Keşfet’te beğendiğin kombini sağa kaydır, burada saklansın.</Text><Big label="Kombinleri keşfet" onPress={onDiscover} /></View>;
  return <View style={{ gap: 26 }}>{data.saved.slice(0, built).map(outfit => <View key={outfit.id}>
    <OutfitRack parts={partsOf(outfit, data.items)} height={250} onSelect={onGarment} />
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 }}><View style={{ flex: 1 }}><Text style={[T.title(20), { color: C.ink }]}>{outfit.title}</Text><Text style={s.muted}>{[outfit.occasion, washNote(outfit, data.items)].filter(Boolean).join(' · ')}</Text></View><RoundButton icon="bookmark" label="Kombini kayıtlardan çıkar" onPress={() => onRemove(outfit)} /></View>
    <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}><Big flex={1} label="Güne koy" icon="calendar-outline" onPress={() => onPlace(outfit)} /><Big flex={1} secondary label="Düzenle" onPress={() => onOpen(outfit)} /></View>
  </View>)}</View>;
}
