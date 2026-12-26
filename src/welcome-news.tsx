import React, { useEffect, useRef } from 'react';
import { Animated, Image, Platform, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { MORNING_TIME, morningCalls } from './morning';
import { STAGE, T } from './theme';

export type News = 'morning' | 'weather' | 'dose' | 'evening';
/** What the app can come to the person with. Each line says what they get, not what the phone will ask. */
export const NEWS: { id: News; icon: React.ComponentProps<typeof Ionicons>['name']; title: string; body: string }[] = [
  { id: 'morning', icon: 'sunny-outline', title: 'Sabah kombinim', body: `Her sabah ${MORNING_TIME}’da günün önerisine çağıralım.` },
  { id: 'weather', icon: 'partly-sunny-outline', title: 'Havaya göre giyinmek', body: 'Yaklaşık konumunla, neredeysen oranın havasına göre.' },
  { id: 'dose', icon: 'medical-outline', title: 'İlaç ve vitamin saatim', body: 'Dengem’e yazdığın saatlerde kısa bir ding.' },
  { id: 'evening', icon: 'moon-outline', title: 'Yarına hazırlık', body: 'Akşam 21:00’de sessizce, sabah acele etme diye.' },
];

/** What will be seen on the lock screen: the real words of the reminder that was chosen last. */
export function NewsPreview({ about, name, calm }: { about: News; name: string; calm: boolean }) {
  const drop = useRef(new Animated.Value(1)).current;
  const first = morningCalls(name)[0];
  const { title, body, time } = about === 'dose' ? { title: 'D vitamini zamanı', body: 'Aldıysan Kombiqo’da işaretle.', time: '09:00' }
    : about === 'evening' ? { title: 'Yarına hazır mısın?', body: 'Yarının havasına ve kombinine birlikte bakalım, sabah acele etme.', time: '21:00' }
    : { title: first.title, body: first.body, time: MORNING_TIME };
  useEffect(() => { if (calm) return; drop.setValue(0); Animated.spring(drop, { toValue: 1, friction: 7, tension: 60, useNativeDriver: Platform.OS !== 'web' }).start(); }, [title]);
  return <View accessible accessibilityLabel={`Örnek bildirim: ${title} ${body}`} style={{ borderRadius: T.r(24), overflow: 'hidden', backgroundColor: STAGE.wall, padding: 14 }}>
    <Animated.View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, borderRadius: 20, padding: 12, minHeight: 80, backgroundColor: 'rgba(255,255,255,.9)', opacity: drop, transform: [{ translateY: drop.interpolate({ inputRange: [0, 1], outputRange: [-26, 0] }) }, { scale: drop.interpolate({ inputRange: [0, 1], outputRange: [.94, 1] }) }] }}>
      <Image source={require('../assets/icon.png')} style={{ width: 38, height: 38, borderRadius: 9 }} />
      <View style={{ flex: 1 }}><View style={{ flexDirection: 'row', gap: 8 }}><Text numberOfLines={1} style={{ flex: 1, fontSize: 14, lineHeight: 19, fontWeight: '700', color: '#1D1D1F' }}>{title}</Text><Text style={{ fontSize: 12, lineHeight: 19, color: '#6B6B70' }}>{time}</Text></View><Text numberOfLines={2} style={{ fontSize: 13, lineHeight: 18, color: '#3A3A3C' }}>{body}</Text></View>
    </Animated.View>
  </View>;
}
