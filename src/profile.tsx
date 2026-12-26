import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { TextInput } from './controls';
import { SafePage } from './safe-page';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Profile, toggleValue, validateAge } from './domain';
import { C, T, themed } from './theme';
import type { Body } from './welcome-data';
import { parseNumber, tr } from './wellness';
import { Chip } from './feature-ui';
const norm = (value: string) => value.trim().toLocaleLowerCase('tr');
type SelectProps = { label: string; options: readonly string[]; values: string[]; onChange: (values: string[]) => void; multiple?: boolean; custom?: boolean; row?: boolean; least?: number };
// A field, or with `row` a line in a list, that opens its choices on a page of their own.
export function SelectList({ label, options, values, onChange, multiple = false, custom = false, row = false, least = 0 }: SelectProps) {
  const [open, setOpen] = useState(false), [query, setQuery] = useState(''), [first, setFirst] = useState<string[]>([]);
  // Choices already made open at the top of a long list, and stay put while the person taps.
  const all = [...new Set([...first, ...options, ...values])], searchable = custom || all.length > 8;
  function choose(value: string) {
    if (!multiple) { onChange([value]); setOpen(false); return; }
    const next = toggleValue(values, value);
    if (next.length >= least) onChange(next);
  }
  const show = () => { setQuery(''); setFirst(options.length > 8 ? values : []); setOpen(true); }, summary = values.length > 3 ? `${values.slice(0, 2).join(', ')} +${values.length - 2}` : values.join(', ');
  return <>{row ? <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${values.join(', ') || 'seçilmedi'}`} onPress={show} style={s.row}><Text style={[s.text, { flexShrink: 0 }]}>{label}</Text><Text numberOfLines={1} style={s.value}>{summary || 'Seç'}</Text><Ionicons name="chevron-forward" size={17} color={C.muted} /></Pressable>
    : <><Text style={s.label}>{label}</Text><Pressable accessibilityRole="button" accessibilityLabel={label} onPress={show} style={s.input}><Text style={s.text}>{values.length ? values.join(' · ') : 'Seçebilirsin'} ▾</Text></Pressable></>}
    <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}><SafePage><View style={s.content}><Text accessibilityRole="header" style={s.title}>{label}</Text>
      {searchable && <TextInput value={query} onChangeText={setQuery} placeholder={custom ? 'Ara veya yeni ekle' : 'Listede ara'} placeholderTextColor={C.muted} accessibilityLabel={`${label} listesinde ara`} maxLength={60} style={s.input} />}
      <ScrollView keyboardShouldPersistTaps="handled" style={{ flex: 1 }}>{all.filter(x => norm(x).includes(norm(query))).map(value => { const chosen = values.includes(value); return <Pressable key={value} accessibilityRole={multiple ? 'checkbox' : 'radio'} accessibilityState={{ checked: chosen }} onPress={() => choose(value)} style={s.option}><Text style={[s.text, { flex: 1 }, chosen && { fontWeight: '600' }]}>{value}</Text><Ionicons name={chosen ? 'checkmark-circle' : 'ellipse-outline'} size={23} color={chosen ? C.coral : C.rail} /></Pressable>; })}{custom && query.trim() && !all.some(x => norm(x) === norm(query)) && <Pressable style={s.option} onPress={() => choose(query.trim())}><Text style={s.text}>“{query.trim()}” ekle</Text></Pressable>}</ScrollView>
      <Pressable accessibilityRole="button" style={s.button} onPress={() => setOpen(false)}><Text style={s.white}>{multiple ? 'Tamam' : 'Vazgeç'}</Text></Pressable></View></SafePage></Modal></>;
}
// Everything that shapes suggestions is a line on the profile page; only personal details are here.
export function ProfileEditor({ profile, body, planned, onSave, onClose }: { profile?: Profile; body?: Body; /** Dengem already plans with height and weight, so they can be changed but not left empty. */ planned?: boolean; onClose: () => void; onSave: (values: Pick<Profile, 'name' | 'age' | 'gender'>, body?: Body) => void }) {
  const [name, setName] = useState(profile?.name ?? ''), [age, setAge] = useState(profile?.age?.toString() ?? ''), [gender, setGender] = useState(profile?.gender ?? 'Belirtmek istemiyorum'), [height, setHeight] = useState(body ? tr(body.height) : ''), [weight, setWeight] = useState(body ? tr(body.kg) : ''), [error, setError] = useState('');
  function submit() {
    const empty = !height.trim() && !weight.trim(), cm = parseNumber(height), kg = parseNumber(weight);
    const problem = validateAge(age) || (empty ? planned ? 'Dengem planın için boyun ve kilon gerekiyor. Silmek istersen Dengem’deki kayıtlarını silebilirsin.' : '' : !(cm >= 120 && cm <= 230) ? 'Boyunu santimetre olarak, 120 ile 230 arasında yaz.' : !(kg >= 30 && kg <= 300) ? 'Kilonu 30 ile 300 arasında yaz.' : '');
    if (problem) setError(problem); else onSave({ name: name.trim(), age: age ? Number(age) : undefined, gender }, empty ? undefined : { height: cm, kg });
  }
  return <Modal visible animationType="slide" onRequestClose={onClose}><SafePage><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[s.content, { flex: undefined }]}><Text accessibilityRole="header" style={s.title}>Kişisel bilgilerim</Text><Text style={s.text}>Hepsi isteğe bağlı ve telefonunda saklanır.</Text>
    <Text style={s.label}>Adın veya takma adın</Text><TextInput accessibilityLabel="Adın veya takma adın" value={name} onChangeText={setName} maxLength={40} placeholder="Sana nasıl seslenelim?" placeholderTextColor={C.muted} style={s.input} />
    <Text style={s.label}>Yaşın</Text><TextInput accessibilityLabel="Yaşın" value={age} onChangeText={value => { setAge(value); setError(''); }} keyboardType="number-pad" maxLength={3} placeholder="Boş bırakabilirsin" placeholderTextColor={C.muted} style={s.input} />
    <View style={{ flexDirection: 'row', gap: 12 }}>{([['Boyun (cm)', height, setHeight], ['Kilon (kg)', weight, setWeight]] as const).map(([label, value, set]) => <View key={label} style={{ flex: 1 }}><Text style={s.label}>{label}</Text><TextInput accessibilityLabel={label} value={value} onChangeText={text => { set(text); setError(''); }} keyboardType="decimal-pad" maxLength={5} placeholder="Boş olabilir" placeholderTextColor={C.muted} style={s.input} /></View>)}</View>
    <Text style={s.label}>Cinsiyetin</Text><View style={s.wrap}>{['Kadın', 'Erkek', 'Nonbinary', 'Belirtmek istemiyorum'].map(value => <Chip key={value} label={value} selected={gender === value} onPress={() => setGender(value)} />)}</View>
    <Text style={[s.text, { marginVertical: 20, fontSize: 12, lineHeight: 18, color: C.muted }]}>Yaşın ve cinsiyetin kombin önerilerini sınırlandırmaz.</Text>{!!error && <Text accessibilityLiveRegion="polite" style={{ color: C.warningText }}>{error}</Text>}<Pressable accessibilityRole="button" style={s.button} onPress={submit}><Text style={s.white}>Kaydet</Text></Pressable><Pressable accessibilityRole="button" style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }} onPress={onClose}><Text style={[s.text, { color: C.green }]}>Vazgeç</Text></Pressable></ScrollView></KeyboardAvoidingView></SafePage></Modal>;
}
const s = themed(() => StyleSheet.create({ wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, page: { flex: 1, backgroundColor: C.bg }, content: { flex: 1, padding: 24, width: '100%', maxWidth: 760, alignSelf: 'center' }, title: { ...T.title(30), color: C.ink, marginBottom: 16 }, kicker: { fontSize: 11, letterSpacing: 2, color: C.green, marginBottom: 18 }, label: { marginTop: 24, marginBottom: 10, fontSize: 13, color: C.green }, text: { color: C.ink, fontSize: 15, lineHeight: 23 }, input: { borderWidth: 1, borderColor: C.line, borderRadius: T.r(12), padding: 15, backgroundColor: C.field, fontSize: 16, color: C.ink }, row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingVertical: 8, borderBottomWidth: 1, borderColor: C.line }, value: { flex: 1, textAlign: 'right', fontSize: 14, color: C.muted }, option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 15, borderBottomWidth: 1, borderColor: C.line }, button: { backgroundColor: C.ink, borderRadius: T.r(15), padding: 17, alignItems: 'center', marginVertical: 14 }, white: { color: C.white, fontWeight: '600' } }));
