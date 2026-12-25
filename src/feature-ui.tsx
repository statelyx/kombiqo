import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { C, T, themed } from './theme';
export function Action({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[f.button, disabled && { opacity: .4 }]}><Text style={f.text}>{label}</Text></Pressable>;
}
export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={[f.chip, selected && f.chipSelected]}><Text style={[f.chipText, selected && f.chipTextSelected]}>{label}</Text></Pressable>;
}
export const f = themed(() => StyleSheet.create({ page: { flex: 1, backgroundColor: C.bg }, content: { padding: 22, gap: 12, width: '100%', maxWidth: 700, alignSelf: 'center' }, title: { ...T.title(26), color: C.ink }, text: { fontSize: 14, lineHeight: 21, color: C.ink }, muted: { fontSize: 12, lineHeight: 19, color: C.muted }, button: { padding: 14, borderRadius: T.r(14), borderWidth: 1, borderColor: C.line, backgroundColor: C.panel, minHeight: 48, justifyContent: 'center' }, panel: { padding: 18, borderRadius: T.r(20), backgroundColor: C.panel, gap: 10, marginVertical: 12 }, input: { padding: 14, borderWidth: 1, borderColor: C.line, borderRadius: T.r(12), color: C.ink }, row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' }, chip: { paddingHorizontal: 16, paddingVertical: 11, borderRadius: T.r(24), borderWidth: 1, borderColor: C.line, backgroundColor: C.bg }, chipSelected: { backgroundColor: C.ink, borderColor: C.ink }, chipText: { color: C.muted, fontSize: 12 }, chipTextSelected: { color: C.white } }));
