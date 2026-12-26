import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Switch } from './controls';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppData, Fit, OCCASIONS, Occasion, Profile, STYLES, Style, styleAffinity } from './domain';
import { BRANDS } from './brands';
import { SelectList } from './profile';
import { ColourCard } from './colour-page';
import { DirectionsLine } from './directions';
import { ColorPicker, forWomen, StylePicker } from './style-picker';
import { C, T, Theme, themed } from './theme';

import type { SettingsSection } from './settings';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
const COLLECTIONS = ['Kadın', 'Erkek', 'Unisex'];
type Props = { data: AppData; stage: Theme['stage']; onChange: React.Dispatch<React.SetStateAction<AppData>>; onEdit: () => void; onColours: () => void; onAgain: () => void; onLeave: () => void; onSettings: (section: SettingsSection) => void; onCity: () => void; onNumber: (what: 'pieces' | 'saved' | 'worn') => void; onResetLearned: () => void };

// Who the person is, how the app should look, what suggestions listen to, then settings. The tools live where they are used.
export function ProfilePage({ data, stage, onChange, onEdit, onColours, onAgain, onLeave, onSettings, onCity, onNumber, onResetLearned }: Props) {
  const { profile, preferences } = data, name = profile?.name, worn = data.items.reduce((sum, item) => sum + (item.wearCount ?? 0), 0);
  const learned = Object.entries(styleAffinity(data.feedback)).filter(([, weight]) => weight > 0).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([style]) => style).join(', ');
  const change = (values: Partial<Profile>) => onChange(previous => ({ ...previous, profile: { name: '', gender: 'Belirtmek istemiyorum', brands: [], ...previous.profile, ...values } }));
  const prefer = (values: Partial<AppData['preferences']>) => onChange(previous => ({ ...previous, preferences: { ...previous.preferences, ...values } }));
  return <>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <View style={[s.face, { backgroundColor: stage.wall }]}>{name ? <Text style={[T.title(30), { color: stage.ink }]}>{name.charAt(0).toLocaleUpperCase('tr')}</Text> : <Ionicons name="person-outline" size={28} color={stage.ink} />}</View>
      <View style={{ flex: 1 }}><Text accessibilityRole="header" numberOfLines={2} style={[s.title, T.title(30)]}>{name || 'Profilin'}</Text><Text style={s.muted}>{[data.design ?? 'Tarzını henüz seçmedin', data.weatherCity].filter(Boolean).join(' · ')}</Text></View>
      <Pressable accessibilityRole="button" accessibilityLabel="Kişisel bilgilerimi düzenle" onPress={onEdit} hitSlop={4} style={s.round}><Ionicons name="pencil-outline" size={18} color={C.ink} /></Pressable>
    </View>
    <View style={s.numbers}>{([[data.items.length, 'parça', 'pieces'], [data.saved.length, 'kayıtlı kombin', 'saved'], [worn, 'kez giyildi', 'worn']] as const).map(([value, label, what], i) => <Pressable key={label} accessibilityRole="button" accessibilityLabel={`${value} ${label}`} onPress={() => onNumber(what)} style={[s.number, i > 0 && { borderLeftWidth: 1, borderColor: C.line }]}><Text style={[T.title(26), { color: C.ink }]}>{value}</Text><Text style={s.muted}>{label}</Text></Pressable>)}</View>

    <Section title="Genelde nasıl giyinirsin?" note="Seçtiğin tarz yazıları, köşeleri ve askını değiştirir."><StylePicker value={data.design} color={data.color} onChange={design => onChange(previous => ({ ...previous, design }))} /><View style={{ marginTop: 14 }}><DirectionsLine value={preferences.directions ?? []} collections={profile?.collections} onChange={directions => prefer({ directions })} /></View></Section>

    <Section title="Sana yakışan renkler"><ColourCard coloring={profile?.coloring} onOpen={onColours} /></Section>

    <Section title="Uygulamanın rengi" note="Her tarz her renkle olur."><ColorPicker value={data.color} design={data.design} women={forWomen(profile?.gender, profile?.collections)} onChange={color => onChange(previous => ({ ...previous, color }))} /></Section>

    <Section title="Önerilerim neye göre?" note="Kombinlerin bu seçimlere göre sıralanır."><View style={s.list}>
      <SelectList row label="Yakın olduğum tarzlar" options={STYLES} values={preferences.styles} multiple least={1} onChange={styles => prefer({ styles: styles as Style[] })} />
      <SelectList row label="Rahat ettiğim kesim" options={['Dar', 'Düz', 'Bol']} values={preferences.fits} multiple least={1} onChange={fits => prefer({ fits: fits as Fit[] })} />
      <SelectList row label="Gittiğim yerler" options={OCCASIONS} values={profile?.occasions ?? []} multiple onChange={values => change({ occasions: values as Occasion[] })} />
      <SelectList row label="Koleksiyonlar" options={COLLECTIONS} values={profile?.collections ?? []} multiple onChange={collections => change({ collections })} />
      <SelectList row label="Örtücülük" options={['Fark etmez', 'Daha örtücü']} values={[profile?.coverage ?? 'Fark etmez']} onChange={values => change({ coverage: values[0] })} />
      <SelectList row label="Sevdiğim markalar" options={BRANDS} values={profile?.brands ?? []} multiple custom onChange={brands => change({ brands })} />
      <Pressable accessibilityRole="button" accessibilityLabel={`Hava nereden: ${data.weatherCity || 'seçilmedi'}`} onPress={onCity} style={s.line}><Text style={s.text}>Hava nereden?</Text><Text numberOfLines={1} style={[s.muted, { flex: 1, textAlign: 'right', fontSize: 14 }]}>{data.weatherCity === undefined ? 'Seç' : data.weatherCity === '' ? 'Kullanılmıyor' : data.weatherHere ? `Konumum, ${data.weatherCity}` : data.weatherCity}</Text><Ionicons name="chevron-forward" size={17} color={C.muted} /></Pressable>
      <View style={[s.line, { borderBottomWidth: 0 }]}><View style={{ flex: 1 }}><Text style={s.text}>Biraz şaşırt beni</Text><Text style={s.muted}>Arada tarzının dışından da öner.</Text></View><Switch accessibilityLabel="Biraz şaşırt beni" value={preferences.exploration} onValueChange={exploration => prefer({ exploration })} trackColor={{ true: C.track, false: C.line }} thumbColor={C.thumb} /></View>
    </View>
      {!!data.feedback?.length && <Text style={[s.muted, { marginTop: 12 }]}>{data.feedback.length} kombin değerlendirdin.{learned ? ` En çok beğendiğin: ${learned}.` : ''}</Text>}
    </Section>

    <Section title="Ayarlar"><View style={s.list}>
      <Row icon="person-outline" label="Kişisel bilgilerim" onPress={onEdit} />
      <Row icon="notifications-outline" label="Bildirimler ve widget" onPress={() => onSettings('reminder')} />
      <Row icon="cloud-outline" label="Çevrimiçi özellikler ve gizlilik" onPress={() => onSettings('privacy')} />
      <Row icon="archive-outline" label="Yedek ve verilerim" onPress={() => onSettings('data')} />
      <Row icon="refresh-outline" label="Karşılamayı ve soruları yeniden aç" onPress={onAgain} />
      {!!data.feedback?.length && <Row icon="heart-dislike-outline" label="Öğrenilen beğenileri sıfırla" onPress={onResetLearned} />}
      <Row icon="log-out-outline" label="Çıkış yap" onPress={onLeave} last />
    </View><Text style={[s.muted, { marginTop: 12 }]}>Kayıtların telefonunda durur; telefon değiştirmeden önce yedek al.</Text></Section>
  </>;
}
function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return <View style={{ marginTop: 34 }}><Text accessibilityRole="header" style={[T.title(23), { color: C.ink, marginBottom: note ? 2 : 12 }]}>{title}</Text>{note && <Text style={[s.muted, { marginBottom: 12 }]}>{note}</Text>}{children}</View>;
}
function Row({ icon, label, onPress, last }: { icon: IconName; label: string; onPress: () => void; last?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[s.line, last && { borderBottomWidth: 0 }]}><Ionicons name={icon} size={20} color={C.green} /><Text style={[s.text, { flex: 1 }]}>{label}</Text><Ionicons name="chevron-forward" size={17} color={C.muted} /></Pressable>;
}
const s = themed(() => StyleSheet.create({
  face: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' }, title: { color: C.ink }, round: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  numbers: { flexDirection: 'row', marginTop: 22, paddingVertical: 14, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line }, number: { flex: 1, alignItems: 'center' },
  text: { fontSize: 15, lineHeight: 21, color: C.ink }, strong: { fontSize: 16, lineHeight: 23, fontWeight: '600', color: C.ink }, muted: { fontSize: 12, lineHeight: 18, color: C.muted },
  card: { padding: 18, borderRadius: T.r(18), backgroundColor: C.panel }, list: { borderRadius: T.r(18), backgroundColor: C.panel, paddingHorizontal: 16 }, line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 8, borderBottomWidth: 1, borderColor: C.line },
}));
