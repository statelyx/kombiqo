import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, NativeScrollEvent, NativeSyntheticEvent, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Ionicons from '@expo/vector-icons/Ionicons';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Cast } from './garment-art';
import { knock } from './feel';
import { PAGES, introLine } from './intro-line';
import { DayScene, Follow, Glow, Look, Metal, PlateScene, TagScene } from './intro-scenes';
import { STARTERS } from './starters';
import { T } from './theme';

const NATIVE = Platform.OS !== 'web', DARK = 3;
// The welcome has its own rooms, one light for each part of the app. They are tones from palettes.ts, kept calm.
const ROOMS = [
  { wall: '#EFE8DA', ink: '#282F29', title: 'Dolabın dolu,\ngiyecek bir şey yok mu?', body: 'Kıyafetlerini bir kez ekle. Kombiqo onları her sabah havaya ve gününe göre bir araya getirsin.' },
  { wall: '#D5E3EC', ink: '#22334A', title: 'Sana yakışanı\nnedeniyle söyleriz.', body: 'Rengi, kumaşı ve havayı birlikte düşünürüz. Önce elindekilerle kurar, eksik olanı açıkça söyleriz.' },
  { wall: '#F2DCC9', ink: '#4A2F22', title: 'Sofrandan vazgeçmeden\ndengeni bul.', body: 'Ne yediğini yaz, yaklaşık kalorisini gör. Menün, alıştığın öğünlerden ve sevdiğin yemeklerden kurulur.' },
  { wall: '#1A2540', ink: '#F1F3F8', title: 'Günün küçük işleri\nbizim aklımızda.', body: 'Vitamin ve ilaç saatini hatırlatırız. Suyun ve boş vaktine sığan kısa hareketler de aynı yerde durur.' },
  { wall: '#EFE8DA', ink: '#282F29', title: 'Hepsi bir askıda,\nhepsi sana göre.', body: 'Kombinin, sofran ve günün birlikte ilerler. Biz seni dinler ve öneririz, son söz hep senindir.' },
];
const NEXT = 'Devam', LAST = 'Tanışalım';

const cloth = (art: string, ratio: number, tall: number) => ({ art, ratio, tall });
// Outfits from the app's own rules (docs/stylist.md): layers for the weather, and a colour that comes back in the shoes or the pattern.
const LOOKS: Look[] = [
  { coat: cloth('palto-camel', .683, .64), top: cloth('balikci-ekru', .823, .42), legs: cloth('pantolon-kahve', .363, .62), shoes: cloth('loafer-kahve', 1.871, 0), note: '9° · yün palto, birbirine yakın tonlar', spoken: '9 derece için camel palto, ekru balıkçı yaka, kahve pantolon ve kahve loafer. Tonları birbirine yakın.' },
  { coat: cloth('blazer-lacivert', .794, .47), top: cloth('gomlek-cizgili', .745, .48), legs: cloth('pantolon-gri', .363, .62), shoes: cloth('loafer-bordo', 1.871, 0), note: '17° · blazer yeter, çizgisi de mavi', spoken: '17 derece için lacivert blazer, mavi çizgili gömlek, gri pantolon ve bordo loafer. Gömleğin çizgisi blazerin rengini tekrarlar.' },
  { coat: cloth('deri-kahve', .827, .45), top: cloth('triko-cizgili', .922, .37), legs: cloth('jean-ekru', .374, .62), shoes: cloth('bot-suet', 1.287, 0), note: '12° · deri ceket, botuyla aynı kahve', spoken: '12 derece için kahve deri ceket, çizgili triko, ekru jean ve süet bot. Botun kahvesi ceketi tekrarlar.' },
];
// `x` is where a piece hangs on the first page and, if it belongs to the outfit, on the second. Heights are parts of the scene.
type Piece = { x: number; to?: number; slot?: 'coat' | 'top' | 'legs'; own?: { art: string; ratio: number; tall: number } };
const HUNG: Piece[] = [
  { own: cloth('jean-indigo', .374, .62), x: -.005 }, { own: cloth('ceket-denim', .818, .44), x: 1.3 }, { slot: 'legs', x: .99, to: .865 },
  { own: cloth('triko-visne', .922, .37), x: .185 }, { slot: 'top', x: .765, to: .6 }, { slot: 'coat', x: .47, to: .255 },
];
const LEAVE = [0, .125, .25, .375, .5, .625, .75, .875, 1, 1.125, 1.25, 1.375, 1.5, 1.625, 1.75];

/** Five pages about the app, told by one line that never breaks. Everything moves with the finger; nothing plays without it but a light sway. */
export function Intro({ calm, onDone }: { calm: boolean; onDone: () => void }) {
  const insets = useSafeAreaInsets(), { width, height } = useWindowDimensions(), scroll = useRef(new Animated.Value(0)).current, pager = useRef<ScrollView>(null);
  const [page, setPage] = useState(0), sway = useRef(new Animated.Value(0)).current, arrive = useRef(new Animated.Value(calm ? 1 : 0)).current, beat = useRef(new Animated.Value(0)).current;
  const drops = useRef(HUNG.map(() => new Animated.Value(calm ? 1 : 0))).current;
  const [look, setLook] = useState(0), shoe = useRef(new Animated.Value(1)).current, changing = useRef(false), worn = LOOKS[look];
  // The outfit leaves along the line and the next one comes in the same way, piece by piece.
  function change() {
    if (changing.current) return;
    changing.current = true; knock();
    const moving = [...HUNG.flatMap((piece, i) => piece.slot ? [drops[i]] : []).reverse(), shoe], done = () => { changing.current = false; };
    if (calm) { setLook(value => (value + 1) % LOOKS.length); done(); return; }
    Animated.stagger(45, moving.map(value => Animated.timing(value, { toValue: 0, duration: 190, easing: Easing.in(Easing.quad), useNativeDriver: NATIVE }))).start(() => {
      setLook(value => (value + 1) % LOOKS.length);
      Animated.stagger(75, moving.map(value => Animated.spring(value, { toValue: 1, friction: 6.5, tension: 42, delay: 40, useNativeDriver: NATIVE }))).start();
      setTimeout(done, 450);
    });
  }
  const small = height < 720, controls = Math.max(insets.bottom, 14) + 84, words = small ? 172 : 194, top = insets.top + 52, bottom = height - controls - words;
  const line = useMemo(() => introLine({ width, top, bottom }), [width, top, bottom]);
  // Boots are high, so they are drawn narrower: nothing may cover the note above them.
  const foot = line.depth * Math.min(.35, .186 * worn.shoes.ratio);
  const follow: Follow = useMemo(() => (pages, values) => scroll.interpolate({ inputRange: pages.map(at => at * width), outputRange: values as any, extrapolate: 'clamp' }) as any, [scroll, width]);

  useEffect(() => {
    if (calm) return;
    Animated.timing(arrive, { toValue: 1, duration: 900, delay: 120, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }).start();
    Animated.stagger(85, drops.map(drop => Animated.spring(drop, { toValue: 1, friction: 6.5, tension: 38, delay: 200, useNativeDriver: NATIVE }))).start();
    const swing = (value: Animated.Value, time: number) => Animated.loop(Animated.sequence([1, -1].map(toValue => Animated.timing(value, { toValue, duration: time, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }))));
    const loops = [swing(sway, 2600), swing(beat, 1300)];
    loops.forEach(loop => loop.start());
    return () => loops.forEach(loop => loop.stop());
  }, []);

  const shown = useRef(0);
  const onScroll = useMemo(() => Animated.event([{ nativeEvent: { contentOffset: { x: scroll } } }], { useNativeDriver: NATIVE, listener: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
    const now = Math.min(PAGES - 1, Math.max(0, Math.round(nativeEvent.contentOffset.x / width)));
    if (now !== shown.current) { shown.current = now; setPage(now); knock(); }
  } }), [width]);
  const forward = () => page === PAGES - 1 ? onDone() : pager.current?.scrollTo({ x: (page + 1) * width, animated: true });

  // The path of the light, sampled closely enough to follow both circles.
  const light = useMemo(() => { const pages = Array.from({ length: (PAGES - 1) * 56 + 1 }, (_, i) => i / 56), spots = pages.map(line.light); return { x: follow(pages, spots.map(spot => spot.x)), y: follow(pages, spots.map(spot => spot.y)) }; }, [line, follow]);
  const night = follow([DARK - .6, DARK - .35, DARK + .35, DARK + .6], [0, 1, 1, 0]), day = follow([DARK - .6, DARK - .35, DARK + .35, DARK + .6], [1, 0, 0, 1]);
  // Letters and buttons above the pages, once for the light rooms and once for the dark one.
  const both = (render: (ink: string, wall: string) => React.ReactNode) => <><Animated.View style={{ opacity: day }}>{render('#282F29', '#FFFFFF')}</Animated.View><Animated.View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, { opacity: night }]}>{render('#F6EBD6', '#1A2540')}</Animated.View></>;
  // The wide letters of some designs need room for the longest line.
  const title = (small ? 27 : Math.min(33, width * .083)) * (/Archivo|Caslon/.test(T.display ?? '') ? .87 : 1);

  return <View style={[StyleSheet.absoluteFill, { backgroundColor: ROOMS[0].wall, overflow: 'hidden' }]}><StatusBar style={page === DARK ? 'light' : 'dark'} animated />
    {ROOMS.slice(1).map(({ wall }, i) => <Animated.View key={i} style={[StyleSheet.absoluteFill, { backgroundColor: wall, opacity: follow([i + .1, i + .9], [0, 1]) }]} />)}
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: follow([DARK - 1, DARK, DARK + 1], [1, .16, 1]) }]}><Svg width={width} height={height}><Defs><RadialGradient id="window" cx="34%" cy="24%" r="62%"><Stop offset="0" stopColor="#FFFFFF" stopOpacity={.62} /><Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} /></RadialGradient></Defs><Rect width={width} height={height} fill="url(#window)" /></Svg></Animated.View>

    <Animated.ScrollView ref={pager as any} horizontal pagingEnabled bounces={false} overScrollMode="never" showsHorizontalScrollIndicator={false} scrollEventThrottle={16} onScroll={onScroll} style={StyleSheet.absoluteFill}>
      {ROOMS.map(({ ink, title: heading, body }, i) => <View key={i} accessibilityElementsHidden={page !== i} importantForAccessibility={page === i ? 'auto' : 'no-hide-descendants'} style={{ width, height }}>
        {i ? <Metal d={line.draw(i)} width={width + 1} height={height} dark={i === DARK} />
          // The line is drawn from left to right: a window opens over it while the line itself stands still.
          : <Animated.View style={{ position: 'absolute', left: 0, top: 0, width: width + 1, height, overflow: 'hidden', transform: [{ translateX: arrive.interpolate({ inputRange: [0, 1], outputRange: [-width - 1, 0] }) }] }}><Animated.View style={{ width: width + 1, height, transform: [{ translateX: arrive.interpolate({ inputRange: [0, 1], outputRange: [width + 1, 0] }) }] }}><Metal d={line.draw(i)} width={width + 1} height={height} /></Animated.View></Animated.View>}
        {i === 1 && <Notes line={line} follow={follow} width={width} ink={ink} bottom={bottom} top={top} look={worn} onChange={change} />}
        {i === 2 && <PlateScene line={line} follow={follow} width={width} ink={ink} />}
        {i === 3 && <DayScene line={line} follow={follow} width={width} ink={ink} />}
        {i === 4 && <TagScene line={line} follow={follow} width={width} ink={ink} sway={sway} outfit={worn} />}
        <Animated.View style={{ position: 'absolute', left: 26, right: 26, top: bottom + 12, opacity: i ? 1 : arrive }}>
          {heading.split('\n').map((words, row) => <Animated.Text key={row} accessibilityRole={row ? undefined : 'header'} maxFontSizeMultiplier={1.12} numberOfLines={1} adjustsFontSizeToFit style={[T.title(title), { color: ink, opacity: follow([i - .7, i - .1, i + .1, i + .7], [0, 1, 1, 0]), transform: [{ translateX: calm ? 0 : follow([i - 1, i, i + 1], [width * (.22 + row * .24), 0, -width * (.05 + row * .1)]) }] }]}>{words}</Animated.Text>)}
          <Animated.Text maxFontSizeMultiplier={1.15} style={{ color: ink, fontSize: small ? 15 : 16, lineHeight: small ? 22 : 24, marginTop: 10, maxWidth: 520, opacity: follow([i - .6, i, i + .6], [0, .86, 0]), transform: [{ translateX: calm ? 0 : follow([i - 1, i, i + 1], [width * .7, 0, -width * .1]) }] }}>{body}</Animated.Text>
        </Animated.View>
      </View>)}
    </Animated.ScrollView>

    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: -42, top: -42, opacity: arrive, transform: [{ translateX: light.x }, { translateY: light.y }, { scale: beat.interpolate({ inputRange: [-1, 1], outputRange: [.9, 1.08] }) }, { scale: follow([0, 1, 2, 3, 4], [.8, 1.7, 1, 1.05, 1]) }] }}><Glow size={84} /></Animated.View>
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
      {HUNG.map((piece, i) => <Hanging key={i} piece={piece} cloth={piece.slot ? worn[piece.slot] : piece.own!} line={line} width={width} follow={follow} drop={drops[i]} sway={sway} odd={i % 2 === 1} calm={calm} />)}
      <Animated.View style={{ position: 'absolute', left: width * .64 - line.depth * .19, top: bottom - line.depth * .028 - foot / worn.shoes.ratio, opacity: follow([.45, .8, 1.35, 1.7], [0, 1, 1, 0]), transform: [{ translateY: follow([.4, 1], [70, 0]) }, { translateX: follow([.4, 1, 1.8], [width * .25, 0, -width]) }] }}><Animated.View style={{ opacity: shoe, transform: [{ translateX: shoe.interpolate({ inputRange: [0, 1], outputRange: [width * .22, 0] }) }] }}><Picture art={worn.shoes.art} width={foot} height={foot / worn.shoes.ratio} /></Animated.View></Animated.View>
    </View>

    <View style={{ position: 'absolute', left: 26, right: 14, top: insets.top + 4, height: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <View accessible accessibilityLabel="Kombiqo">{both(ink => <Text allowFontScaling={false} style={{ fontSize: 25, fontWeight: '800', letterSpacing: -1.2, color: ink }}>kombiqo<Text style={{ color: '#C35F45' }}>.</Text></Text>)}</View>
      <Pressable accessibilityRole="button" accessibilityLabel="Tanıtımı geç" onPress={onDone} hitSlop={8} style={{ height: 44, paddingHorizontal: 12, justifyContent: 'center' }}><Animated.View style={{ opacity: follow([3.5, 4], [1, 0]) }}>{both(ink => <Text maxFontSizeMultiplier={1.3} style={{ color: ink, fontSize: 15, fontWeight: '600' }}>Geç</Text>)}</Animated.View></Pressable>
    </View>
    <View style={{ position: 'absolute', left: 26, right: 26, bottom: Math.max(insets.bottom, 14) + 12, height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <View accessible accessibilityLabel={`${PAGES} sayfadan ${page + 1}.`}>{both(ink => <View style={{ flexDirection: 'row', gap: 10, height: 8 }}>{ROOMS.map((_, i) => <View key={i} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: ink, opacity: .22 }} />)}<Animated.View style={{ position: 'absolute', left: -5, width: 18, height: 8, borderRadius: 4, backgroundColor: ink, transform: [{ translateX: follow([0, PAGES - 1], [0, 18 * (PAGES - 1)]) }] }} /></View>)}</View>
      <Pressable accessibilityRole="button" accessibilityLabel={page === PAGES - 1 ? LAST : NEXT} onPress={forward} style={({ pressed }) => ({ width: 158, height: 56, transform: [{ scale: pressed ? .96 : 1 }] })}>{both((ink, wall) => <View style={{ height: 56, borderRadius: 28, backgroundColor: ink }}>{[NEXT, LAST].map((label, i) => <Animated.View key={label} style={[StyleSheet.absoluteFill, { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', opacity: follow(i ? [3.62, 3.85] : [3.4, 3.6], i ? [0, 1] : [1, 0]), transform: [{ translateY: follow([3.4, 3.9], i ? [14, 0] : [0, -14]) }] }]}><Text allowFontScaling={false} style={{ color: wall, fontSize: 16, fontWeight: '600' }}>{label}</Text><Ionicons name="arrow-forward" size={17} color={wall} /></Animated.View>)}</View>)}</Pressable>
    </View>
  </View>;
}

function Picture({ art, width, height }: { art: string; width: number; height: number }) {
  const source = STARTERS[art];
  return <View><Cast source={source} box={{ width, height }} /><Image source={source} accessible={false} style={{ width, height }} /></View>;
}
// A garment that hangs from the line at every moment: it slides along the curve, so its hook never leaves the metal.
function Hanging({ piece, cloth: { art, ratio, tall }, line, width, follow, drop, sway, odd, calm }: { piece: Piece; cloth: { art: string; ratio: number; tall: number }; line: ReturnType<typeof introLine>; width: number; follow: Follow; drop: Animated.Value; sway: Animated.Value; odd: boolean; calm: boolean }) {
  const { x, to } = piece, high = tall * line.depth, wide = high * ratio;
  const path = useMemo(() => {
    const ease = (t: number) => t * t * (3 - 2 * t), across = (at: number) => to === undefined ? x - at * 1.25 : at <= 1 ? x + (to - x) * ease(at) : to - (at - 1) * 1.15;
    const places = LEAVE.map(at => { const place = across(at); return { x: place * width - wide / 2, y: line.height(Math.max(-.1, Math.min(1.84, at + place))) - high * .012 }; });
    return { x: follow(LEAVE, places.map(place => place.x)), y: follow(LEAVE, places.map(place => place.y)) };
  }, [line, follow, width, wide, high]);
  const gone = to === undefined ? follow([.35, .85], [1, 0]) : follow([1.3, 1.7], [1, 0]);
  return <Animated.View style={{ position: 'absolute', left: 0, top: 0, opacity: gone, transform: [{ translateX: path.x }, { translateY: path.y }] }}>
    <Animated.View style={{ transformOrigin: 'top', opacity: drop.interpolate({ inputRange: [0, .4], outputRange: [0, 1], extrapolate: 'clamp' }), transform: [{ translateX: drop.interpolate({ inputRange: [0, 1], outputRange: [width * .3, 0] }) }, { rotate: drop.interpolate({ inputRange: [0, 1], outputRange: ['9deg', '0deg'] }) }, { rotate: calm ? '0deg' : follow([0, .35, .75, 1, 1.4], ['0deg', odd ? '5deg' : '3.5deg', '-2deg', '0deg', '5deg']) }, { rotate: sway.interpolate({ inputRange: [-1, 1], outputRange: odd ? ['.7deg', '-.7deg'] : ['-.6deg', '.6deg'] }) }] }}><Picture art={art} width={wide} height={high} /></Animated.View>
  </Animated.View>;
}
/** Why these pieces go together, said next to them, and a way to see others. A tap on the clothes does the same. */
function Notes({ line, follow, width, ink, top, bottom, look, onChange }: { line: ReturnType<typeof introLine>; follow: Follow; width: number; ink: string; top: number; bottom: number; look: Look; onChange: () => void }) {
  const come = (at: number) => ({ opacity: follow([at, at + .16], [0, 1]), transform: [{ translateX: follow([at, 1], [width * .3, 0]) }] });
  return <>
    <Pressable accessible={false} onPress={onChange} style={{ position: 'absolute', left: 0, top, width, height: bottom - top }} />
    <Animated.View accessible accessibilityLiveRegion="polite" accessibilityLabel={`Örnek kombin. ${look.spoken}`} pointerEvents="none" style={[{ position: 'absolute', right: 18, top: bottom - line.depth * .285, flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: '#FFFFFFEE', borderRadius: 18, paddingHorizontal: 13, height: 36 }, come(.6)]}><Ionicons name="partly-sunny-outline" size={16} color="#A84A32" /><Text allowFontScaling={false} style={{ color: ink, fontSize: 13, fontWeight: '500' }}>{look.note}</Text></Animated.View>
    <Animated.View style={[{ position: 'absolute', left: 22, top: bottom - line.depth * .285 + 46 }, come(.74)]}><Pressable accessibilityRole="button" accessibilityLabel="Başka bir kombin göster" hitSlop={8} onPress={onChange} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 7, height: 38, borderRadius: 19, paddingHorizontal: 14, borderWidth: 1.2, borderColor: ink, opacity: pressed ? .55 : 1 })}><Ionicons name="shuffle" size={16} color={ink} /><Text allowFontScaling={false} style={{ color: ink, fontSize: 13.5, fontWeight: '600' }}>Başka göster</Text></Pressable></Animated.View>
  </>;
}
