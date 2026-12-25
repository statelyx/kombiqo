import React from 'react';
import { Linking, Pressable, Switch, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { version } from '../package.json';
import { onlineAnalysisAvailable, onlineDisclosure } from './analysis';
import { pressAvailable } from './cutout';
import { pressDisclosure } from './press-domain';
import { Action, Chip, f } from './feature-ui';
import { REMINDER_HOURS, remindersAvailable } from './reminders';
import { CITIES } from './day-planner';
import { SelectList } from './profile';
import { widgetsAvailable } from './widget';
import { PRIVACY_URL, SUPPORT_URL } from './links';
import { C, T } from './theme';

const NO_WEATHER = 'Havayı kullanma';
type Props = {
  city?: string; onCity: (city: string) => void; online: boolean; onOnline: (allowed: boolean) => void; press: boolean; onPress: (allowed: boolean) => void; reminderHour?: number; onReminder: (hour?: number) => void;
  filesAvailable: boolean; hasDemo: boolean; hiddenCount: number;
  onBack: () => void; onProfile: () => void; onNotice: (text: string) => void;
  onExport: () => void; onRestoreFile: () => void; onCopy: () => void; onRestoreClipboard: () => void;
  onRestoreHidden: () => void; onRemoveDemo: () => void; onDeleteAll: () => void;
};
export function Settings(props: Props) {
  const open = (url: string) => { Linking.openURL(url).catch(() => props.onNotice('Sayfa açılamadı. İnternet bağlantını kontrol et.')); };
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel="Geri dön" onPress={props.onBack} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, alignSelf: 'flex-start' }}><Ionicons name="chevron-back" size={20} color={C.green} /><Text style={[f.text, { color: C.green }]}>Geri</Text></Pressable>
    <Text accessibilityRole="header" style={[f.title, T.title(32)]}>Ayarlar</Text>
    <View style={f.panel}><Text style={f.title}>Profil</Text><Text style={f.muted}>Adın, yaşın ve cinsiyetin. Öneri tercihlerin Profil sekmesinde.</Text><Action label="Kişisel bilgilerimi düzenle" onPress={props.onProfile} /></View>
    <View style={f.panel}><Text style={f.title}>Günün kombini</Text><Text style={f.muted}>Şehrini seçersen günün kombini hava tahminine göre hazırlanır. Tahmin için yalnızca şehrin adı gönderilir.</Text>
      <SelectList label="Hangi şehirdesin?" options={[NO_WEATHER, ...CITIES.map(city => city.name)]} values={props.city === undefined ? [] : [props.city || NO_WEATHER]} onChange={values => props.onCity(values[0] === NO_WEATHER ? '' : values[0])} />
      {widgetsAvailable && <Text style={f.muted}>iPhone’unun ana ekranına veya kilit ekranına Kombiqo araç takımını eklersen kombinini uygulamayı açmadan görürsün. Tahmin, uygulamayı her açtığında yenilenir.</Text>}</View>
    {remindersAvailable && <View style={f.panel}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Text style={[f.title, { flex: 1 }]}>Yarın ne giysem?</Text><Switch accessibilityLabel="Akşam hatırlatması" value={props.reminderHour !== undefined} onValueChange={on => props.onReminder(on ? 21 : undefined)} trackColor={{ true: C.green }} /></View>
      <Text style={f.muted}>Her akşam, yarının kombinini seçmen için kısa bir hatırlatma al.</Text>
      {props.reminderHour !== undefined && <View style={f.row}>{REMINDER_HOURS.map(hour => <Chip key={hour} label={`${hour}:00`} selected={props.reminderHour === hour} onPress={() => props.onReminder(hour)} />)}</View>}</View>}
    {onlineAnalysisAvailable && <View style={f.panel}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Text style={[f.title, { flex: 1 }]}>Çevrimiçi inceleme</Text><Switch accessibilityLabel="Çevrimiçi fotoğraf incelemesine izin ver" value={props.online} onValueChange={props.onOnline} trackColor={{ true: C.green }} /></View><Text style={f.muted}>{onlineDisclosure}</Text></View>}
    {(pressAvailable || props.press) && <View style={f.panel}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Text style={[f.title, { flex: 1 }]}>Kıyafet ütüleme</Text><Switch accessibilityLabel="Kıyafet görsellerinin ütülenmek için gönderilmesine izin ver" value={props.press} onValueChange={props.onPress} trackColor={{ true: C.green }} /></View><Text style={f.muted}>{pressDisclosure}</Text></View>}
    <View style={f.panel}><Text style={f.title}>Yedekleme</Text><Text style={f.muted}>Kayıtların yalnızca bu cihazda. Telefon değiştirmeden veya uygulamayı silmeden önce yedek al.</Text>
      {props.filesAvailable && <><Action label="Fotoğraflarla yedekle" onPress={props.onExport} /><Action label="Yedek dosyasından geri yükle" onPress={props.onRestoreFile} /></>}
      <Action label={props.filesAvailable ? 'Fotoğrafsız kopyala' : 'Yedeği panoya kopyala'} onPress={props.onCopy} /><Action label="Panodaki yedeği geri yükle" onPress={props.onRestoreClipboard} />
      <Text style={f.muted}>{props.filesAvailable ? 'Yedek dosyası kıyafetlerini, fotoğraflarını, kombinlerini, planlarını ve varsa kilo ve beslenme kayıtlarını içerir. Şifreli değildir. Panoya kopyalanan yedekte fotoğraf bulunmaz. ' : ''}Geri yükleme mevcut gardırobunun yerini alır.</Text></View>
    <View style={f.panel}><Text style={f.title}>Gizlilik ve destek</Text><Text style={f.muted}>Gardırobun bu cihazda saklanır. Hava tahmini için yalnızca seçtiğin şehir iletilir.</Text>
      <Action label="Gizlilik politikası" onPress={() => open(PRIVACY_URL)} /><Action label="Destek ve iletişim" onPress={() => open(SUPPORT_URL)} /></View>
    <View style={f.panel}><Text style={f.title}>Verilerim</Text>
      {props.hiddenCount > 0 && <Action label={`${props.hiddenCount} gizlenen öneriyi geri getir`} onPress={props.onRestoreHidden} />}
      {props.hasDemo && <Action label="Örnek parçaları kaldır" onPress={props.onRemoveDemo} />}
      <Action label="Tüm verilerimi sil" onPress={props.onDeleteAll} /><Text style={f.muted}>Kıyafetlerin, fotoğrafların, kombinlerin, planların, profilin ve beslenme kayıtların bu cihazdan silinir.</Text></View>
    <Text style={[f.muted, { textAlign: 'center' }]}>Kombiqo {version}</Text>
  </>;
}
