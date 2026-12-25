import React from 'react';
import { Text, View } from 'react-native';
import { Garment } from './domain';
import { Action, f } from './feature-ui';
import { Count, wardrobeStats } from './stats';
import { C, SERIF } from './theme';

function Figure({ value, label }: { value: string; label: string }) {
  return <View accessible accessibilityLabel={`${label}: ${value}`} style={{ flex: 1 }}><Text style={{ fontFamily: SERIF, fontSize: 30, color: C.ink }}>{value}</Text><Text style={f.muted}>{label}</Text></View>;
}
// One hue for every bar: length carries the amount, the dot only names the garment color.
function Bars({ title, unit, rows }: { title: string; unit: string; rows: Count[] }) {
  const max = Math.max(...rows.map(row => row.count));
  return <View style={{ gap: 10, marginTop: 14 }}><Text accessibilityRole="header" style={[f.text, { fontWeight: '600' }]}>{title}</Text>
    {rows.map((row, index) => <View key={`${row.label}-${index}`} accessible accessibilityLabel={`${row.label}: ${row.count} ${unit}`} style={{ gap: 5 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>{row.color && <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: row.color, borderWidth: 1, borderColor: C.rail }} />}<Text numberOfLines={1} style={[f.text, { flex: 1, fontSize: 13 }]}>{row.label}</Text><Text style={[f.text, { fontSize: 13 }]}>{row.count} {unit}</Text></View>
      <View style={{ height: 8, width: `${Math.max(3, row.count / max * 100)}%`, backgroundColor: C.green, borderTopRightRadius: 4, borderBottomRightRadius: 4 }} />
    </View>)}
  </View>;
}
export function StatsView({ items, onSelect }: { items: Garment[]; onSelect: (item: Garment) => void }) {
  const stats = wardrobeStats(items);
  if (!stats.total) return <View style={f.panel}><Text style={f.muted}>Kendi kıyafetlerini ekleyince burada özetini göreceksin. Örnek parçalar sayılmaz.</Text></View>;
  return <View style={f.panel}>
    <View style={{ flexDirection: 'row', gap: 12 }}><Figure value={String(stats.total)} label="parça" /><Figure value={`%${Math.round(stats.worn / stats.total * 100)}`} label="giyildi" /><Figure value={String(stats.unworn.length)} label="hiç giyilmedi" /></View>
    <Text style={f.muted}>Giyim sayısı, kombin panosunda bugün giydiğini işaretledikçe artar.</Text>
    {stats.mostWorn.length > 0 && <Bars title="En çok giydiklerin" unit="kez" rows={stats.mostWorn.map(item => ({ label: item.name, count: item.wearCount! }))} />}
    <Bars title="Renkler" unit="parça" rows={stats.colors} />
    <Bars title="Kategoriler" unit="parça" rows={stats.categories} />
    {stats.unworn.length > 0 && <View style={{ gap: 10, marginTop: 14 }}><Text accessibilityRole="header" style={[f.text, { fontWeight: '600' }]}>Henüz giymediklerin</Text>{stats.unworn.slice(0, 5).map(item => <Action key={item.id} label={`${item.name} · kombin yap`} onPress={() => onSelect(item)} />)}</View>}
  </View>;
}
