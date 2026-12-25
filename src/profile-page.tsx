import React from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { CITIES } from './day-planner';
import { AppData, Fit, Garment, OCCASIONS, Occasion, Outfit, Profile, STYLES, Style, styleAffinity } from './domain';
import { BRANDS, SelectList } from './profile';
import { StylePicker } from './style-picker';
import { C, T, Theme, themed } from './theme';
import { WardrobeHub } from './wardrobe-hub';
import { COLLECTIONS } from './welcome';
import { GOALS, currentWeight, guided, targets, tr } from './wellness';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
const NO_CITY = 'Havayı kullanma';
type Props = { data: AppData; stage: Theme['stage']; onChange: React.Dispatch<React.SetStateAction<AppData>>; onEdit: () => void; onAgain: () => void; onWellness: () => void; onSettings: () => void; onSaved: () => void; onSelect: (item: Garment) => void; onOpen: (outfit: Outfit) => void; onResetLearned: () => void };

// Who the person is, how the app should look, what suggestions listen to, then tools and settings.
export function ProfilePage({ data, stage, onChange, onEdit, onAgain, onWellness, onSettings, onSaved, onSelect, onOpen, onResetLearned }: Props) {
  const { profile, preferences, wellness } = data, name = profile?.name, worn = data.items.reduce((sum, item) => sum + (item.wearCount ?? 0), 0);
  const learned = Object.entries(styleAffinity(data.feedback)).filter(([, weight]) => weight > 0).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([style]) => style).join(', ');
  const change = (values: Partial<Profile>) => onChange(previous => ({ ...previous, profile: { name: '', gender: 'Belirtmek istemiyorum', brands: [], ...previous.profile, ...values } }));
  const prefer = (values: Partial<AppData['preferences']>) => onChange(previous => ({ ...previous, preferences: { ...previous.preferences, ...values } }));
  const kg = wellness && currentWeight(wellness), plan = wellness && guided(wellness);
  return <>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <View style={[s.face, { backgroundColor: stage.wall }]}>{name ? <Text style={[T.title(30), { color: stage.ink }]}>{name.charAt(0).toLocaleUpperCase('tr')}</Text> : <Ionicons name="person-outline" size={28} color={stage.ink} />}</View>
      <View style={{ flex: 1 }}><Text accessibilityRole="header" numberOfLines={2} style={[s.title, T.title(30)]}>{name || 'Profilin'}</Text><Text style={s.muted}>{[data.design ?? 'Tarzını henüz seçmedin', data.weatherCity].filter(Boolean).join(' · ')}</Text></View>
      <Pressable accessibilityRole="button" accessibilityLabel="Kişisel bilgilerimi düzenle" onPress={onEdit} hitSlop={4} style={s.round}><Ionicons name="pencil-outline" size={18} color={C.ink} /></Pressable>
    </View>
    <View style={s.numbers}>{([[data.items.length, 'parça'], [data.saved.length, 'kayıtlı kombin'], [worn, 'kez giyildi']] as const).map(([value, label], i) => <Pressable key={label} disabled={i !== 1} accessibilityRole={i === 1 ? 'button' : undefined} accessibilityLabel={`${value} ${label}`} onPress={onSaved} style={[s.number, i > 0 && { borderLeftWidth: 1, borderColor: C.line }]}><Text style={[T.title(26), { color: C.ink }]}>{value}</Text><Text style={s.muted}>{label}</Text></Pressable>)}</View>

    <Section title="Genelde nasıl giyinirsin?" note="Seçtiğin tarz renkleri, yazıları ve askını değiştirir."><StylePicker value={data.design} onChange={design => onChange(previous => ({ ...previous, design }))} /></Section>

    <Section title="Dengen"><Pressable accessibilityRole="button" onPress={onWellness} style={({ pressed }) => [s.card, { flexDirection: 'row', alignItems: 'center', gap: 14, opacity: pressed ? .75 : 1 }]}>
      <Ionicons name="nutrition-outline" size={24} color={C.coral} />
      <View style={{ flex: 1 }}><Text style={s.strong}>{!wellness ? 'Beslenme planını oluştur' : plan ? `Günde ${targets(wellness).kcal.toLocaleString('tr-TR')} kcal` : 'Günlük alışkanlıkların'}</Text><Text style={s.muted}>{!wellness ? 'Boyun, kilon ve hedefinle başla. İsteğe bağlı.' : plan ? `${GOALS[wellness.goal]} · ${tr(kg!)} kg${wellness.target ? `, hedef ${tr(wellness.target)} kg` : ''}` : 'Su, uyku ve hareket takibin'}</Text></View>
      <Ionicons name="chevron-forward" size={18} color={C.muted} />
    </Pressable></Section>

    <Section title="Önerilerim neye göre?" note="Kombinlerin bu seçimlere göre sıralanır."><View style={s.list}>
      <SelectList row label="Yakın olduğum tarzlar" options={STYLES} values={preferences.styles} multiple least={1} onChange={styles => prefer({ styles: styles as Style[] })} />
      <SelectList row label="Rahat ettiğim kesim" options={['Dar', 'Düz', 'Bol']} values={preferences.fits} multiple least={1} onChange={fits => prefer({ fits: fits as Fit[] })} />
      <SelectList row label="Gittiğim yerler" options={OCCASIONS} values={profile?.occasions ?? []} multiple onChange={values => change({ occasions: values as Occasion[] })} />
      <SelectList row label="Koleksiyonlar" options={COLLECTIONS} values={profile?.collections ?? []} multiple onChange={collections => change({ collections })} />
      <SelectList row label="Örtücülük" options={['Fark etmez', 'Daha örtücü']} values={[profile?.coverage ?? 'Fark etmez']} onChange={values => change({ coverage: values[0] })} />
      <SelectList row label="Sevdiğim markalar" options={BRANDS} values={profile?.brands ?? []} multiple custom onChange={brands => change({ brands })} />
      <SelectList row label="Hava için şehrim" options={[NO_CITY, ...CITIES.map(city => city.name)]} values={data.weatherCity === undefined ? [] : [data.weatherCity || NO_CITY]} onChange={values => onChange(previous => ({ ...previous, weatherCity: values[0] === NO_CITY ? '' : values[0] }))} />
      <View style={[s.line, { borderBottomWidth: 0 }]}><View style={{ flex: 1 }}><Text style={s.text}>Biraz şaşırt beni</Text><Text style={s.muted}>Arada tarzının dışından da öner.</Text></View><Switch accessibilityLabel="Biraz şaşırt beni" value={preferences.exploration} onValueChange={exploration => prefer({ exploration })} trackColor={{ true: C.green, false: C.line }} thumbColor={C.white} /></View>
    </View>
      {!!data.feedback?.length && <Text style={[s.muted, { marginTop: 12 }]}>{data.feedback.length} kombin değerlendirdin.{learned ? ` En çok beğendiğin: ${learned}.` : ''}</Text>}
    </Section>

    <WardrobeHub data={data} onChange={onChange} onSelect={onSelect} onOpen={onOpen} />

    <Section title="Bilgilerim ve ayarlar"><View style={s.list}>
      <Row icon="person-outline" label="Kişisel bilgilerim" onPress={onEdit} />
      <Row icon="refresh-outline" label="Tanışma sorularını yeniden yanıtla" onPress={onAgain} />
      {!!data.feedback?.length && <Row icon="heart-dislike-outline" label="Öğrenilen beğenileri sıfırla" onPress={onResetLearned} />}
      <Row icon="settings-outline" label="Hatırlatma, yedek ve gizlilik" onPress={onSettings} last />
    </View><Text style={[s.muted, { marginTop: 12 }]}>Üyelik yok. Bilgilerin telefonunda saklanır; telefon değiştirmeden önce yedek al.</Text></Section>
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
