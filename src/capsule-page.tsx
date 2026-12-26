import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { AppData, Outfit } from './domain';
import { addLook, garmentOf, Look, looksFor, missingPieces, outfitOf, Season, SEASONS, seasonOf, Wardrobe, WARDROBES, wardrobeOf } from './capsules';
import { Chip } from './feature-ui';
import { OutfitRack } from './outfit-rack';
import { Big, s } from './page-ui';
import { STARTERS } from './starters';
import { C, T } from './theme';
import { useGrowing } from './use-ahead';

const pictured = (art: string) => art in STARTERS;
const ready = (wardrobe: Wardrobe) => SEASONS.filter(season => looksFor(wardrobe, season, pictured).length);
type Props = { data: AppData; onChange: React.Dispatch<React.SetStateAction<AppData>>; onOpen: (outfit: Outfit) => void; onPlace: (outfit: Outfit) => void };
/** Season capsules. Nothing enters the wardrobe until the person adds a look. */
export function CapsulePage({ data, onChange, onOpen, onPlace }: Props) {
  const [wardrobe, setWardrobe] = useState<Wardrobe>(() => wardrobeOf(data)), [season, setSeason] = useState<Season>(() => seasonOf(new Date()));
  // Only seasons with finished pictures are offered; the current one first, else the next to come.
  const seasons = ready(wardrobe), from = SEASONS.indexOf(season), shown = SEASONS.map((_, step) => SEASONS[(from + step) % SEASONS.length]).find(value => seasons.includes(value)) ?? season;
  const looks = looksFor(wardrobe, shown, pictured);
  const built = useGrowing(looks.length);
  return <>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{seasons.map(value => <Chip key={value} label={value} selected={shown === value} onPress={() => setSeason(value)} />)}</View>
    <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>{WARDROBES.filter(value => ready(value).length).map(value => <Chip key={value} label={value} selected={wardrobe === value} onPress={() => setWardrobe(value)} />)}</View>
    {looks.slice(0, built).map(entry => <LookCard key={entry.id} entry={entry} missing={missingPieces(data, entry)} onAdd={() => onChange(previous => addLook(previous, entry))} onOpen={() => onOpen(outfitOf(entry))} onPlace={() => onPlace(outfitOf(entry))} />)}
    {looks.length > 0 && <Text style={[s.muted, { marginTop: 18 }]}>Görseller yapay zekâ ile hazırlandı, satılan bir ürünü göstermez.</Text>}
  </>;
}
function LookCard({ entry, missing, onAdd, onOpen, onPlace }: { entry: Look; missing: string[]; onAdd: () => void; onOpen: () => void; onPlace: () => void }) {
  const total = entry.pieces.length, names = missing.map(art => garmentOf(art).name).join(', ');
  return <View style={[s.panel, { marginTop: 14, padding: 12 }]}>
    <OutfitRack parts={entry.pieces.map(garmentOf)} height={260} />
    <View style={{ paddingHorizontal: 6, paddingTop: 14, gap: 4 }}><Text accessibilityRole="header" style={[T.title(22), { color: C.ink }]}>{entry.title}</Text><Text style={s.muted}>{entry.note}</Text>
      <Text accessibilityLiveRegion="polite" style={[s.muted, { color: C.green }]}>{!missing.length ? 'Parçaların hepsi dolabında.' : missing.length === total ? `${total} parça` : `${total} parçadan ${total - missing.length} tanesi sende var. Eksik: ${names}`}</Text>
      <View style={{ flexDirection: 'row', gap: 9, marginTop: 10 }}>{missing.length ? <Big flex={1} label={missing.length === total ? 'Dolabıma ekle' : 'Eksiği ekle'} icon="add" onPress={onAdd} /> : <><Big flex={1} label="Güne koy" icon="calendar-outline" onPress={onPlace} /><Big flex={1} secondary label="Düzenle" onPress={onOpen} /></>}</View></View>
  </View>;
}
