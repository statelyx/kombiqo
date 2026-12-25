import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { fromEvidence } from './analysis-domain';
import { AppData, Category, COLORS, Garment, OCCASIONS, recommend, tastes } from './domain';
import { Chip } from './feature-ui';
import { GarmentArt } from './garment-art';
import { localEvidence } from './local-analysis';
import { OutfitRack, partsOf } from './outfit-rack';
import { Big, FullPage, Section, s } from './page-ui';
import { SelectList } from './profile';
import { C } from './theme';

const KINDS: Category[] = ['Üstler', 'Altlar', 'Elbiseler', 'Ayakkabılar'];
/** Tries a piece the person is thinking of buying against their own wardrobe. The photo is not kept. */
export function ShoppingCheck({ data, onClose }: { data: AppData; onClose: () => void }) {
  const [photo, setPhoto] = useState<string>(), [category, setCategory] = useState<Category>('Üstler'), [color, setColor] = useState('Ekru'), [notice, setNotice] = useState('');
  const candidate: Garment = { id: 'shopping-preview', name: 'Düşündüğün parça', category, image: photo, colorName: color, color: COLORS.find(entry => entry.name === color)!.hex, styles: data.preferences.styles, fit: 'Düz', occasions: [...OCCASIONS] };
  const matches = photo ? OCCASIONS.flatMap(occasion => recommend([...data.items, candidate], tastes(data), occasion, [], [], data.feedback, data.profile?.brands, { pinned: candidate.id, profile: data.profile })).filter((outfit, index, all) => all.findIndex(other => other.itemIds.join() === outfit.itemIds.join()) === index) : [];
  async function choose() {
    setNotice('');
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: false });
      if (result.canceled) return;
      const context = ImageManipulator.manipulate(result.assets[0].uri); context.resize({ width: Math.min(800, result.assets[0].width) });
      const image = await (await context.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: .7, base64: true }), uri = `data:image/jpeg;base64,${image.base64}`;
      setPhoto(uri);
      const seen = fromEvidence(await localEvidence(uri).catch(() => ({})));
      if (seen.category && KINDS.includes(seen.category)) setCategory(seen.category);
      if (seen.colorName) setColor(seen.colorName);
    } catch { setNotice('Fotoğraf açılamadı. Tekrar deneyebilirsin.'); }
  }
  return <FullPage title="Almadan önce dene" onClose={onClose}>
    <Text style={s.muted}>Mağazadaki veya internetteki ürünün fotoğrafını seç. Dolabındaki parçalarla kaç kombin olduğunu gör. Fotoğraf cihazında kalır ve saklanmaz.</Text>
    {photo && <View style={{ alignItems: 'center', marginTop: 16 }}><GarmentArt item={candidate} size={180} tile={C.tile} /></View>}
    <View style={{ marginTop: 16 }}><Big secondary={!!photo} label={photo ? 'Başka ürün seç' : 'Ürün fotoğrafı seç'} icon="image-outline" onPress={() => { void choose(); }} /></View>
    {!!notice && <Text accessibilityLiveRegion="polite" style={[s.muted, { marginTop: 10 }]}>{notice}</Text>}
    {photo && <><Text style={s.label}>Bu ne?</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{KINDS.map(value => <Chip key={value} label={value} selected={category === value} onPress={() => setCategory(value)} />)}</View>
      <SelectList row label="Rengi" options={COLORS.map(entry => entry.name)} values={[color]} onChange={([value]) => setColor(value)} />
      <Section title={matches.length ? `Dolabınla ${matches.length} kombin oluyor` : 'Dolabınla kombin olmuyor'} note={matches.length ? undefined : 'Bu ürünü tamamlayacak temiz parça bulunamadı.'}>{matches.length > 0 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>{matches.slice(0, 6).map(outfit => <View key={outfit.id} style={{ width: 240 }}><OutfitRack parts={partsOf(outfit, [...data.items, candidate])} height={200} /></View>)}</ScrollView>}</Section></>}
  </FullPage>;
}
