import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Modal, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import Svg, { Defs, Ellipse, RadialGradient, Rect, Stop } from 'react-native-svg';
import { choicesFor } from './choices';
import type { DailyOutfit } from './daily';
import { AppData, Outfit } from './domain';
import { turkeyDate } from './day-planner';
import { DayWeather } from './hourly-weather';
import { dayParts, Hour, isSteady, outlook, skyOf } from './hours';
import { OutfitView, partsOf } from './outfit-view';
import { Big, RoundButton, s } from './page-ui';
import { C, STAGE, T } from './theme';

const hello = (hour: number) => hour < 5 ? 'İyi geceler' : hour < 11 ? 'Günaydın' : hour < 18 ? 'İyi günler' : 'İyi akşamlar';
/** The light on the wall behind the clothes, and their shadow on the floor. */
const Light = React.memo(function Light({ width, height }: { width: number; height: number }) {
  return <Svg width={width} height={height} style={{ position: 'absolute' }} pointerEvents="none"><Defs>
    <RadialGradient id="light" cx="50%" cy="38%" rx="62%" ry="52%"><Stop offset="0" stopColor="#FFFFFF" stopOpacity={STAGE.glow * .62} /><Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} /></RadialGradient>
    <RadialGradient id="ground" cx="50%" cy="50%" rx="50%" ry="50%"><Stop offset="0" stopColor={STAGE.shade} stopOpacity={.2} /><Stop offset="1" stopColor={STAGE.shade} stopOpacity={0} /></RadialGradient>
  </Defs><Rect width={width} height={height} fill="url(#light)" /><Ellipse cx={width / 2} cy={height - 16} rx={width * .34} ry={13} fill="url(#ground)" /></Svg>;
});

/** The first thing on the first opening of a day: the weather in one look, and the outfit that suits it, dressed. */
export function Greeting({ data, daily, hours, onWear, onOpen, onClose }: { data: AppData; daily: DailyOutfit; hours: Hour[]; onWear: (outfit: Outfit) => void; onOpen: (outfit: Outfit) => void; onClose: () => void }) {
  const [choices] = useState(() => choicesFor(data, turkeyDate(), daily.outfit, daily.weather)), [at, setAt] = useState(0), outfit = choices[at % choices.length], parts = partsOf(outfit, data.items);
  const { top, bottom } = useSafeAreaInsets(), { width: screen, height } = useWindowDimensions(), width = Math.min(700, screen), [room, setRoom] = useState(0);
  const rise = useRef(new Animated.Value(0)).current, dressing = useRef(new Animated.Value(0)).current, calm = useRef<boolean>(undefined);
  useEffect(() => { let shown = true; void AccessibilityInfo.isReduceMotionEnabled().then(value => {
    if (!shown) return;
    calm.current = value;
    if (value) { rise.setValue(1); dressing.setValue(1); return; }
    Animated.timing(rise, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    dress();
  }); return () => { shown = false; }; }, []);
  const dress = () => { dressing.setValue(0); Animated.timing(dressing, { toValue: 1, duration: 1100, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); };
  const next = () => { if (!calm.current) dressing.setValue(0); setAt(value => value + 1); };
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } if (!calm.current) dress(); }, [at]);
  const hour = new Date(Date.now() + 10800000).getUTCHours(), name = data.profile?.name.trim(), { weather } = daily, now = hours[0]?.temperature, wet = hours.slice(0, 14).some(entry => entry.rain), parted = !isSteady(dayParts(hours.slice(0, 18), 3));
  // The row below already tells how warm it gets; up here only what one would step outside unprepared for.
  const says = wet || !parted || !data.weatherCity ? outlook(hours) : `${data.weatherCity}, yağış yok`;
  const appear = (from: number) => ({ opacity: rise.interpolate({ inputRange: [from, from + .5], outputRange: [0, 1], extrapolate: 'clamp' }), transform: [{ translateY: rise.interpolate({ inputRange: [from, from + .5], outputRange: [18, 0], extrapolate: 'clamp' }) }] });
  return <Modal visible animationType="fade" onRequestClose={onClose}><View style={{ flex: 1, backgroundColor: STAGE.wall }}>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, paddingTop: top + 8, width: '100%', maxWidth: 700, alignSelf: 'center' }}>
      <View style={{ paddingHorizontal: 22, flexDirection: 'row', alignItems: 'flex-start', gap: 14 }}>
        <Animated.View style={[{ flex: 1 }, appear(0)]}>
          <Text accessibilityRole="header" style={[T.title(29), { color: STAGE.ink }]}>{hello(hour)}{name ? `, ${name}` : ''}</Text>
          {weather && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 3 }}><Ionicons name={skyOf(hours, weather.rain)} size={17} color={STAGE.ink} /><Text style={{ color: STAGE.ink, fontSize: 15, lineHeight: 21, flex: 1 }}><Text style={{ fontWeight: '700' }}>{now === undefined ? weather.temperature : `${now}°`}</Text>{says ? `  ${says}` : data.weatherCity ? `  ${data.weatherCity}` : ''}</Text></View>}
        </Animated.View>
        <RoundButton icon="close" label="Güne geç" onPress={onClose} />
      </View>
      <View onLayout={event => setRoom(event.nativeEvent.layout.height)} style={{ flex: 1, minHeight: Math.max(270, height * .4), marginTop: 6 }}>
        {room > 0 && <View style={{ position: 'absolute', left: 0, right: 0, top: 0 }}><Light width={width} height={room} /><OutfitView key={outfit.id} parts={parts} height={room} plain dressing={dressing} /></View>}
      </View>
      <Animated.View style={[{ backgroundColor: C.bg, borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingHorizontal: 22, paddingTop: 20, paddingBottom: 14, gap: 16 }, appear(.3)]}>
        <View style={{ gap: 4 }}><Text style={[T.title(23), { color: C.ink }]}>{outfit.title}</Text><Text style={s.muted}>{outfit.reason}</Text></View>
        <DayWeather hours={hours.slice(0, 18)} />
      </Animated.View>
    </ScrollView>
    <Animated.View style={[{ backgroundColor: C.bg, paddingBottom: Math.max(16, bottom + 4) }, appear(.3)]}>
      <View style={{ width: '100%', maxWidth: 700, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 4, flexDirection: 'row', gap: 10 }}><Big flex={1.35} label="Bunu giyiyorum" icon="checkmark" onPress={() => onWear(outfit)} />{choices.length > 1 ? <Big flex={1} secondary label="Başka göster" onPress={next} /> : <Big flex={1} secondary label="Düzenle" onPress={() => onOpen(outfit)} />}</View>
    </Animated.View>
  </View></Modal>;
}
