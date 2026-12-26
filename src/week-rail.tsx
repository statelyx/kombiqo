import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { Garment } from './domain';
import { GarmentArt } from './garment-art';
import { below, Rail } from './rail';
import type { ReportDay } from './report';
import { dayLabel, dayName } from './place-sheet';
import { C, STAGE, T } from './theme';

// One piece stands for the day: the dress or the top, since the same coat may be worn all winter.
const front = (items: Garment[]) => ['Elbiseler', 'Üstler', 'Dış giyim', 'Altlar'].map(category => items.find(item => item.category === category)).find(Boolean);
/** Seven hangers on the wardrobe's own rail, Monday first. A day without a record keeps its empty hanger. */
export function WeekRail({ days, height, value, onSelect, still }: { days: ReportDay[]; height: number; value?: string; onSelect?: (date: string) => void; /** For a picture: nothing moves. */ still?: boolean }) {
  const [width, setWidth] = useState(0), sway = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (still) return; let active = true; void AccessibilityInfo.isReduceMotionEnabled().then(calm => { if (calm || !active) return; sway.setValue(1); Animated.spring(sway, { toValue: 0, friction: 3.2, tension: 30, useNativeDriver: true }).start(); }); return () => { active = false; }; }, []);
  // The outer pieces are wider than their share of the rail, so the row starts a little inside.
  const edge = width * .045, slot = (width - edge * 2) / 7, rise = height * .1, size = Math.min(slot * 2, height * .56), top = height * .07, thick = Math.max(3, height * .014);
  return <View onLayout={event => setWidth(event.nativeEvent.layout.width)} style={{ height }}>
    {width > 0 && <><View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: top - thick * 1.5 }}><Rail rise={rise} width={width} color={STAGE.line} thick={thick} /></View>
      {days.map((day, i) => {
        const item = front(day.items), middle = edge + slot * (i + .5), hook = top + rise * below(middle / width), bare = !!item?.image && !item.studio, own = item ? bare ? size * .8 : size : size * .62;
        return <Animated.View key={day.date} pointerEvents="none" style={{ position: 'absolute', left: middle - own / 2, top: hook - 2, transformOrigin: 'top', transform: [{ rotate: sway.interpolate({ inputRange: [-1, 1], outputRange: i % 2 ? ['4deg', '-4deg'] : ['-3deg', '3deg'] }) }] }}>
          {item ? <GarmentArt item={{ ...item, backdrop: item.cutout ? 'Şeffaf' : item.backdrop }} size={own} lifted /> : <Svg width={own} height={own * .5} viewBox="0 0 100 50" opacity={day.ahead ? .28 : .6}><Path d="M44 9 C43 1 56 0 56 8 C56 13 50 13 50 19 L50 21 L14 40 Q10 45 17 45 L83 45 Q90 45 86 40 L50 21" fill="none" stroke={STAGE.hanger} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /></Svg>}
        </Animated.View>;
      })}
      <View style={{ position: 'absolute', left: edge, right: edge, top: 0, bottom: 0, flexDirection: 'row' }}>{days.map(day => { const on = value === day.date; return <Pressable key={day.date} disabled={!onSelect || day.ahead} accessibilityRole={onSelect ? 'button' : 'text'} accessibilityState={onSelect && { selected: on, disabled: day.ahead }} accessibilityLabel={`${dayLabel(day.date)}, ${day.ahead ? 'henüz gelmedi' : day.items.length ? day.items.map(item => item.name).join(', ') : 'not yok'}`} onPress={() => onSelect?.(day.date)} style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center' }}>
        <View style={{ minWidth: 34, paddingHorizontal: 4, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? STAGE.ink : 'transparent' }}><Text style={{ fontSize: 12, fontWeight: on ? '700' : '500', color: on ? STAGE.wall : STAGE.ink, opacity: day.ahead ? .5 : 1 }}>{dayName(day.date)}</Text></View></Pressable>; })}</View></>}
  </View>;
}
/** The tones of the week, each as wide as it was worn. */
export function ToneBar({ colors, height = 14 }: { colors: { name: string; hex: string; share: number }[]; height?: number }) {
  return <View accessible accessibilityLabel={`Haftanın renkleri: ${colors.map(color => color.name).join(', ')}`} style={{ flexDirection: 'row', height, borderRadius: T.r(height / 2), overflow: 'hidden', gap: 2, borderWidth: 1, borderColor: C.hairlineStrong }}>{colors.map(color => <View key={color.name} style={{ flex: color.share, backgroundColor: color.hex }} />)}</View>;
}
