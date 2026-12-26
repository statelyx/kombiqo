import React from 'react';
import { Linking, Pressable, Switch, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { version } from '../package.json';
import { onlineAnalysisAvailable, onlineDisclosure } from './analysis';
import { pressAvailable } from './cutout';
import { pressDisclosure } from './press-domain';
import { Action, Chip, f } from './feature-ui';
import { REMINDER_HOURS, remindersAvailable } from './reminders';
import { RemindersOff } from './reminders-off';
import { MORNING_TIME } from './morning';
import { TimeField } from './clock';
import { widgetsAvailable } from './widget';
import { PRIVACY_URL, SUPPORT_URL } from './links';
import { C, T } from './theme';

/** The three pages behind the settings lines of the profile. */
export type SettingsSection = 'reminder' | 'privacy' | 'data';
const TITLES: Record<SettingsSection, string> = { reminder: 'Bildirimler ve widget', privacy: 'Çevrimiçi ve gizlilik', data: 'Yedek ve verilerim' };
type Props = {
  section: SettingsSection; online: boolean; onOnline: (allowed: boolean) => void; press: boolean; onPress: (allowed: boolean) => void; reminderHour?: number; onReminder: (hour?: number) => void; report: boolean; onReport: (on: boolean) => void; morning?: string; onMorning: (time: string) => void;
  filesAvailable: boolean; hasDemo: boolean; hiddenCount: number;
  onBack: () => void; onNotice: (text: string) => void;
  onExport: () => void; onRestoreFile: () => void; onCopy: () => void; onRestoreClipboard: () => void;
  onRestoreHidden: () => void; onRemoveDemo: () => void; onDeleteAll: () => void;
};
export function Settings(props: Props) {
  const { section } = props;
  const open = (url: string) => { Linking.openURL(url).catch(() => props.onNotice('Sayfa açılamadı. İnternet bağlantını kontrol et.')); };
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel="Profile dön" onPress={props.onBack} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, alignSelf: 'flex-start' }}><Ionicons name="chevron-back" size={20} color={C.green} /><Text style={[f.text, { color: C.green }]}>Profil</Text></Pressable>
    <Text accessibilityRole="header" style={[f.title, T.title(32)]}>{TITLES[props.section]}</Text>
    {section === 'reminder' && <View style={f.panel}><Text style={f.title}>Araç takımı</Text><Text style={f.muted}>{widgetsAvailable ? 'iPhone’unun ana ekranına veya kilit ekranına Kombiqo araç takımını ekle; günün tarifini uygulamayı açmadan gör. Bugün için seçtiğin kombini izler ve uygulamayı her açtığında yenilenir.' : 'Ana ekran ve kilit ekranı araç takımı iPhone uygulamasında kullanılabilir.'}</Text></View>}
    {section === 'reminder' && remindersAvailable && (!!props.morning || props.report || props.reminderHour !== undefined) && <RemindersOff text="Bildirimler kapalı, hatırlatmaların gelmez." onNotice={props.onNotice} />}
    {section === 'reminder' && remindersAvailable && <View style={f.panel}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Text style={[f.title, { flex: 1 }]}>Bugün ne giysem?</Text><Switch accessibilityLabel="Sabah kombin bildirimi" value={!!props.morning} onValueChange={on => props.onMorning(on ? MORNING_TIME : '')} trackColor={{ true: C.track }} /></View>
      <Text style={f.muted}>Her sabah günün kombinine çağıralım. Dokununca Bugün sayfan açılır.</Text>
      {!!props.morning && <TimeField label="Her sabah saat" value={props.morning} onChange={props.onMorning} />}</View>}
    {section === 'reminder' && remindersAvailable && <View style={f.panel}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Text style={[f.title, { flex: 1 }]}>Yarına hazırım</Text><Switch accessibilityLabel="Akşam hatırlatması" value={props.reminderHour !== undefined} onValueChange={on => props.onReminder(on ? 21 : undefined)} trackColor={{ true: C.track }} /></View>
      <Text style={f.muted}>Her akşam kısa bir hatırlatma. Dokununca yarının havası, kombini, öğünleri ve ilaçları tek ekranda açılır.</Text>
      {props.reminderHour !== undefined && <View style={f.row}>{REMINDER_HOURS.map(hour => <Chip key={hour} label={`${hour}:00`} selected={props.reminderHour === hour} onPress={() => props.onReminder(hour)} />)}</View>}</View>}
    {section === 'reminder' && remindersAvailable && <View style={f.panel}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Text style={[f.title, { flex: 1 }]}>Haftalık karnem</Text><Switch accessibilityLabel="Pazar akşamı karne bildirimi" value={props.report} onValueChange={props.onReport} trackColor={{ true: C.track }} /></View><Text style={f.muted}>Pazar akşamı saat 20:00’de, haftana birlikte bakmak için sessiz bir bildirim.</Text></View>}
    {section === 'privacy' && onlineAnalysisAvailable && <View style={f.panel}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Text style={[f.title, { flex: 1 }]}>Çevrimiçi inceleme</Text><Switch accessibilityLabel="Çevrimiçi fotoğraf incelemesine izin ver" value={props.online} onValueChange={props.onOnline} trackColor={{ true: C.track }} /></View><Text style={f.muted}>{onlineDisclosure}</Text></View>}
    {section === 'privacy' && (pressAvailable || props.press) && <View style={f.panel}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Text style={[f.title, { flex: 1 }]}>Mağaza görünümü</Text><Switch accessibilityLabel="Kıyafet görsellerinin mağaza görünümü için gönderilmesine izin ver" value={props.press} onValueChange={props.onPress} trackColor={{ true: C.track }} /></View><Text style={f.muted}>{pressDisclosure}</Text></View>}
    {section === 'data' && <View style={f.panel}><Text style={f.title}>Yedekleme</Text><Text style={f.muted}>Kayıtların yalnızca bu cihazda. Telefon değiştirmeden veya uygulamayı silmeden önce yedek al.</Text>
      {props.filesAvailable && <><Action label="Fotoğraflarla yedekle" onPress={props.onExport} /><Action label="Yedek dosyasından geri yükle" onPress={props.onRestoreFile} /></>}
      <Action label={props.filesAvailable ? 'Fotoğrafsız kopyala' : 'Yedeği panoya kopyala'} onPress={props.onCopy} /><Action label="Panodaki yedeği geri yükle" onPress={props.onRestoreClipboard} />
      <Text style={f.muted}>{props.filesAvailable ? 'Yedek dosyası kıyafetlerini, fotoğraflarını, kombinlerini, planlarını ve varsa kilo, beslenme, ilaç ve vitamin kayıtlarını içerir. Şifreli değildir. Panoya kopyalanan yedekte fotoğraf bulunmaz. ' : ''}Geri yükleme mevcut gardırobunun yerini alır.</Text></View>}
    {section === 'privacy' && <View style={f.panel}><Text style={f.title}>Gizlilik ve destek</Text><Text style={f.muted}>Gardırobun bu cihazda saklanır. Hava tahmini için yalnızca seçtiğin şehir veya izin verdiysen yaklaşık konumun iletilir.</Text>
      <Action label="Gizlilik politikası" onPress={() => open(PRIVACY_URL)} /><Action label="Destek ve iletişim" onPress={() => open(SUPPORT_URL)} /></View>}
    {section === 'data' && <View style={f.panel}><Text style={f.title}>Verilerim</Text>
      {props.hiddenCount > 0 && <Action label={`${props.hiddenCount} gizlenen öneriyi geri getir`} onPress={props.onRestoreHidden} />}
      {props.hasDemo && <Action label="Örnek parçaları kaldır" onPress={props.onRemoveDemo} />}
      <Action label="Tüm verilerimi sil" onPress={props.onDeleteAll} /><Text style={f.muted}>Kıyafetlerin, fotoğrafların, kombinlerin, planların, profilin, beslenme, ilaç ve vitamin kayıtların bu cihazdan silinir. Profil’deki “Çıkış yap” ile aynı işi yapar.</Text></View>}
    <Text style={[f.muted, { textAlign: 'center' }]}>Kombiqo {version}</Text>
  </>;
}
