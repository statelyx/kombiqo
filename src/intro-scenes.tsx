import React from 'react';
import { Animated, Image, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Stop } from 'react-native-svg';
import { itemOf } from './dishes';
import { DAY, PLATE, introLine } from './intro-line';
import { mix } from './palettes';
import { SMALL } from './small-pictures';
import { STARTERS } from './starters';
import { T } from './theme';
import { nutrition, spreadOf } from './wellness';
import { range } from './wellness-ui';

export type Line = ReturnType<typeof introLine>;
/** Follows the finger: values over page positions, clamped at both ends. */
export type Follow = <V extends number | string>(pages: number[], values: V[]) => Animated.AnimatedInterpolation<V>;
type Cloth = { art: string; ratio: number; tall: number };
/** An outfit of the second page, with what is said about it. */
export type Look = { coat: Cloth; top: Cloth; legs: Cloth; shoes: Cloth; note: string; spoken: string };
type Scene = { line: Line; follow: Follow; width: number; ink: string };

export const METAL = '#CBA468';
/** One page's stretch of the line, drawn as polished metal like the wardrobe rail. */
export const Metal = React.memo(function Metal({ d, width, height, dark }: { d: string; width: number; height: number; dark?: boolean }) {
  const draw = (dy: number, size: number, ink: string, opacity = 1) => <Path d={d} transform={`translate(0 ${dy})`} stroke={ink} strokeWidth={size} strokeOpacity={opacity} strokeLinejoin="round" fill="none" />;
  return <Svg width={width} height={height} style={{ position: 'absolute', left: 0, top: 0 }}>
    <G>{[3, 6, 10].map(size => <G key={size}>{draw(size * .7, size * 1.3, dark ? '#000000' : '#5B4424', dark ? .1 : .05)}</G>)}</G>
    {draw(0, 5.2, mix(METAL, '#000000', .42))}{draw(-.3, 4.2, METAL)}{draw(1, 1.3, mix(METAL, '#000000', .34))}{draw(-1.1, 1.1, mix(METAL, '#FFFFFF', .85))}
  </Svg>;
});

// Rings of one plain colour that add up to a soft glow. A gradient that fades out loses its bright middle on the iPhone (seen in 1.9.0).
const HALO = Array.from({ length: 16 }, (_, i) => 49 - i * 2.6);
/** The light that runs along the line. */
export const Glow = React.memo(function Glow({ size }: { size: number }) {
  return <Svg width={size} height={size} viewBox="0 0 100 100">
    {HALO.map((r, i) => <Circle key={r} cx="50" cy="50" r={r} fill="#FFCF7A" fillOpacity={.012 + i * .0062} />)}
    <Circle cx="50" cy="50" r="12.5" fill="#FFE9BC" fillOpacity={.8} /><Circle cx="50" cy="50" r="9.5" fill="#FFFBF0" />
  </Svg>;
});

// Short strokes around a circle that light up one after the other as the light passes them.
function Ticks({ line, follow, page, count, color, faint, inside }: Scene & { page: typeof PLATE | typeof DAY; count: number; color: string; faint: string; inside: number }) {
  const { radius, centre } = line;
  return <>{Array.from({ length: count }, (_, i) => {
    const degrees = i * 360 / count, at = line.passes(page, degrees), big = i % (count / 4) === 0, long = big ? 11 : 7;
    const place = { position: 'absolute' as const, left: centre.x - 1, top: centre.y - radius + inside, width: 2, height: long, borderRadius: 1, transformOrigin: [1, radius - inside, 0], transform: [{ rotate: `${degrees}deg` }] };
    return <React.Fragment key={i}><View style={[place, { backgroundColor: faint }]} /><Animated.View style={[place, { backgroundColor: color, opacity: follow([at - .03, at + .02], [0, 1]) }]} /></React.Fragment>;
  })}</>;
}

// --- The plate ---------------------------------------------------------------

export const MEAL = ['kuruFasulye', 'pilav', 'ayran'];
const parts = MEAL.map(food => ({ food, grams: itemOf(food).grams }));
/** Worked out by Dengem itself, so the first number a person sees is one the app stands behind. */
export const mealText = () => range(nutrition(parts).kcal, spreadOf(parts));
// Points spread evenly over a disc, like seeds in a sunflower.
const strew = (count: number, reach: number) => Array.from({ length: count }, (_, i) => { const r = Math.sqrt((i + .6) / count) * reach, turn = i * 2.39996; return { x: 50 + Math.cos(turn) * r, y: 50 + Math.sin(turn) * r, tilt: i * 67 % 180 }; });
const Bowl = ({ id, children, ware = '#FFFFFF', edge = '#E4DACB' }: { id: string; children: React.ReactNode; ware?: string; edge?: string }) => <Svg width="100%" height="100%" viewBox="0 0 100 100">
  <Defs><RadialGradient id={`${id}-under`} cx="50%" cy="50%" r="50%"><Stop offset=".8" stopColor="#4A2B14" stopOpacity={.3} /><Stop offset="1" stopColor="#4A2B14" stopOpacity={0} /></RadialGradient>
    <RadialGradient id={`${id}-sauce`} cx="40%" cy="34%" r="70%"><Stop offset="0" stopColor="#DE7A3F" /><Stop offset=".6" stopColor="#C4562A" /><Stop offset="1" stopColor="#9C3D1C" /></RadialGradient>
    <RadialGradient id={`${id}-pale`} cx="42%" cy="36%" r="65%"><Stop offset="0" stopColor="#FFFEFA" /><Stop offset="1" stopColor="#EFE4CD" /></RadialGradient></Defs>
  <Ellipse cx="51" cy="54" rx="49" ry="46" fill={`url(#${id}-under)`} /><Circle cx="50" cy="49" r="45" fill={ware} stroke={edge} strokeWidth="1" />{children}</Svg>;
const Beans = React.memo(() => <Bowl id="beans"><Circle cx="50" cy="49" r="37.5" fill="#C4562A" /><Circle cx="50" cy="49" r="37.5" fill="url(#beans-sauce)" stroke="#8E3817" strokeOpacity={.35} strokeWidth="1.4" />
  {strew(24, 31).map(({ x, y, tilt }, i) => <G key={i} transform={`rotate(${tilt} ${x} ${y})`}><Ellipse cx={x + .5} cy={y + .9} rx="5.6" ry="3.5" fill="#7D2F12" fillOpacity={.45} /><Ellipse cx={x} cy={y} rx="5.5" ry="3.3" fill={i % 3 ? '#F3E0BD' : '#EBD2A6'} /><Ellipse cx={x - 1} cy={y - 1} rx="2.7" ry=".9" fill="#FFFFFF" fillOpacity={.65} /></G>)}
  {strew(7, 27).map(({ x, y, tilt }, i) => <Path key={i} transform={`rotate(${tilt} ${x} ${y})`} d={`M${x - 2.4} ${y} Q${x} ${y - 2.6} ${x + 2.4} ${y} Q${x} ${y + 2} ${x - 2.4} ${y}Z`} fill="#5E7D3A" />)}</Bowl>);
const Rice = React.memo(() => <Bowl id="rice"><Circle cx="50" cy="49" r="36" fill="none" stroke="#E9DFD0" strokeWidth="1.2" /><Circle cx="50" cy="49" r="31" fill="#F8F1E2" /><Circle cx="50" cy="49" r="31" fill="url(#rice-pale)" />
  {strew(120, 30).map(({ x, y, tilt }, i) => <Ellipse key={i} cx={x} cy={y - 1} rx="2.7" ry=".95" transform={`rotate(${tilt} ${x} ${y - 1})`} fill={i % 9 === 4 ? '#D79B4E' : i % 2 ? '#FFFFFF' : '#F6EBD4'} stroke="#CDB98F" strokeOpacity={.5} strokeWidth=".35" />)}</Bowl>);
const Ayran = React.memo(() => <Bowl id="ayran" ware="#D59A6B" edge="#A66B40"><Circle cx="50" cy="49" r="38" fill="#B97A4B" /><Circle cx="50" cy="49" r="36" fill="#F8F1E2" /><Circle cx="50" cy="49" r="36" fill="url(#ayran-pale)" />
  {strew(22, 31).map(({ x, y }, i) => <Circle key={i} cx={x} cy={y - 1} r={1.4 + i % 4 * .9} fill="#FFFFFF" stroke="#DCCFB6" strokeWidth=".6" />)}</Bowl>);

export function PlateScene(scene: Scene) {
  const { line: { radius: R, centre, passes }, follow, ink } = scene, rise = passes(PLATE, PLATE_LAST);
  const dish = (Food: React.ComponentType, x: number, y: number, size: number, degrees: number) => { const at = passes(PLATE, degrees); return <Animated.View key={degrees} style={{ position: 'absolute', left: centre.x + x * R - size * R, top: centre.y + y * R - size * R, width: size * R * 2, height: size * R * 2, opacity: follow([at - .12, at], [0, 1]), transform: [{ scale: follow([at - .12, at + .05, at + .1], [.6, 1.05, 1]) }, { rotate: follow([at - .12, at + .1], ['-50deg', '0deg']) }] }}><Food /></Animated.View>; };
  return <View accessible accessibilityLabel={`Kuru fasulye, pilav ve ayran, yaklaşık ${mealText()}`} pointerEvents="none">
    <View style={{ position: 'absolute', left: centre.x - R * .84, top: centre.y - R * .84, width: R * 1.68, height: R * 1.68, borderRadius: R, backgroundColor: '#FFFFFF', opacity: .38 }} />
    <Ticks {...scene} page={PLATE} count={48} color="#A84A32" faint="#A84A3233" inside={9} />
    {dish(Beans, -.29, -.2, .43, 40)}{dish(Rice, .4, .13, .36, 100)}{dish(Ayran, .3, -.47, .21, 150)}
    <Animated.View style={{ position: 'absolute', left: centre.x - R, width: R * 2, top: centre.y + R * .4, alignItems: 'center', opacity: follow([rise - .15, rise], [0, 1]) }}><Text allowFontScaling={false} style={[T.title(R * .17), { color: ink }]}>{mealText().replace(' kcal', '')}</Text><Text allowFontScaling={false} style={{ color: ink, fontSize: 11.5, opacity: .75 }}>yaklaşık kcal</Text></Animated.View>
    <Animated.View style={{ position: 'absolute', left: 0, width: centre.x * 2, top: centre.y + R + 16, alignItems: 'center', opacity: follow([1.45, 1.8], [0, 1]), transform: [{ translateX: follow([1.4, 2], [70, 0]) }] }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFFDF8', borderRadius: 22, paddingHorizontal: 16, height: 40 }}><Ionicons name="create-outline" size={16} color="#A84A32" /><View style={{ flexDirection: 'row' }}>{TYPED.map(([word, degrees]) => { const at = passes(PLATE, degrees) - .08; return <Animated.Text key={word} allowFontScaling={false} style={{ color: ink, fontSize: 14, opacity: follow([at - .04, at], [0, 1]) }}>{word}</Animated.Text>; })}</View></View></Animated.View>
  </View>;
}
const PLATE_LAST = 235;
// Each word is written just before its dish arrives.
const TYPED: [string, number][] = [['kuru fasulye', 40], [', pilav', 100], [', ayran', 150]];

// --- The day -----------------------------------------------------------------

type Deed = { hour: number; time: string; label: string; icon: React.ComponentProps<typeof Ionicons>['name']; side: 'right' | 'under' | 'over' | 'left' };
const DEEDS: Deed[] = [
  { hour: 8, time: '08.00', label: 'D vitamini', icon: 'medkit-outline', side: 'right' }, { hour: 13, time: '13.00', label: 'Dördüncü bardak su', icon: 'water-outline', side: 'under' },
  { hour: 18.5, time: '18.30', label: '20 dk hareket', icon: 'walk-outline', side: 'left' }, { hour: 22, time: '22.00', label: 'Yarının kombini', icon: 'shirt-outline', side: 'over' },
];
export function DayScene(scene: Scene) {
  const { line: { radius: R, centre, passes }, follow, ink, width } = scene, noon = passes(DAY, 180), dusk = passes(DAY, 285);
  return <View accessible accessibilityLabel={`Bir günün: ${DEEDS.map(deed => `${deed.time} ${deed.label}`).join(', ')}`} pointerEvents="none">
    {STARS.map(([x, y, size], i) => <Animated.View key={i} style={{ position: 'absolute', left: x * width, top: centre.y + y * R, width: size, height: size, borderRadius: size, backgroundColor: '#FFFFFF', opacity: follow([2.3 + i * .04, 2.8 + i * .02], [0, .55]) }} />)}
    <Ticks {...scene} page={DAY} count={48} color="#F0D29B" faint="#FFFFFF2E" inside={10} />
    {[0, 6, 12, 18].map(hour => { const turn = hour * Math.PI / 12; return <Text key={hour} allowFontScaling={false} style={{ position: 'absolute', left: centre.x + Math.sin(turn) * R * .7 - 15, top: centre.y - Math.cos(turn) * R * .7 - 9, width: 30, textAlign: 'center', fontSize: 13, lineHeight: 18, color: ink, opacity: .6 }}>{String(hour).padStart(2, '0')}</Text>; })}
    <View style={{ position: 'absolute', left: centre.x - 30, top: centre.y - 30, width: 60, height: 60, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{ position: 'absolute', opacity: follow([noon, dusk], [1, 0]), transform: [{ translateY: follow([noon, dusk], [0, 26]) }, { rotate: follow([2, 3], ['-90deg', '60deg']) }] }}><Ionicons name="sunny" size={50} color="#F2C879" /></Animated.View>
      <Animated.View style={{ position: 'absolute', opacity: follow([dusk - .06, 2.97], [0, 1]), transform: [{ translateY: follow([dusk - .06, 3], [-26, 0]) }, { rotate: '-12deg' }] }}><Ionicons name="moon" size={42} color="#E9EEF8" /></Animated.View>
    </View>
    {DEEDS.map(({ hour, time, label, icon, side }) => {
      const turn = hour * Math.PI / 12, x = centre.x + Math.sin(turn) * R, y = centre.y - Math.cos(turn) * R, at = passes(DAY, hour * 15), text = side === 'right' ? { left: x + 25, top: y - 17, width: Math.max(60, width - x - 29) } : side === 'left' ? { left: Math.max(4, x - 62), width: 62, top: y + 24 } : side === 'over' ? { left: x - 78, width: 116, top: y - 56 } : { left: x - 40, width: 80, top: y + 23 };
      return <React.Fragment key={hour}>
        <Animated.View style={{ position: 'absolute', left: x - 19, top: y - 19, width: 38, height: 38, borderRadius: 19, backgroundColor: '#F6EBD6', alignItems: 'center', justifyContent: 'center', opacity: follow([at - .02, at + .02], [0, 1]), transform: [{ scale: follow([at - .03, at + .04, at + .09], [.3, 1.18, 1]) }] }}><Ionicons name={icon} size={19} color="#22304C" /></Animated.View>
        <Animated.View style={[{ position: 'absolute', opacity: follow([at - .02, at + .02], [0, 1]) }, text]}><Text allowFontScaling={false} style={{ color: '#F0D29B', fontSize: 11.5, lineHeight: 15, fontWeight: '600', textAlign: side === 'right' ? 'left' : 'center' }}>{time}</Text><Text allowFontScaling={false} style={{ color: ink, fontSize: 12.5, lineHeight: 16, textAlign: side === 'right' ? 'left' : 'center' }}>{label}</Text></Animated.View>
      </React.Fragment>;
    })}
  </View>;
}
const STARS = [[.08, -1.02, 2], [.24, -1.42, 3], [.71, -1.36, 2], [.9, -1.12, 3], [.94, -.42, 2], [.07, .78, 2], [.86, 1.02, 2], [.61, 1.3, 3], [.33, -1.2, 2]];

// --- Everything together -------------------------------------------------------

const TAGS = [{ text: 'Kombinin', room: '#D5E3EC' }, { text: 'Sofran', room: '#F2DCC9' }, { text: 'Günün', room: '#1A2540' }], CORD = [.03, .1, .05];
/** What the earlier pages showed comes back as three clothing labels on the hanger that the line has become. `sway` goes from -1 to 1. */
export function TagScene({ line, follow, width, ink, sway, outfit }: Scene & { sway: Animated.Value; /** The outfit the person left on the second page. */ outfit: Look }) {
  const bar = line.centre.y - line.depth * .07, wide = Math.min(112, width * .255), tall = Math.min(wide * 1.42, line.depth * .42), room = tall - 58, side = Math.min(wide - 12, room);
  const cloth = (art: string, ratio: number, height: number, place: object) => <Image source={SMALL[art] ?? STARTERS[art]} accessible={false} resizeMode="contain" style={[{ position: 'absolute', height, width: height * ratio }, place]} />;
  const pictures = [
    <View key="outfit" style={{ width: side, height: room }}>{cloth(outfit.legs.art, outfit.legs.ratio, room * .94, { right: side * .04, top: room * .04 })}{cloth(outfit.coat.art, outfit.coat.ratio, room * .84, { left: 0, top: room * .04 })}{cloth(outfit.shoes.art, outfit.shoes.ratio, side * .42 / outfit.shoes.ratio, { left: side * .34, bottom: room * .03 })}</View>,
    <View key="plate" style={{ width: side * .92, height: side * .92 }}><Beans /></View>,
    <Svg key="day" width={side * .9} height={side * .9} viewBox="0 0 100 100"><Circle cx="50" cy="50" r="44" stroke={METAL} strokeWidth="4" fill="none" />{Array.from({ length: 24 }, (_, k) => <Path key={k} d={`M50 13V${k % 6 ? 17 : 20}`} stroke="#F0D29B" strokeWidth="1.6" transform={`rotate(${k * 15} 50 50)`} />)}<Path d="M58 33A18 18 0 1 0 67 58A15 15 0 0 1 58 33Z" fill="#E9EEF8" /></Svg>,
  ];
  return <View accessible accessibilityLabel="Kombinin, sofran ve günün bir arada" pointerEvents="none">{TAGS.map(({ text, room: wall }, i) => { const cord = CORD[i] * line.depth + 10, from = 3.42 + i * .1; return <Animated.View key={text} style={{ position: 'absolute', left: width * (.22 + i * .28) - wide / 2, top: bar + 1, width: wide, alignItems: 'center', transformOrigin: 'top', opacity: follow([from, from + .15], [0, 1]), transform: [{ rotate: follow([from, from + .22, from + .36, 4], [`${24 - i * 4}deg`, '-9deg', '4deg', '0deg']) }] }}>
    <Animated.View style={{ alignItems: 'center', transformOrigin: 'top', transform: [{ rotate: sway.interpolate({ inputRange: [-1, 1], outputRange: i === 1 ? ['1.6deg', '-1.6deg'] : ['-1.3deg', '1.3deg'] }) }] }}>
      <View style={{ width: 1.5, height: cord, backgroundColor: '#8A6B4A' }} />
      <View style={{ width: wide, height: tall, marginTop: -9, borderRadius: 16, backgroundColor: '#FFFDF8', borderWidth: 1, borderColor: '#E4DAC7', alignItems: 'center', shadowColor: '#5B4424', shadowOpacity: .18, shadowRadius: 12, shadowOffset: { width: 0, height: 7 } }}><View style={{ marginTop: 6, width: 11, height: 11, borderRadius: 6, backgroundColor: '#EFE8DA', borderWidth: 2, borderColor: METAL }} />
        <View style={{ marginTop: 5, width: wide - 12, height: room, borderRadius: 11, overflow: 'hidden', backgroundColor: wall, alignItems: 'center', justifyContent: 'center' }}>{pictures[i]}</View>
        <View style={{ flex: 1, justifyContent: 'center' }}><Text allowFontScaling={false} numberOfLines={1} style={[T.title(Math.min(18, wide * .165)), { color: ink, textAlign: 'center' }]}>{text}</Text></View></View>
    </Animated.View></Animated.View>; })}</View>;
}
