import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Switch } from './controls';
import { AppData, Garment, Outfit, recommend, tastes } from './domain';
import { GOOD, heard, shadeOf, suitOf } from './colouring';
import { prettyDate } from './day-date';
import { GarmentArt } from './garment-art';
import { OutfitRack, partsOf } from './outfit-rack';
import { Big, Line, RoundButton, Section, s } from './page-ui';
import { SafePage } from './safe-page';
import { partOf } from './cutout-domain';
import { onShelf, shownAs } from './studio';
import { useAhead } from './use-ahead';
import { C, T, Theme } from './theme';
import { kindOf } from './kinds';
import { isRaw } from './wardrobe-tools';
import { GarmentStage } from './wardrobe-stage';

type Props = {
  item: Garment; items: Garment[]; data: AppData; stage: Theme['stage']; studio: string; canPress: boolean;
  onShow: (item: Garment) => void; onClose: () => void; onEdit: (item: Garment, iron?: boolean) => void; onCombine: (item: Garment) => void; onOpen: (outfit: Outfit) => void; onLaundry: (item: Garment, laundry: boolean) => void; onStudio: (item: Garment) => void; onWanted: (item: Garment, wanted: boolean) => void;
};
/** Everything about one piece, and everything that starts from it. */
export function GarmentPage({ item: shown, items, data, stage, studio, canPress, onShow, onClose, onEdit, onCombine, onOpen, onLaundry, onStudio, onWanted }: Props) {
  const item = data.items.find(entry => entry.id === shown.id) ?? shown, [holding, setHolding] = useState(false), shelf = onShelf(item), reading = heard(data.profile), suited = suitOf(item, reading) >= GOOD;
  const line = useMemo(() => items.some(entry => entry.id === shown.id) ? items : [shownAs(shown, data.onlinePress)], []);
  const { value: outfits = [] } = useAhead(() => {
    const own = [...data.saved, ...(data.plans ?? []).flatMap(plan => plan.outfit ?? [])].filter(outfit => outfit.itemIds.includes(item.id));
    const fresh = item.laundry ? [] : item.occasions.flatMap(occasion => recommend(data.items, tastes(data), occasion, data.saved, data.rejected, data.feedback, data.profile?.brands, { pinned: item.id, profile: data.profile }).slice(0, 3));
    return [...own, ...fresh].filter((outfit, index, all) => all.findIndex(other => other.itemIds.join() === outfit.itemIds.join()) === index).slice(0, 6);
  }, [item, data]);
  return <Modal visible animationType="slide" onRequestClose={onClose}><SafePage><ScrollView scrollEnabled={!holding} contentContainerStyle={[s.pageBody, { paddingTop: 6 }]}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}><RoundButton icon="chevron-back" label="Geri dön" onPress={onClose} /><RoundButton icon="pencil-outline" label="Bilgilerini düzenle" onPress={() => onEdit(item)} /></View>
    {shelf || canPress ? <GarmentStage item={shownAs(shown, data.onlinePress)} items={line} stage={stage} height={370} onShow={onShow} onHold={setHolding} /> : <View style={{ height: 320, borderRadius: T.r(26), backgroundColor: C.panel, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}><GarmentArt item={item} size={240} tile={C.tile} /></View>}
    <Text accessibilityRole="header" style={[T.title(29), { color: C.ink, marginTop: 18 }]}>{item.name}</Text>
    <Text style={s.muted}>{[item.brand, item.category === 'Dış giyim' ? kindOf(item) : item.category, item.colorName, item.fabric, `${item.fit} kesim`, item.similar ? 'benzer görsel' : ''].filter(Boolean).join(' · ')}</Text>
    {!shelf && canPress && <Line icon="camera-outline" title={studio || 'Mağaza görünümü yok'} detail={studio ? undefined : isRaw(item) ? 'Hazırlanınca askıda yerini alır ve kombinlere girer' : 'Hazırlanınca askıda yerini alır'} action={studio ? undefined : 'Hazırla'} onAction={() => onStudio(item)} />}
    {shelf && canPress && !!item.image && partOf(item.category) !== 'object' && <Line icon="sparkles-outline" title="Kırışık mı duruyor?" detail="Ütülerim, ürün aynı kalır. Beğenmezsen geri alırsın" action="Ütüle" onAction={() => onEdit(item, true)} />}
    <View style={{ marginTop: 16 }}><Big label="Bununla kombin yap" icon="sparkles-outline" disabled={item.laundry} onPress={() => onCombine(item)} /></View>
    {outfits.length > 0 && <Section title="Olduğu kombinler"><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>{outfits.map(outfit => <Pressable key={outfit.id} accessibilityRole="button" accessibilityLabel={`${outfit.title}, kombini aç`} onPress={() => onOpen(outfit)} style={{ width: 172 }}><View pointerEvents="none"><OutfitRack parts={partsOf(outfit, data.items)} height={142} /></View></Pressable>)}</ScrollView></Section>}
    <View style={{ marginTop: 18 }}>
      {suited && <Line icon="color-palette-outline" title="Sana yakışan renklerden" detail={`${shadeOf(item)!.name}, yüzüne yakın giymek için iyi bir seçim`} />}
      <Line icon="bag-outline" title="Almak istiyorum" detail={item.wanted ? 'Aldığında kapat, günlük kombinlere girsin' : 'Henüz senin değilse aç; haftanda ve seyahatinde denersin'}><Switch accessibilityLabel="Almak istiyorum" value={!!item.wanted} onValueChange={wanted => onWanted(item, wanted)} trackColor={{ true: C.track, false: C.line }} thumbColor={C.thumb} /></Line>
      <Line icon="basket-outline" title="Kirli sepetinde" detail="Açıkken kombinlerde önerilmez"><Switch accessibilityLabel="Kirli sepetinde" value={!!item.laundry} onValueChange={laundry => onLaundry(item, laundry)} trackColor={{ true: C.track, false: C.line }} thumbColor={C.thumb} /></Line>
      <Line icon="time-outline" title={item.wearCount ? `${item.wearCount} kez giydin` : 'Henüz giymedin'} detail={item.lastWorn ? `Son giydiğin gün: ${prettyDate(item.lastWorn)}` : 'Bugün sayfasında “Bugün giydim” dedikçe sayılır'} last={!item.secondImage} />
      {item.secondImage && <View style={{ alignItems: 'center', paddingTop: 14, gap: 6 }}><GarmentArt raw item={{ ...item, studio: false, preferredAngle: 'second' }} size={150} tile={C.tile} /><Text style={s.muted}>İkinci açı</Text></View>}
    </View>
  </ScrollView></SafePage></Modal>;
}
