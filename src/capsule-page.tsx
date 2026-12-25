import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { AppData, Outfit } from './domain';
import { addLook, garmentOf, Look, looksFor, missingPieces, outfitOf, Season, SEASONS, seasonOf, Wardrobe, WARDROBES, wardrobeOf } from './capsules';
import { Action, Chip, f } from './feature-ui';
import { GarmentArt } from './garment-art';
import { C, T } from './theme';
import { STARTERS } from './starters';

const pictured = (art: string) => art in STARTERS;
/** Season capsules. Nothing enters the wardrobe until the person adds a look. */
export function CapsulePage({ data, onChange, onOpen }: { data: AppData; onChange: React.Dispatch<React.SetStateAction<AppData>>; onOpen: (outfit: Outfit) => void }) {
  const [wardrobe, setWardrobe] = useState<Wardrobe>(() => wardrobeOf(data)), [season, setSeason] = useState<Season>(() => seasonOf(new Date()));
  const looks = looksFor(wardrobe, season, pictured);
  return <View style={f.panel}>
    <Text style={f.title}>Mevsim kapsülleri</Text><Text style={f.muted}>Birbirine uyan parçalardan hazır kombinler. Görseller yapay zekâ ile hazırlandı, satılan bir ürünü göstermez.</Text>
    <View style={f.row}>{WARDROBES.map(value => <Chip key={value} label={value} selected={wardrobe === value} onPress={() => setWardrobe(value)} />)}</View>
    <View style={f.row}>{SEASONS.map(value => <Chip key={value} label={value} selected={season === value} onPress={() => setSeason(value)} />)}</View>
    {!looks.length && <Text style={f.text}>Bu mevsimin kombinleri hazırlanıyor.</Text>}
    {looks.map(entry => <LookCard key={entry.id} entry={entry} missing={missingPieces(data, entry).length} onAdd={() => onChange(previous => addLook(previous, entry))} onOpen={() => onOpen(outfitOf(entry))} />)}
  </View>;
}
/** Clothes hang side by side and the shoes stand below, like a shop window. */
function Board({ entry }: { entry: Look }) {
  const [width, setWidth] = useState(300);
  const parts = entry.pieces.map(garmentOf), shoes = parts.filter(part => part.category === 'Ayakkabılar'), clothes = parts.filter(part => part.category !== 'Ayakkabılar');
  const size = width * (clothes.length > 2 ? .31 : .4), shoe = width * .32;
  return <View accessible accessibilityLabel={parts.map(part => part.name).join(', ')} onLayout={event => setWidth(event.nativeEvent.layout.width)} style={{ marginVertical: 12, paddingTop: 16, borderRadius: T.r(20), backgroundColor: C.tile, overflow: 'hidden', alignItems: 'center' }}>
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: width * .015 }}>{clothes.map(part => <GarmentArt key={part.id} item={part} size={size} />)}</View>
    {shoes.map(part => <View key={part.id} style={{ marginTop: -shoe * .12, marginBottom: -shoe * .1 }}><GarmentArt item={part} size={shoe} /></View>)}
  </View>;
}
function LookCard({ entry, missing, onAdd, onOpen }: { entry: Look; missing: number; onAdd: () => void; onOpen: () => void }) {
  return <View style={{ marginTop: 10 }}>
    <Text accessibilityRole="header" style={[f.text, { fontWeight: '600' }]}>{entry.title}</Text><Text style={f.muted}>{entry.note}</Text>
    <Board entry={entry} /><Text style={[f.muted, { marginBottom: 12 }]}>{entry.pieces.map(art => garmentOf(art).name).join(' · ')}</Text>
    {missing ? <Action label={missing === entry.pieces.length ? 'Bu parçaları dolabıma ekle' : `Eksik ${missing} parçayı dolabıma ekle`} onPress={onAdd} /> : <><Text accessibilityLiveRegion="polite" style={f.muted}>Parçaların hepsi dolabında.</Text><Action label="Kombini aç" onPress={onOpen} /></>}
  </View>;
}
