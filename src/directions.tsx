import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { toggleValue } from './domain';
import { Big, FullPage, Line } from './page-ui';
import { DIRECTIONS } from './stylist';
import { C, T } from './theme';

type Props = { value: string[]; collections?: string[]; onChange: (ids: string[]) => void };
/** The looks people know by name, each with what it is made of. Any number can be picked. */
export function DirectionList({ value, collections = [], onChange }: Props) {
  const men = collections.includes('Erkek') && !collections.includes('Kadın');
  return <View style={{ gap: 9 }}>{DIRECTIONS.filter(entry => !men || !entry.for || value.includes(entry.id)).map(({ id, name, line }) => { const on = value.includes(id); return <Pressable key={id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${name}. ${line}`} onPress={() => onChange(toggleValue(value, id))} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: T.r(18), borderWidth: 1.5, borderColor: on ? C.coral : 'transparent', backgroundColor: on ? C.navActive : C.panel, paddingVertical: 13, paddingHorizontal: 16, opacity: pressed ? .75 : 1 })}>
    <View style={{ flex: 1 }}><Text style={[T.title(19), { color: C.ink }]}>{name}</Text><Text style={{ color: C.muted, fontSize: 13, lineHeight: 19, marginTop: 2 }}>{line}</Text></View><Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={on ? C.coral : C.rail} />
  </Pressable>; })}</View>;
}
export const directionNames = (ids: string[] = []) => DIRECTIONS.filter(entry => ids.includes(entry.id)).map(entry => entry.name);
/** One line in the profile that opens the whole list. */
export function DirectionsLine(props: Props) {
  const [open, setOpen] = useState(false), names = directionNames(props.value);
  return <><Line icon="sparkles-outline" title="Kombin çizgilerim" detail={names.length ? names.length > 3 ? `${names.slice(0, 3).join(', ')} +${names.length - 3}` : names.join(', ') : 'Old money, street, hip hop, sportswear...'} onPress={() => setOpen(true)} last />
    {open && <FullPage title="Kombin çizgilerim" onClose={() => setOpen(false)}><Text style={{ color: C.muted, fontSize: 14, lineHeight: 21, marginBottom: 16 }}>Sevdiklerini seç. Kombinlerin önce bu çizgilerin kurallarıyla kurulur.</Text><DirectionList {...props} /><View style={{ marginTop: 20 }}><Big label="Tamam" onPress={() => setOpen(false)} /></View></FullPage>}</>;
}
