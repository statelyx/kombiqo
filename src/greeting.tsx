import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Modal, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { choicesFor } from './choices';
import type { DailyOutfit } from './daily';
import { AppData, Outfit } from './domain';
import { turkeyDate } from './day-planner';
import { HourlyWeather } from './hourly-weather';
import { Hour, isNight, outlook } from './hours';
import { OutfitRack, partsOf } from './outfit-rack';
import { Big, RoundButton, s } from './page-ui';
import { C, STAGE, T } from './theme';

const hello = (hour: number) => hour < 5 ? 'İyi geceler' : hour < 11 ? 'Günaydın' : hour < 18 ? 'İyi günler' : 'İyi akşamlar';
/** The first thing on the first opening of a day: the weather, and the outfit that suits it. */
export function Greeting({ data, daily, hours, onWear, onOpen, onClose }: { data: AppData; daily: DailyOutfit; hours: Hour[]; onWear: (outfit: Outfit) => void; onOpen: (outfit: Outfit) => void; onClose: () => void }) {
  const [choices] = useState(() => choicesFor(data, turkeyDate(), daily.outfit, daily.weather)), [at, setAt] = useState(0), outfit = choices[at % choices.length];
  const { top, bottom } = useSafeAreaInsets(), { height } = useWindowDimensions(), rise = useRef(new Animated.Value(0)).current, sway = useRef(new Animated.Value(0)).current;
  useEffect(() => { void AccessibilityInfo.isReduceMotionEnabled().then(calm => { if (calm) rise.setValue(1); else Animated.timing(rise, { toValue: 1, duration: 750, useNativeDriver: true }).start(); }); }, []);
  // The clothes swing in like something just hung on the rail.
  useEffect(() => { void AccessibilityInfo.isReduceMotionEnabled().then(calm => { if (calm) return; sway.setValue(1); Animated.spring(sway, { toValue: 0, friction: 3.2, tension: 34, useNativeDriver: true }).start(); }); }, [at]);
  const hour = new Date(Date.now() + 10800000).getUTCHours(), name = data.profile?.name.trim(), { weather } = daily, wet = weather?.rain;
  const appear = (from: number) => ({ opacity: rise.interpolate({ inputRange: [from, Math.min(1, from + .45)], outputRange: [0, 1], extrapolate: 'clamp' }), transform: [{ translateY: rise.interpolate({ inputRange: [from, Math.min(1, from + .45)], outputRange: [22, 0], extrapolate: 'clamp' }) }] });
  return <Modal visible animationType="fade" onRequestClose={onClose}><View style={{ flex: 1, backgroundColor: STAGE.wall }}>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, paddingTop: top + 10, width: '100%', maxWidth: 700, alignSelf: 'center' }}>
      <View style={{ paddingHorizontal: 22, flexDirection: 'row', gap: 12 }}><Animated.View style={[{ flex: 1 }, appear(0)]}>
        <Text style={{ color: STAGE.ink, fontSize: 15, lineHeight: 22 }}>{hello(hour)}{name ? `, ${name}` : ''}</Text>
        <Text accessibilityRole="header" style={[T.title(30), { color: STAGE.ink, marginTop: 4 }]}>{weather ? `Bugün ${weather.temperature}.\nBu kombin tam sana göre.` : 'Bugün bu kombin\nsana çok yakışır.'}</Text>
      </Animated.View><RoundButton icon="close" label="Güne geç" onPress={onClose} /></View>
      {weather && <Animated.View style={[{ paddingHorizontal: 22, marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 8 }, appear(.12)]}><Ionicons name={wet ? 'rainy' : isNight(Math.floor(Date.now() / 3600000) * 3600000) ? 'moon' : 'partly-sunny'} size={18} color={STAGE.ink} /><Text style={{ color: STAGE.ink, fontSize: 14, lineHeight: 20, flex: 1 }}>{[data.weatherCity, outlook(hours)].filter(Boolean).join(' · ')}</Text></Animated.View>}
      <Animated.View style={[{ flex: 1, justifyContent: 'center', marginTop: 10 }, appear(.25)]}><Animated.View style={{ transform: [{ rotate: sway.interpolate({ inputRange: [-1, 1], outputRange: ['-3deg', '3deg'] }) }], transformOrigin: 'top' }}><OutfitRack parts={partsOf(outfit, data.items)} height={Math.max(260, Math.min(430, height * .42))} plain /></Animated.View></Animated.View>
      <Animated.View style={[{ backgroundColor: C.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 22, paddingBottom: Math.max(20, bottom + 8), gap: 12 }, appear(.4)]}>
        <View><Text style={[T.title(23), { color: C.ink }]}>{outfit.title}</Text><Text style={s.muted}>{outfit.reason}</Text></View>
        {hours.length > 1 && <View style={{ marginHorizontal: -8 }}><HourlyWeather hours={hours.slice(0, 14)} /></View>}
        <View style={{ flexDirection: 'row', gap: 10 }}><Big flex={1.35} label="Bunu giyiyorum" icon="checkmark" onPress={() => onWear(outfit)} />{choices.length > 1 ? <Big flex={1} secondary label="Başka göster" onPress={() => setAt(value => value + 1)} /> : <Big flex={1} secondary label="Düzenle" onPress={() => onOpen(outfit)} />}</View>
      </Animated.View>
    </ScrollView>
  </View></Modal>;
}
