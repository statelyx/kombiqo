import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { toggleValue } from './domain';
import { Big, FullPage, Line, s } from './page-ui';
import { DIRECTIONS } from './style-library';
import { C, T } from './theme';

// The best known looks; the rest of the library opens on request.
const SHORT = 12;
type Props = { value: string[]; collections?: string[]; onChange: (ids: string[]) => void };
/** The looks people know by name, each with what it is made of. Any number can be picked. */
export function DirectionList({ value, collections = [], onChange }: Props) {
  const [all, setAll] = useState(false), [first] = useState(value), other = collections.includes('Erkek') === collections.includes('Kadın') ? undefined : collections.includes('Erkek') ? 'Kadın' : 'Erkek';
  const fitting = DIRECTIONS.filter(entry => !entry.for || entry.for !== other || value.includes(entry.id)), shown = all ? fitting : fitting.filter((entry, index) => index < SHORT || first.includes(entry.id) || value.includes(entry.id));
  return <View style={{ gap: 9 }}>{shown.map(({ id, name, tr, line }) => { const on = value.includes(id); return <Pressable key={id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${tr}. ${line}`} onPress={() => onChange(toggleValue(value, id))} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: T.r(18), borderWidth: 1.5, borderColor: on ? C.coral : 'transparent', backgroundColor: on ? C.navActive : C.panel, paddingVertical: 13, paddingHorizontal: 16, opacity: pressed ? .75 : 1 })}>
    <View style={{ flex: 1 }}><Text style={[T.title(19), { color: C.ink }]}>{tr}{tr !== name && <Text style={{ fontFamily: undefined, fontSize: 13, fontWeight: '400', fontStyle: 'normal', color: C.muted }}>{`  ${name}`}</Text>}</Text><Text style={{ color: C.muted, fontSize: 13, lineHeight: 19, marginTop: 2 }}>{line}</Text></View><Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={on ? C.coral : C.rail} />
  </Pressable>; })}
    {shown.length < fitting.length && <Pressable accessibilityRole="button" onPress={() => setAll(true)} style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center' }}><Text style={s.link}>{fitting.length - shown.length} çizgi daha göster</Text></Pressable>}</View>;
}
export const directionNames = (ids: string[] = []) => DIRECTIONS.filter(entry => ids.includes(entry.id)).map(entry => entry.tr);
/** One line in the profile that opens the whole list. */
export function DirectionsLine(props: Props) {
  const [open, setOpen] = useState(false), names = directionNames(props.value);
  return <><Line icon="sparkles-outline" title="Kombin çizgilerim" detail={names.length ? names.length > 3 ? `${names.slice(0, 3).join(', ')} +${names.length - 3}` : names.join(', ') : 'Old money, street, hip hop, sportswear...'} onPress={() => setOpen(true)} last />
    {open && <FullPage title="Kombin çizgilerim" onClose={() => setOpen(false)}><Text style={{ color: C.muted, fontSize: 14, lineHeight: 21, marginBottom: 16 }}>Sevdiklerini seç. Kombinlerin önce bu çizgilerin kurallarıyla kurulur.</Text><DirectionList {...props} /><View style={{ marginTop: 20 }}><Big label="Tamam" onPress={() => setOpen(false)} /></View></FullPage>}</>;
}
