import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { CITIES } from './day-planner';
import { AppData, DEMO_ITEMS, Fit, OCCASIONS, Occasion, Style, toggleValue } from './domain';
import { Chip } from './feature-ui';
import { GarmentArt } from './garment-art';
import { SelectList } from './profile';
import { Rail } from './rail';
import { StageBackdrop } from './stage-backdrop';
import { DirectionList } from './directions';
import { ColorPicker, forWomen, StylePicker } from './style-picker';
import { C, T, Theme, themed } from './theme';

export const COLLECTIONS = ['Kadın', 'Erkek', 'Unisex'];
export type Answers = { name: string; collections: string[]; fits: Fit[]; directions: string[]; occasions: Occasion[]; city?: string };
export type Start = 'add' | 'demo' | 'wellness';
type IconName = React.ComponentProps<typeof Ionicons>['name'];
const STARTS: { id: Start; icon: IconName; title: string; body: string }[] = [
  { id: 'add', icon: 'camera-outline', title: 'İlk kıyafetimi ekle', body: 'Fotoğrafını çek veya galeriden seç.' },
  { id: 'demo', icon: 'shirt-outline', title: 'Örnek dolapla gez', body: 'Kombinleri hemen gör, kendi parçalarını sonra ekle.' },
  { id: 'wellness', icon: 'nutrition-outline', title: 'Beslenme planımı kur', body: 'Boyun, kilon ve hedefinle günlük kalorini hesapla.' },
];
const LAST = 6;

// First launch: one question per screen, every answer optional. With `again` the same questions
// can be answered anew from the profile, without the opening and the starting choices.
export function Welcome({ data, stage, again, onDesign, onColor, onFinish, onClose, onRestore, restoreError }: { data: AppData; stage: Theme['stage']; again?: boolean; onDesign: (design?: Style) => void; onColor: (color?: string) => void; onFinish: (answers: Answers, start?: Start) => void; onClose?: () => void; onRestore?: () => Promise<void>; restoreError?: string }) {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(again ? 1 : 0), [name, setName] = useState(data.profile?.name ?? ''), [collections, setCollections] = useState(data.profile?.collections ?? []);
  const [fits, setFits] = useState<Fit[]>(again ? data.preferences.fits : []), [occasions, setOccasions] = useState<Occasion[]>(data.profile?.occasions ?? []), [city, setCity] = useState(data.weatherCity || undefined);
  const [directions, setDirections] = useState(data.preferences.directions ?? []);
  const [area, setArea] = useState({ width: 0, height: 0 }), [restoring, setRestoring] = useState(false);
  const first = again ? 1 : 0, last = again ? LAST - 1 : LAST;
  const finish = (start?: Start) => onFinish({ name: name.trim(), collections, fits, directions, occasions, city }, start);
  const next = () => step === last ? finish() : setStep(step + 1);
  const back = () => step > first ? setStep(step - 1) : onClose?.();
  async function restore() { setRestoring(true); try { await onRestore?.(); } finally { setRestoring(false); } }
  const group = (label: string, body: React.ReactNode) => <View style={{ marginTop: 28 }}><Text style={s.label}>{label}</Text><View style={s.wrap}>{body}</View></View>;

  const opening = <ScrollView bounces={false} style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ flexGrow: 1 }}>
    <View style={{ flex: 1, minHeight: insets.top + 250, overflow: 'hidden', backgroundColor: stage.wall }} onLayout={event => setArea(event.nativeEvent.layout)}>
      <StageBackdrop stage={stage} width={area.width} height={area.height} horizon={.8} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: insets.top + 84 }}><Rail width={area.width} color={stage.line} thick={5} /></View>
      <Text style={[s.brand, { marginTop: insets.top + 22 }]}>kombiqo<Text style={{ color: C.coral }}>.</Text></Text>
      <View style={{ position: 'absolute', left: 0, right: 0, top: insets.top + 80, flexDirection: 'row', justifyContent: 'center' }}>{(['Üstler', 'Dış giyim', 'Altlar'] as const).map((category, i) => <View key={category} style={{ marginHorizontal: -8, transform: [{ rotate: `${(i - 1) * -2}deg` }] }}><GarmentArt item={DEMO_ITEMS.find(item => item.category === category)!} size={Math.min(150, Math.max(100, area.width / 2.7))} hanger /></View>)}</View>
    </View>
    <View style={{ padding: 24, paddingBottom: insets.bottom + 14, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
      <Text accessibilityRole="header" style={[s.title, T.title(34)]}>{'Dolabın, tarzın, dengen.\nHepsi bir arada.'}</Text>
      <Text style={s.body}>Kıyafetlerinden havaya uygun kombinler, sana göre bir görünüm ve isteğe bağlı bir beslenme planı.</Text>
      <Pressable accessibilityRole="button" onPress={() => setStep(1)} style={s.primary}><Text style={s.primaryText}>Başlayalım</Text></Pressable>
      {onRestore && <Pressable accessibilityRole="button" disabled={restoring} onPress={() => { void restore(); }} style={s.quiet}>{restoring ? <ActivityIndicator color={C.coral} /> : <Text style={s.quietText}>Yedeğim var, geri yükle</Text>}</Pressable>}
      {!!restoreError && !restoring && <Text accessibilityLiveRegion="polite" style={{ color: C.warningText, fontSize: 13, lineHeight: 19, textAlign: 'center' }}>{restoreError}</Text>}
      <Text style={[s.fine, { textAlign: 'center' }]}>Üyelik gerekmez. Bilgilerin telefonunda saklanır.</Text>
    </View>
  </ScrollView>;

  const questions = <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, height: 56, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
      <Pressable accessibilityRole="button" accessibilityLabel={again && step === first ? 'Kapat' : 'Geri'} onPress={back} style={s.corner}><Ionicons name={again && step === first ? 'close' : 'chevron-back'} size={23} color={C.ink} /></Pressable>
      <View accessible accessibilityRole="progressbar" accessibilityLabel={`Adım ${step} / ${last}`} style={{ flex: 1, flexDirection: 'row', gap: 5 }}>{Array.from({ length: last }, (_, i) => <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < step ? C.coral : C.line }} />)}</View>
      {step < last ? <Pressable accessibilityRole="button" accessibilityLabel="Bu soruyu geç" onPress={() => setStep(step + 1)} style={s.corner}><Text style={s.quietText}>Geç</Text></Pressable> : <View style={s.corner} />}
    </View>
    <ScrollView key={step} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 24, paddingTop: 18, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
      {step === 1 && <><Text accessibilityRole="header" style={s.title}>Seni tanıyalım.</Text><Text style={s.body}>Kısa birkaç soru. İstediğini boş bırakabilirsin.</Text>
        <View style={{ marginTop: 28 }}><Text style={s.label}>Sana nasıl seslenelim?</Text><TextInput accessibilityLabel="Adın veya takma adın" value={name} onChangeText={setName} maxLength={40} placeholder="Adın veya takma adın" placeholderTextColor={C.muted} returnKeyType="done" style={s.input} /></View>
        {group('Hangi koleksiyonlardan giyinirsin?', COLLECTIONS.map(value => <Chip key={value} label={value} selected={collections.includes(value)} onPress={() => setCollections(toggleValue(collections, value))} />))}</>}
      {step === 2 && <><Text accessibilityRole="header" style={s.title}>Genelde nasıl giyinirsin?</Text><Text style={s.body}>Dokun ve gör: uygulama seçtiğin tarza bürünür.</Text><View style={{ marginTop: 10 }}><StylePicker value={data.design} color={data.color} onChange={onDesign} /></View><View style={{ marginTop: 28 }}><Text style={s.label}>Hangi renkte olsun?</Text><ColorPicker value={data.color} design={data.design} women={forWomen(data.profile?.gender, collections)} onChange={onColor} /></View></>}
      {step === 3 && <><Text accessibilityRole="header" style={s.title}>Hangi kombinler senlik?</Text><Text style={s.body}>Sevdiklerini seç. Kombinlerin önce bu çizgilerin kurallarıyla kurulur.</Text><View style={{ marginTop: 20 }}><DirectionList value={directions} collections={collections} onChange={setDirections} /></View></>}
      {step === 4 && <><Text accessibilityRole="header" style={s.title}>Günlerin nasıl geçiyor?</Text><Text style={s.body}>Kombinlerini gittiğin yerlere ve rahat ettiğin kesime göre seçelim.</Text>
        {group('En çok nerelerde giyiniyorsun?', OCCASIONS.map(value => <Chip key={value} label={value} selected={occasions.includes(value)} onPress={() => setOccasions(toggleValue(occasions, value))} />))}
        {group('Hangi kesimde rahatsın?', (['Dar', 'Düz', 'Bol'] as Fit[]).map(value => <Chip key={value} label={value} selected={fits.includes(value)} onPress={() => setFits(toggleValue(fits, value))} />))}</>}
      {step === 5 && <><Text accessibilityRole="header" style={s.title}>Hangi şehirdesin?</Text><Text style={s.body}>Yağmurda bot, sıcakta keten. Günün kombinini hava tahminine göre hazırlarız.</Text>
        <SelectList label="Şehrin" options={CITIES.map(entry => entry.name)} values={city ? [city] : []} onChange={values => setCity(values[0])} />
        <Text style={s.fine}>Konum izni istemiyoruz. Tahmin için yalnızca seçtiğin şehrin adı gönderilir.</Text></>}
      {step === 6 && <><Text accessibilityRole="header" style={s.title}>{name.trim() ? `Hazırsın, ${name.trim()}.` : 'Hazırsın.'}</Text><Text style={s.body}>Nereden başlamak istersin? Diğerlerini sonra da yapabilirsin.</Text>
        <View style={{ gap: 12, marginTop: 26 }}>{STARTS.map(start => <Pressable key={start.id} accessibilityRole="button" onPress={() => finish(start.id)} style={({ pressed }) => [s.start, { opacity: pressed ? .75 : 1 }]}><View style={s.startIcon}><Ionicons name={start.icon} size={23} color={C.coral} /></View><View style={{ flex: 1 }}><Text style={s.startTitle}>{start.title}</Text><Text style={s.fine}>{start.body}</Text></View><Ionicons name="chevron-forward" size={18} color={C.muted} /></Pressable>)}</View></>}
    </ScrollView>
    {(step < LAST || again) && <View style={{ paddingHorizontal: 24, paddingBottom: insets.bottom + 10, width: '100%', maxWidth: 760, alignSelf: 'center' }}><Pressable accessibilityRole="button" onPress={next} style={s.primary}><Text style={s.primaryText}>{step === last ? 'Kaydet' : 'Devam et'}</Text></Pressable></View>}
  </KeyboardAvoidingView>;
  return <Modal visible animationType={again ? 'slide' : 'fade'} onRequestClose={back}>{step === 0 ? opening : questions}</Modal>;
}
const s = themed(() => StyleSheet.create({
  brand: { fontSize: 31, fontWeight: '800', letterSpacing: -1.5, color: C.ink, textAlign: 'center' }, title: { ...T.title(32), color: C.ink, marginBottom: 10 }, body: { fontSize: 15, lineHeight: 23, color: C.muted }, fine: { fontSize: 12, lineHeight: 18, color: C.muted, marginTop: 4 },
  label: { fontSize: 14, fontWeight: '600', color: C.ink, marginBottom: 12 }, wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, input: { borderWidth: 1, borderColor: C.line, borderRadius: T.r(12), padding: 15, backgroundColor: C.field, fontSize: 16, color: C.ink },
  primary: { minHeight: 52, borderRadius: T.r(15), backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center', marginTop: 18 }, primaryText: { color: C.white, fontSize: 15, fontWeight: '600' }, quiet: { minHeight: 46, alignItems: 'center', justifyContent: 'center', marginTop: 4 }, quietText: { color: C.green, fontSize: 14, fontWeight: '600' }, corner: { minWidth: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  start: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: T.r(18), backgroundColor: C.panel, minHeight: 82 }, startIcon: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.navActive, alignItems: 'center', justifyContent: 'center' }, startTitle: { fontSize: 16, fontWeight: '600', color: C.ink },
}));
