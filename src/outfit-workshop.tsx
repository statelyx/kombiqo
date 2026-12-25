import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { AppData, Category, Garment, Outfit, outfitId } from './domain';
import { FreeBoard } from './free-board';
import { GarmentArt } from './garment-art';
import { Big, FullPage, s, Section } from './page-ui';
import { C, T } from './theme';
import { available, replacePiece } from './wardrobe-tools';

// Pieces an outfit can also go without.
const OPTIONAL: Category[] = ['Dış giyim', 'Çantalar', 'Aksesuarlar'];

export function OutfitWorkshop({ outfit, data, onClose, onSave, onWear }: { outfit: Outfit; data: AppData; onClose: () => void; onSave: (outfit: Outfit) => void; onWear: (outfit: Outfit) => void }) {
  const [draft, setDraft] = useState(outfit), [selected, setSelected] = useState<string>();
  const parts = draft.itemIds.flatMap(id => data.items.find(item => item.id === id) ?? []);
  const fits = data.items.filter(item => available(item, data.profile) && item.occasions.includes(draft.occasion));
  const needed = parts.filter(item => !OPTIONAL.includes(item.category));
  const wear = (itemIds: string[]) => setDraft(previous => ({ ...previous, itemIds, id: outfitId(itemIds, previous.occasion), reason: 'Seçtiğin parçalarla düzenlendi.' }));
  const swap = (old: Garment, item: Garment) => { setDraft(previous => replacePiece(previous, old.id, item, data.items, data.profile)); setSelected(undefined); };
  const without = (category: Category) => parts.filter(item => item.category !== category).map(item => item.id);
  return <FullPage title="Kombini düzenle" onClose={onClose} footer={<View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 22, paddingVertical: 10, borderTopWidth: 1, borderColor: C.line }}><Big flex={1} label="Kaydet" icon="bookmark-outline" onPress={() => onSave(draft)} /><Big flex={1} secondary label="Bugün giydim" icon="checkmark" onPress={() => onWear(draft)} /></View>}>
    <FreeBoard parts={parts} outfit={draft} selected={selected} onChange={setDraft} onSelect={setSelected} />
    <Section title="Parçaları değiştir" note="Seçtiğin değişir, kombinin geri kalanı aynı kalır.">
      {needed.map(part => <Rail key={part.category} title={part.category} items={choices(part, fits)} worn={[part.id]} onPick={item => swap(part, item)} />)}
      {OPTIONAL.map(category => { const now = parts.filter(item => item.category === category), items = choices(now[0], fits.filter(item => item.category === category)); return items.length > 0 && <Rail key={category} title={category} items={items} worn={now.map(item => item.id)} onNone={() => { wear(without(category)); setSelected(undefined); }} onPick={item => { wear([...without(category), item.id]); setSelected(undefined); }} />; })}
    </Section>
  </FullPage>;
}
/** The piece in use comes first, even when it is in the laundry and would not be offered. */
const choices = (now: Garment | undefined, items: Garment[]) => now ? [now, ...items.filter(item => item.category === now.category && item.id !== now.id)] : items;

function Rail({ title, items, worn, onPick, onNone }: { title: string; items: Garment[]; worn: string[]; onPick: (item: Garment) => void; onNone?: () => void }) {
  const tile = (on: boolean) => ({ width: 96, height: 124, alignItems: 'center' as const, justifyContent: 'center' as const, borderRadius: T.r(16), borderWidth: 2, borderColor: on ? C.ink : 'transparent', backgroundColor: C.panel });
  return <View style={{ marginTop: 12, gap: 8 }}><Text style={[s.text, { fontWeight: '600' }]}>{title}</Text>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
      {onNone && <Pressable accessibilityRole="button" accessibilityState={{ selected: !worn.length }} accessibilityLabel={`${title} olmasın`} onPress={onNone} style={tile(!worn.length)}><Text style={s.muted}>Olmasın</Text></Pressable>}
      {items.map(item => { const on = worn.includes(item.id); return <Pressable key={item.id} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={on ? `${item.name}, kombinde` : `${item.name} ile değiştir`} disabled={on} onPress={() => onPick(item)} style={{ width: 96, gap: 5 }}><View style={tile(on)}><GarmentArt item={item} size={88} tile={C.tile} /></View><Text numberOfLines={1} style={[s.muted, { textAlign: 'center' }]}>{item.name}</Text></Pressable>; })}
    </ScrollView></View>;
}
