import React, { useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CATEGORIES, Category, Garment } from './domain';
import { Chip } from './feature-ui';
import { GarmentArt } from './garment-art';
import { NewTag } from './new-tag';
import { RoundButton, s } from './page-ui';
import { byKind, kindOf, kindsIn } from './kinds';
import { C, T, Theme } from './theme';
import { WardrobeStage } from './wardrobe-stage';

const CELL = 66;
const Cell = React.memo(function Cell({ item, on, fresh, onPress }: { item: Garment; on: boolean; fresh: boolean; onPress: (id: string) => void }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${item.name}${fresh ? ', yeni' : ''}, askıda göster`} onPress={() => onPress(item.id)} style={{ width: CELL, height: 76, alignItems: 'center', justifyContent: 'center', borderRadius: T.r(16), borderWidth: 2, borderColor: on ? C.ink : 'transparent', backgroundColor: C.tile }}><GarmentArt item={item} size={54} />{fresh && <NewTag width={17} right={3} top={2} />}</Pressable>;
});
/** The whole screen is the wardrobe: walk along the line, or jump to a piece from the row below. */
export function FullWardrobe({ items, stage, at, tagged, onOpen, onClose, onFail }: { items: Garment[]; stage: Theme['stage']; at: { current: string | undefined }; tagged?: ReadonlySet<string>; onOpen: (item: Garment) => void; onClose: () => void; onFail: () => void }) {
  const { height } = useWindowDimensions(), { top, bottom } = useSafeAreaInsets(), [filter, setFilter] = useState<Category | 'Tümü'>('Tümü'), [kind, setKind] = useState<string>();
  const [index, setIndex] = useState(0), [focus, setFocus] = useState<string>(), strip = useRef<FlatList<Garment>>(null);
  const sorted = useMemo(() => CATEGORIES.flatMap(category => byKind(items.filter(item => item.category === category))), [items]), own = useMemo(() => filter === 'Tümü' ? sorted : sorted.filter(item => item.category === filter), [sorted, filter]);
  const types = useMemo(() => filter === 'Tümü' ? [] : kindsIn(own), [own, filter]), shown = useMemo(() => kind ? own.filter(item => kindOf(item) === kind) : own, [own, kind]);
  const kinds = CATEGORIES.filter(category => items.some(item => item.category === category)), foot = Math.max(12, bottom) + 92;
  function follow(next: number) { setIndex(next); strip.current?.scrollToOffset({ offset: Math.max(0, next * (CELL + 8) - 130), animated: true }); }
  const jump = useCallback((id: string) => setFocus(id), []);
  return <Modal visible animationType="fade" onRequestClose={onClose}><View style={{ flex: 1, backgroundColor: stage.wall }}>
    <WardrobeStage items={shown} stage={stage} paused={false} full={{ height, top: top + (types.length > 1 ? 164 : 112), bottom: foot }} at={at} tagged={tagged} focus={focus} onFocused={() => setFocus(undefined)} onIndex={follow} onOpen={onOpen} onFail={onFail} />
    <View pointerEvents="box-none" style={{ position: 'absolute', top: top + 6, left: 0, right: 0, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18 }}><View style={{ borderRadius: 23, backgroundColor: C.bg }}><RoundButton icon="contract-outline" label="Tam ekrandan çık" onPress={onClose} /></View><Text accessibilityRole="header" style={[T.title(23), { color: stage.ink, flex: 1 }]}>Gardırobun</Text></View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 18 }}>{(['Tümü', ...kinds] as const).map(value => <Chip key={value} label={value} selected={filter === value} onPress={() => { setFilter(value); setKind(undefined); setFocus(undefined); }} />)}</ScrollView>
      {types.length > 1 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 18 }}>{types.map(value => <Chip key={value} label={value} selected={kind === value} onPress={() => { setKind(kind === value ? undefined : value); setFocus(undefined); }} />)}</ScrollView>}
    </View>
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: Math.max(12, bottom), paddingTop: 10, backgroundColor: C.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24 }}>
      <FlatList ref={strip} horizontal data={shown} keyExtractor={item => item.id} getItemLayout={(_, i) => ({ length: CELL + 8, offset: (CELL + 8) * i, index: i })} showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 14 }}
        renderItem={({ item, index: at }) => <Cell item={item} on={at === index} fresh={!!tagged?.has(item.id)} onPress={jump} />} />
      {!shown.length && <Text style={[s.muted, { padding: 16 }]}>Burada parça yok.</Text>}
    </View>
  </View></Modal>;
}
