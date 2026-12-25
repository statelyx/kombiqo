import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { AVOID, AVOID_GROUPS, AvoidId } from './avoid';
import { Item, itemOf } from './dishes';
import { toggleValue } from './domain';
import { f as base } from './feature-ui';
import { CATEGORIES, FoodIcon } from './food-catalog';
import { fold } from './meal-text';
import { SafePage } from './safe-page';
import { C, T, themed } from './theme';

// Pieces shared by the pages and forms of Dengem.
export const f = themed(() => ({ ...base, title: { ...base.title, ...T.title(25) }, panel: { ...base.panel, padding: 20, gap: 12 }, input: { ...base.input, backgroundColor: C.bg, fontSize: 16, minHeight: 52 }, muted: { ...base.muted, fontSize: 13, lineHeight: 20 } }));
export const kcalText = (value: number) => Math.round(value).toLocaleString('tr-TR');

export const entryId = () => `y-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
export const range = (kcal: number, spread: number) => spread ? `${kcalText(Math.round((kcal - spread) / 10) * 10)}–${kcalText(Math.round((kcal + spread) / 10) * 10)} kcal` : `${kcalText(kcal)} kcal`;
export const CATALOG = CATEGORIES.map(category => ({ ...category, items: category.ids.map(itemOf) }));
export const EVERYTHING = CATALOG.flatMap(category => category.items);
// What the person may be looking for while a word is still unknown: "merc" finds mercimek çorbası.
export function suggest(word: string): Item[] {
  const typed = fold(word);
  return typed.length < 2 ? [] : EVERYTHING.filter(item => fold(item.name).split(/[\s(]+/).some(part => part.startsWith(typed))).slice(0, 5);
}

export function Tile({ icon, large = false }: { icon: FoodIcon; large?: boolean }) {
  const size = large ? 46 : 36;
  return <View style={{ width: size, height: size, borderRadius: size * .32, backgroundColor: C.navActive, alignItems: 'center', justifyContent: 'center' }}><MaterialCommunityIcons name={icon} size={size * .54} color={C.coral} /></View>;
}
export function Round({ icon, label, onPress, filled = false, disabled = false }: { icon: 'add' | 'remove' | 'close' | 'checkmark'; label: string; onPress: () => void; filled?: boolean; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} hitSlop={4} style={({ pressed }) => ({ width: 38, height: 38, borderRadius: T.r(19), alignItems: 'center', justifyContent: 'center', backgroundColor: filled ? C.ink : C.bg, borderWidth: filled ? 0 : 1, borderColor: C.line, opacity: disabled ? .35 : pressed ? .6 : 1 })}><Ionicons name={icon} size={19} color={filled ? C.white : C.ink} /></Pressable>;
}

export function Primary({ label, onPress }: { label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ minHeight: 49, borderRadius: T.r(15), padding: 14, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center', opacity: pressed ? .75 : 1 })}><Text style={{ color: C.white, fontSize: 14, fontWeight: '600' }}>{label}</Text></Pressable>;
}
export function Check({ title, detail, done, onPress }: { title: string; detail: string; done: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={title} onPress={onPress} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', minHeight: 44 }}><Ionicons name={done ? 'checkmark-circle' : 'ellipse-outline'} size={25} color={done ? C.green : C.rail} /><View style={{ flex: 1 }}><Text style={[f.text, { fontWeight: '600' }]}>{title}</Text><Text style={f.muted}>{detail}</Text></View></Pressable>;
}

export function Sheet({ title, onClose, footer, children }: { title: string; onClose: () => void; footer?: React.ReactNode; children: React.ReactNode }) {
  // A browser also counts its own scrolling to a field as a drag, which would close the field being typed in.
  return <Modal visible animationType="slide" onRequestClose={onClose}><SafePage><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <View style={{ borderBottomWidth: 1, borderColor: C.line }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 22, paddingVertical: 12, width: '100%', maxWidth: 700, alignSelf: 'center' }}><Text accessibilityRole="header" style={[f.title, { ...T.title(27), flex: 1 }]}>{title}</Text><Round icon="close" label="Kapat" onPress={onClose} /></View></View>
    <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'web' ? 'none' : 'on-drag'} contentContainerStyle={f.content}>{children}</ScrollView>{footer}
  </KeyboardAvoidingView></SafePage></Modal>;
}

export function AvoidField({ values, onChange }: { values: AvoidId[]; onChange: (values: AvoidId[]) => void }) {
  const [open, setOpen] = useState(false), [query, setQuery] = useState('');
  const typed = fold(query.trim());
  const groups = AVOID_GROUPS.map(([title, ids]) => [title, ids.filter(id => fold(`${AVOID[id].label} ${AVOID[id].detail ?? ''}`).includes(typed))] as const).filter(([, ids]) => ids.length);
  return <><Text style={{ marginTop: 14, fontSize: 13, color: C.green }}>Şunları yiyemem · isteğe bağlı</Text>
    {values.length > 0 && <View style={f.row}>{values.map(id => <Pressable key={id} accessibilityRole="button" accessibilityLabel={`${AVOID[id].label} seçimini kaldır`} onPress={() => onChange(values.filter(value => value !== id))} style={[f.chip, f.chipSelected, { flexDirection: 'row', alignItems: 'center', gap: 6 }]}><Text style={[f.chipText, f.chipTextSelected]}>{AVOID[id].label}</Text><Ionicons name="close" size={14} color={C.white} /></Pressable>)}</View>}
    <Pressable accessibilityRole="button" onPress={() => { setQuery(''); setOpen(true); }} style={[f.input, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}><MaterialCommunityIcons name="allergy" size={21} color={C.coral} /><Text style={[f.text, { flex: 1 }]}>{values.length ? 'Seçimleri düzenle' : 'Alerjen veya yiyecek seç'}</Text><Ionicons name="chevron-forward" size={18} color={C.muted} /></Pressable>
    {open && <Sheet title="Şunları yiyemem" onClose={() => setOpen(false)} footer={<View style={{ borderTopWidth: 1, borderColor: C.line, paddingHorizontal: 22, paddingVertical: 10 }}><Primary label={values.length ? `Tamam · ${values.length} seçim` : 'Tamam'} onPress={() => setOpen(false)} /></View>}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderRadius: T.r(16), borderWidth: 1, borderColor: C.line, backgroundColor: C.white }}><Ionicons name="search" size={18} color={C.green} /><TextInput accessibilityLabel="Alerjen veya yiyecek ara" placeholder="Listede ara" placeholderTextColor={C.muted} value={query} onChangeText={setQuery} maxLength={40} autoCorrect={false} style={{ flex: 1, height: 50, fontSize: 16, color: C.ink }} /></View>
      {groups.map(([title, ids]) => <View key={title} style={{ gap: 10, marginTop: 10 }}><Text accessibilityRole="header" style={[f.title, { fontSize: 20 }]}>{title}</Text><View style={f.row}>{ids.map(id => { const on = values.includes(id), { label, detail } = AVOID[id]; return <Pressable key={id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={label} onPress={() => onChange(toggleValue(values, id))} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46, paddingHorizontal: 14, paddingVertical: 8, borderRadius: T.r(16), borderWidth: 1, borderColor: on ? C.ink : C.line, backgroundColor: on ? C.ink : C.bg }}><Ionicons name={on ? 'checkmark-circle' : 'add-circle-outline'} size={18} color={on ? C.white : C.green} /><View><Text style={{ fontSize: 14, color: on ? C.white : C.ink }}>{label}</Text>{!!detail && <Text style={{ fontSize: 11, lineHeight: 15, color: on ? C.line : C.muted }}>{detail}</Text>}</View></Pressable>; })}</View></View>)}
      {!groups.length && <Text style={f.text}>Listede “{query.trim()}” yok.</Text>}
      <Text style={[f.muted, { marginTop: 12 }]}>Menüden çıkarılır, eklediğin yemekte varsa uyarırız. Uyarı bizim tarifimize göredir; hardal, kereviz, midye ve iz miktarlar gibi içerikleri göremeyiz. Alerjin varsa her zaman etiketi oku, dışarıda yerken sor.</Text>
    </Sheet>}</>;
}

