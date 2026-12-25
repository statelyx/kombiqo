import React from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { version } from '../package.json';
import { Action, f } from './feature-ui';
import { PRIVACY_URL, SUPPORT_URL } from './links';
import { C, SERIF } from './theme';

type Props = {
  filesAvailable: boolean; hasDemo: boolean; hiddenCount: number;
  onBack: () => void; onProfile: () => void; onNotice: (text: string) => void;
  onExport: () => void; onRestoreFile: () => void; onCopy: () => void; onRestoreClipboard: () => void;
  onRestoreHidden: () => void; onRemoveDemo: () => void; onDeleteAll: () => void;
};
export function Settings(props: Props) {
  const open = (url: string) => { Linking.openURL(url).catch(() => props.onNotice('Sayfa açılamadı. İnternet bağlantını kontrol et.')); };
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel="Geri dön" onPress={props.onBack} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, alignSelf: 'flex-start' }}><Ionicons name="chevron-back" size={20} color={C.green} /><Text style={[f.text, { color: C.green }]}>Geri</Text></Pressable>
    <Text accessibilityRole="header" style={[f.title, { fontFamily: SERIF, fontSize: 32 }]}>Ayarlar</Text>
    <View style={f.panel}><Text style={f.title}>Profil</Text><Text style={f.muted}>Adın, markaların ve öneri tercihlerin.</Text><Action label="Profilimi düzenle" onPress={props.onProfile} /></View>
    <View style={f.panel}><Text style={f.title}>Yedekleme</Text><Text style={f.muted}>Kayıtların yalnızca bu cihazda. Telefon değiştirmeden veya uygulamayı silmeden önce yedek al.</Text>
      {props.filesAvailable && <><Action label="Fotoğraflarla yedekle" onPress={props.onExport} /><Action label="Yedek dosyasından geri yükle" onPress={props.onRestoreFile} /></>}
      <Action label={props.filesAvailable ? 'Fotoğrafsız kopyala' : 'Yedeği panoya kopyala'} onPress={props.onCopy} /><Action label="Panodaki yedeği geri yükle" onPress={props.onRestoreClipboard} />
      <Text style={f.muted}>{props.filesAvailable ? 'Yedek dosyası kıyafetlerini, fotoğraflarını, kombinlerini ve planlarını içerir. Panoya kopyalanan yedekte fotoğraf bulunmaz. ' : ''}Geri yükleme mevcut gardırobunun yerini alır.</Text></View>
    <View style={f.panel}><Text style={f.title}>Gizlilik ve destek</Text><Text style={f.muted}>Gardırobun bu cihazda saklanır. Fotoğrafın, yalnızca çevrimiçi incelemeye izin verirsen analiz servisine gönderilir. Hava tahmini için yalnızca seçtiğin şehir iletilir.</Text>
      <Action label="Gizlilik politikası" onPress={() => open(PRIVACY_URL)} /><Action label="Destek ve iletişim" onPress={() => open(SUPPORT_URL)} /></View>
    <View style={f.panel}><Text style={f.title}>Verilerim</Text>
      {props.hiddenCount > 0 && <Action label={`${props.hiddenCount} gizlenen öneriyi geri getir`} onPress={props.onRestoreHidden} />}
      {props.hasDemo && <Action label="Örnek parçaları kaldır" onPress={props.onRemoveDemo} />}
      <Action label="Tüm verilerimi sil" onPress={props.onDeleteAll} /><Text style={f.muted}>Kıyafetlerin, fotoğrafların, kombinlerin, planların ve profilin bu cihazdan silinir.</Text></View>
    <Text style={[f.muted, { textAlign: 'center' }]}>Kombiqo {version}</Text>
  </>;
}
