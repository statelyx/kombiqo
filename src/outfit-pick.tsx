import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { TextInput } from './controls';
import { Ionicons } from '@expo/vector-icons';
import { fromPiece } from './analysis-domain';
import type { OutfitPiece } from './cutout-domain';
import { Garment } from './domain';
import { GarmentArt } from './garment-art';
import { C, T, themed } from './theme';

/** The pieces found on the person in a mirror photo. They go into the wardrobe together. */
export function OutfitPick({ pieces, onAdd, onSingle }: { pieces: OutfitPiece[]; onAdd: (items: Garment[]) => void; onSingle: () => void }) {
  const [found, setFound] = useState(() => pieces.map(piece => { const { sure, ...item } = fromPiece(piece); return { item, sure, chosen: sure }; }));
  const change = (index: number, next: Partial<(typeof found)[number]>) => setFound(previous => previous.map((entry, i) => i === index ? { ...entry, ...next } : entry));
  const chosen = found.filter(entry => entry.chosen && entry.item.name.trim());
  const shoes = pieces.some(piece => piece.part === 'shoes');
  return <View style={s.box}>
    <Text style={s.title}>Fotoğrafta {pieces.length} parça buldum</Text>
    <Text style={s.body}>Her biri kendi kategorisine ayrı ayrı eklenecek. İsmini değiştirebilir, istemediğinin işaretini kaldırabilirsin. Buradaki kesimler yalnızca seçmen için; askıda mağaza görünümü hazırlanınca yer alırlar.</Text>
    {found.map(({ item, sure, chosen: on }, index) => <View key={index} style={[s.row, !on && { opacity: .55 }]}>
      <GarmentArt raw item={item} size={74} tile={C.tile} />
      <View style={{ flex: 1 }}>
        <TextInput accessibilityLabel={`${item.category} parçasının adı`} value={item.name} maxLength={60} onChangeText={name => change(index, { item: { ...item, name } })} style={s.name} />
        <Text style={s.meta}>{item.category} · {item.colorName}</Text>
        {!sure && <Text style={s.meta}>Tam seçemedim, eklemeden önce bak.</Text>}
      </View>
      <Pressable accessibilityRole="checkbox" accessibilityLabel={`${item.name} eklensin`} accessibilityState={{ checked: on }} onPress={() => change(index, { chosen: !on })} hitSlop={8} style={[s.check, on && { backgroundColor: C.coral, borderColor: C.coral }]}>{on && <Ionicons name="checkmark" size={18} color={C.white} />}</Pressable>
    </View>)}
    {!shoes && <Text style={s.meta}>Ayakkabı net görünmediği için eklenmedi. Ayrı bir fotoğrafla ekleyebilirsin.</Text>}
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !chosen.length }} disabled={!chosen.length} onPress={() => onAdd(chosen.map(entry => ({ ...entry.item, name: entry.item.name.trim() })))} style={[s.button, !chosen.length && { opacity: .45 }]}><Ionicons name="checkmark" size={18} color={C.white} /><Text style={s.buttonText}>{chosen.length ? `${chosen.length} parçayı gardırobuma ekle` : 'Eklenecek parça seç'}</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={onSingle} style={s.link}><Text style={s.linkText}>Yalnızca bir parça ekleyeceğim</Text></Pressable>
  </View>;
}

const s = themed(() => StyleSheet.create({
  box: { backgroundColor: C.panel, borderRadius: T.r(18), padding: 18, marginTop: 22, gap: 12 },
  title: { color: C.ink, fontSize: 18, fontWeight: '600', lineHeight: 25 }, body: { color: C.muted, fontSize: 14, lineHeight: 21 }, meta: { color: C.muted, fontSize: 12, lineHeight: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderColor: C.line, paddingTop: 12 },
  name: { color: C.ink, fontSize: 15, fontWeight: '600', paddingVertical: 8, borderBottomWidth: 1, borderColor: C.line, marginBottom: 6 },
  check: { width: 30, height: 30, borderRadius: 15, borderWidth: 1.5, borderColor: C.muted, alignItems: 'center', justifyContent: 'center' },
  button: { minHeight: 49, paddingHorizontal: 18, borderRadius: T.r(15), backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 9 }, buttonText: { color: C.white, fontSize: 14, fontWeight: '600' },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center' }, linkText: { color: C.green, fontSize: 13, fontWeight: '600' },
}));
