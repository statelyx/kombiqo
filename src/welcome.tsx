import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, BackHandler, Easing, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { TextInput } from './controls';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Ionicons from '@expo/vector-icons/Ionicons';
import { CITIES, turkeyDate } from './day-planner';
import { AppData, DEMO_ITEMS, Style, recommend, tastes } from './domain';
import { DirectionList } from './directions';
import { knock, tick } from './feel';
import { Glow } from './intro-scenes';
import { Intro } from './intro';
import { OutfitRack, partsOf } from './outfit-rack';
import { SelectList } from './profile';
import { anyPlaceWorks, fetchWeather } from './weather-client';
import { Man, Woman } from './people';
import { NEWS, News, NewsPreview } from './welcome-news';
import { allowLocation, locate } from './location';
import { remindersAvailable, requestReminderPermission } from './reminders';
import { Rail } from './rail';
import { ColorPicker, forWomen, StylePicker } from './style-picker';
import { Tape } from './tape';
import { C, STAGE, T, themeFor, themed } from './theme';
import { Answers, Calls, NO_GENDER, Start, applyAnswers, bodyOf } from './welcome-data';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
const STARTS: { id: Start; icon: IconName; title: string; body: string }[] = [
  { id: 'add', icon: 'camera-outline', title: 'İlk kıyafetimi ekle', body: 'Fotoğrafını çek veya galeriden seç.' },
  { id: 'demo', icon: 'shirt-outline', title: 'Örnek dolapla gez', body: 'Kombinleri hemen gör, kendi parçalarını sonra ekle.' },
  { id: 'wellness', icon: 'nutrition-outline', title: 'Beslenme planımı kur', body: 'Boyunla kilon hazır, birkaç soru kaldı.' },
];
const STEPS = ['name', 'gender', 'body', 'style', 'looks', 'news', 'ready'] as const;
const NATIVE = Platform.OS !== 'web';
/** Thin strips that let the page fade out towards the button. */
const FADE = Array.from({ length: 14 }, (_, i) => (i + 1) / 14);
const TILES = [{ value: 'Kadın', Figure: Woman }, { value: 'Erkek', Figure: Man }] as const;

type Props = { data: AppData; /** Skips the five pages when they were already seen. */ seen: boolean; /** Someone who already uses the app may close the questions. */ known: boolean; onSeen: () => void; onDesign: (design?: Style) => void; onColor: (color?: string) => void; onFinish: (answers: Answers, start?: Start) => void; /** The welcome has faded out. */ onGone: () => void; onRestore?: () => Promise<boolean>; restoreError?: string };

/** Five pages about the app, once; then the person: name, gender, height and weight, and if they like, their style. */
export function Welcome({ data, seen, known, onSeen, onDesign, onColor, onFinish, onGone, onRestore, restoreError }: Props) {
  const [calm, setCalm] = useState<boolean>(), [telling, setTelling] = useState(!seen), [asking, setAsking] = useState(seen);
  const turn = useRef(new Animated.Value(seen ? 1 : 0)).current, leave = useRef(new Animated.Value(0)).current, leaving = useRef(false);
  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setCalm, () => setCalm(false)); }, []);
  function ask() {
    if (asking) return;
    onSeen(); setAsking(true); knock();
    Animated.timing(turn, { toValue: 1, duration: calm ? 200 : 520, easing: Easing.inOut(Easing.cubic), useNativeDriver: NATIVE }).start(() => setTelling(false));
  }
  function close() {
    if (leaving.current) return;
    leaving.current = true;
    Animated.timing(leave, { toValue: 1, duration: calm ? 150 : 420, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE }).start(onGone);
  }
  // One frame at most: the phone answers whether it wants less motion.
  if (calm === undefined) return <View style={[StyleSheet.absoluteFill, { backgroundColor: seen ? C.bg : '#EFE8DA' }]} />;
  return <Animated.View accessibilityViewIsModal style={[StyleSheet.absoluteFill, { opacity: leave.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ scale: leave.interpolate({ inputRange: [0, 1], outputRange: [1, calm ? 1 : 1.04] }) }] }]}>
    {asking && <Questions data={data} known={known} calm={calm} onDesign={onDesign} onColor={onColor} onRestore={onRestore && (() => onRestore().then(done => { if (done) close(); }))} restoreError={restoreError} onClose={close} onFinish={(answers, start) => { if (leaving.current) return; onFinish(answers, start); close(); }} />}
    {telling && <Animated.View pointerEvents={asking ? 'none' : 'auto'} style={[StyleSheet.absoluteFill, { opacity: turn.interpolate({ inputRange: [0, .75], outputRange: [1, 0], extrapolate: 'clamp' }), transform: [{ scale: turn.interpolate({ inputRange: [0, 1], outputRange: [1, calm ? 1 : 1.12] }) }] }]}><Intro calm={calm} onDone={ask} /></Animated.View>}
  </Animated.View>;
}

function Questions({ data, known, calm, onDesign, onColor, onFinish, onClose, onRestore, restoreError }: { data: AppData; known: boolean; calm: boolean; onDesign: (design?: Style) => void; onColor: (color?: string) => void; onFinish: (answers: Answers, start?: Start) => void; onClose: () => void; onRestore?: () => Promise<void>; restoreError?: string }) {
  const insets = useSafeAreaInsets(), own = bodyOf(data), tall = useWindowDimensions().height - insets.top - insets.bottom;
  // The two portraits take the height that the words and buttons leave.
  const tile = Math.min(340, Math.max(250, tall - 420));
  const [step, setStep] = useState(0), [name, setName] = useState(data.profile?.name ?? ''), [gender, setGender] = useState(data.profile?.gender);
  const [height, setHeight] = useState(own?.height ?? 170), [kg, setKg] = useState(own?.kg ?? 65), [told, setTold] = useState(!!own);
  const [directions, setDirections] = useState(data.preferences.directions ?? []), [city, setCity] = useState(data.weatherCity || undefined), [restoring, setRestoring] = useState(false), [track, setTrack] = useState(0), [idea, setIdea] = useState(0), hang = useRef(new Animated.Value(0)).current;
  const show = useRef(new Animated.Value(0)).current, side = useRef(new Animated.Value(1)).current, along = useRef(new Animated.Value(0)).current, busy = useRef(false);
  // What the person wants to hear from us. The phone's own questions follow only for what is switched on here.
  const [anywhere, setAnywhere] = useState(false), [here, setHere] = useState(data.weatherHere), [calls, setCalls] = useState<Calls>(), [refused, setRefused] = useState(''), [asking, setAsking] = useState(false);
  const [wants, setWants] = useState<News[]>(() => [...(data.morning === '' ? [] : ['morning' as const]), ...(data.reminderHour === undefined ? [] : ['evening' as const]), ...(data.health?.items.some(entry => entry.remind) ? ['dose' as const] : []), ...(data.weatherCity && !data.weatherHere ? [] : ['weather' as const])]), [shown, setShown] = useState<News>('morning'), follow = useRef(false);
  const offered = NEWS.filter(entry => entry.id === 'weather' ? anywhere : remindersAvailable);
  useEffect(() => { let active = true; void anyPlaceWorks().then(works => { if (active) setAnywhere(works); }); return () => { active = false; }; }, []);
  const page = STEPS[step], women = forWomen(gender, data.profile?.collections), called = name.trim();
  const answers = (): Answers => ({ name: called, gender, body: told ? { height, kg } : own, directions, city, here, calls });

  // Tells the person that the page goes on under the button.
  const [below, setBelow] = useState(false), room = useRef({ view: 0, size: 0, at: 0 });
  const look = () => { const { view, size, at } = room.current; setBelow(view > 0 && size - view - at > 34); };
  useEffect(() => { room.current.at = 0; }, [step]);

  // Runs after the new question is on the screen: an animation started earlier would stop when the old one leaves.
  useEffect(() => { show.setValue(0); Animated.timing(show, { toValue: 1, duration: calm ? 160 : 620, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }).start(); }, [step]);
  function go(to: number) {
    if (busy.current) return;
    busy.current = true; tick();
    side.setValue(to > step ? 1 : -1);
    Animated.timing(along, { toValue: to / (STEPS.length - 1), duration: calm ? 0 : 700, easing: Easing.inOut(Easing.cubic), useNativeDriver: NATIVE }).start();
    Animated.timing(show, { toValue: 0, duration: 150, easing: Easing.in(Easing.quad), useNativeDriver: NATIVE }).start(() => { busy.current = false; setStep(to); });
  }
  // Without anything to offer, as in a browser without a connection, the page about news is passed over.
  const skip = (to: number, by: number) => STEPS[to] === 'news' && !offered.length ? to + by : to;
  const back = () => asking ? undefined : step ? go(skip(step - 1, -1)) : known && onClose();
  useEffect(() => { const listener = BackHandler.addEventListener('hardwareBackPress', () => { if (!step && !known) return false; back(); return true; }); return () => listener.remove(); });
  async function restore() { setRestoring(true); try { await onRestore?.(); } finally { setRestoring(false); } }
  // The parts of a question arrive one after the other, from the side the person is heading to.
  const rise = (order: number) => ({ opacity: show.interpolate({ inputRange: [order * .13, order * .13 + .55], outputRange: [0, 1], extrapolate: 'clamp' as const }), transform: [{ translateX: calm ? 0 : Animated.multiply(side, show.interpolate({ inputRange: [order * .1, order * .1 + .7], outputRange: [46 + order * 26, 0], extrapolate: 'clamp' as const })) }] });
  const head = (title: string, body: string) => <View style={{ paddingHorizontal: 24 }}><Animated.View style={rise(0)}><Text accessibilityRole="header" style={s.title}>{title}</Text></Animated.View><Animated.View style={rise(1)}><Text style={s.body}>{body}</Text></Animated.View></View>;
  const optional = page === 'style' || page === 'looks', blocked = asking || (page === 'name' ? !called : page === 'gender' ? !gender : false);
  // Told apart from the plain button: leaving a personal question open is always possible, only quieter.
  const later = page === 'name' ? { label: 'Adımı sonra yazarım', act: () => { setName(''); go(skip(step + 1, 1)); } } : page === 'body' && !own ? { label: 'Şimdi söylemek istemiyorum', act: () => { setTold(false); go(skip(step + 1, 1)); } } : undefined;
  const forward = () => { if (page === 'news') { void allow(); return; } if (page === 'body') setTold(true); go(skip(step + 1, 1)); };
  /** The phone asks its own questions now, and only about what was chosen. A no is fine: the page goes on and says where to change it. */
  async function allow() {
    if (asking) return;
    setAsking(true);
    const wanted = (id: News) => wants.includes(id) && offered.some(entry => entry.id === id), rings = wanted('morning') || wanted('evening') || wanted('dose'), no: string[] = [];
    try {
      if (remindersAvailable) {
        const allowed = !rings || await requestReminderPermission().catch(() => false);
        if (allowed) setCalls({ morning: wanted('morning'), evening: wanted('evening') }); else { setCalls(undefined); no.push('bildirimleri'); }
      }
      if (anywhere) {
        const allowed = wanted('weather') && await allowLocation();
        if (wanted('weather') && !allowed) no.push('konumu');
        setHere(allowed); follow.current = allowed;
        // The name of the place may take some seconds; nobody waits for it.
        if (allowed) { setCity(undefined); void locate().then(place => { if (follow.current) setCity(place.name); void fetchWeather(place).catch(() => {}); }, () => {}); } else if (data.weatherHere) setCity(undefined);
      }
    } finally { setAsking(false); }
    setRefused(no.length ? `Sorun değil, böyle de devam edebilirsin. Fikrini değiştirirsen ${no.join(' ve ')} telefonunun Ayarlar bölümünden açabilirsin.` : '');
    go(step + 1);
  }
  const mine = known && data.items.length > 0, pieces = data.items.length > 5 ? data.items : DEMO_ITEMS;
  const ideas = useMemo(() => {
    if (page !== 'ready') return [];
    const preview = applyAnswers(data, answers(), turkeyDate()), find = (items: typeof pieces) => recommend(items, tastes(preview), 'Günlük', [], [], [], [], { profile: preview.profile }).slice(0, 5), own = find(pieces);
    return own.length ? own : find(DEMO_ITEMS);
  }, [page, data.items, data.design]), outfit = ideas[idea % (ideas.length || 1)];
  // The clothes swing in like something just hung on the rail.
  useEffect(() => { if (page !== 'ready' || calm) return; hang.setValue(1); knock(); Animated.spring(hang, { toValue: 0, friction: 3.4, tension: 36, useNativeDriver: NATIVE }).start(); }, [page, idea]);

  return <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><StatusBar style={themeFor(data.design, data.color).dark ? 'light' : 'dark'} />
    <View style={s.bar}>
      {step > 0 || known ? <Pressable accessibilityRole="button" accessibilityLabel={step ? 'Geri' : 'Kapat'} onPress={back} style={s.corner}><Ionicons name={step ? 'chevron-back' : 'close'} size={23} color={C.ink} /></Pressable> : <View style={s.corner} />}
      <View accessible accessibilityRole="progressbar" accessibilityLabel={`Adım ${step + 1} / ${STEPS.length}`} onLayout={event => setTrack(event.nativeEvent.layout.width)} style={{ flex: 1, height: 44, justifyContent: 'center' }}>
        {track > 0 && <><View style={{ position: 'absolute', left: 0, top: 17 }}><Rail bare width={track} color={STAGE.line} thick={4} /></View><Animated.View pointerEvents="none" style={{ position: 'absolute', left: -24, top: -3, transform: [{ translateX: along.interpolate({ inputRange: [0, 1], outputRange: [6, track - 6] }) }] }}><Glow size={48} /></Animated.View></>}
      </View>
      {optional ? <Pressable accessibilityRole="button" accessibilityLabel="Bu soruyu geç" onPress={() => go(skip(step + 1, 1))} style={s.corner}><Text style={s.quietText}>Geç</Text></Pressable> : <View style={s.corner} />}
    </View>
    <View style={{ flex: 1 }}><ScrollView key={step} onLayout={event => { room.current.view = event.nativeEvent.layout.height; look(); }} onContentSizeChange={(_, size) => { room.current.size = size; look(); }} onScroll={event => { room.current.at = event.nativeEvent.contentOffset.y; look(); }} scrollEventThrottle={32} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={s.page}>
      {page === 'name' && <>{head('Önce tanışalım.', 'Sana nasıl seslenelim?')}
        <Animated.View style={[{ marginTop: 54, paddingHorizontal: 24 }, rise(2)]}><TextInput accessibilityLabel="Adın veya takma adın" value={name} onChangeText={setName} maxLength={40} placeholder="Adın" placeholderTextColor={C.rail} autoComplete="given-name" textContentType="givenName" autoCapitalize="words" autoCorrect={false} returnKeyType="next" onSubmitEditing={() => { if (called) forward(); }} style={[T.title(40), { color: C.ink, paddingVertical: 8, minHeight: 66, lineHeight: undefined }]} /><View style={{ marginTop: -2, marginHorizontal: -24 }}><Rail bare width={760} color={STAGE.line} thick={5} /></View></Animated.View></>}
      {page === 'gender' && <>{head(called ? `Memnun olduk, ${called}.` : 'Memnun olduk.', 'Cinsiyetin ne? İlk önerilerin ve kalori formülün buna göre başlar, hiçbir seçeneği kapatmaz.')}
        <Animated.View style={[{ marginTop: 26 }, rise(2)]}><View style={{ height: tile, flexDirection: 'row', gap: 12, paddingHorizontal: 24 }}>{TILES.map(({ value, Figure }) => { const on = gender === value; return <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={value} onPress={() => { tick(); setGender(value); }} style={({ pressed }) => ({ flex: 1, borderRadius: T.r(24), overflow: 'hidden', backgroundColor: STAGE.wall, borderWidth: 2.5, borderColor: on ? C.coral : 'transparent', transform: [{ scale: pressed ? .97 : 1 }] })}>
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 52, alignItems: 'center' }}><Figure width={(tile - 76) / 1.1} /></View><View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 52, backgroundColor: STAGE.floor }} />
          <View style={{ position: 'absolute', left: 16, right: 14, bottom: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text style={{ color: STAGE.ink, fontSize: 17, fontWeight: '600' }}>{value}</Text><Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={STAGE.ink} style={{ opacity: on ? 1 : .4 }} /></View></Pressable>; })}</View></Animated.View>
        <Animated.View style={[{ flexDirection: 'row', gap: 12, paddingHorizontal: 24, marginTop: 12 }, rise(3)]}>{['Nonbinary', NO_GENDER].map((value, i) => { const on = gender === value; return <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => { tick(); setGender(value); }} style={{ flex: i ? 1.7 : 1, minHeight: 52, borderRadius: T.r(18), borderWidth: 1.5, borderColor: on ? C.coral : C.line, backgroundColor: on ? C.navActive : 'transparent', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 }}><Text style={{ color: C.ink, fontSize: 14, fontWeight: on ? '600' : '400' }}>{value}</Text></Pressable>; })}</Animated.View></>}
      {page === 'body' && <>{head('Ölçünü alalım.', 'Mezurayı kaydır. Dengem, kalori hesabını bu ölçülere göre yapar.')}
        <Animated.View style={[{ marginTop: 34 }, rise(2)]}><Tape label="Boyun" unit="cm" value={height} low={120} high={230} step={1} onChange={setHeight} /></Animated.View>
        <Animated.View style={[{ marginTop: 30 }, rise(3)]}><Tape label="Kilon" unit="kg" value={kg} low={30} high={300} step={.5} onChange={setKg} /></Animated.View></>}
      {page === 'style' && <>{head('Genelde nasıl giyinirsin?', 'Dokun ve gör: uygulama seçtiğin tarza bürünür. İstersen bu adımı geç.')}
        <Animated.View style={[{ paddingHorizontal: 24, marginTop: 6 }, rise(2)]}><StylePicker value={data.design} color={data.color} low onChange={onDesign} /><Text style={[s.label, { marginTop: 12 }]}>Hangi renkte olsun?</Text><ColorPicker value={data.color} design={data.design} women={women} edge={24} onChange={onColor} /></Animated.View></>}
      {page === 'looks' && <>{head('Hangi kombinler senlik?', 'Sevdiklerini seç, kombinlerin önce bu çizgilerin kurallarıyla kurulsun. Boş da bırakabilirsin.')}
        <Animated.View style={[{ paddingHorizontal: 24, marginTop: 20 }, rise(2)]}><DirectionList value={directions} collections={gender === 'Kadın' || gender === 'Erkek' ? [gender] : []} onChange={setDirections} /></Animated.View></>}
      {page === 'news' && <>{head('Sana ne haber verelim?', offered.length > 1 ? 'Seçtiklerin için telefonun bir kez izin soracak. İstemediğini kapat, sonra da değiştirebilirsin.' : 'Seçersen telefonun bir kez izin soracak. Sonra da değiştirebilirsin.')}
        <Animated.View style={[{ paddingHorizontal: 24, marginTop: 16, gap: 10 }, rise(2)]}>{remindersAvailable && <NewsPreview about={shown} name={called} calm={calm} />}
          {offered.map(entry => { const on = wants.includes(entry.id); return <Pressable key={entry.id} accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel={`${entry.title}. ${entry.body}`} disabled={asking} onPress={() => { tick(); setWants(on ? wants.filter(id => id !== entry.id) : [...wants, entry.id]); if (!on) setShown(entry.id); }} style={({ pressed }) => [s.start, { padding: 12, borderWidth: 1.5, borderColor: on ? C.coral : 'transparent', opacity: pressed ? .75 : 1 }]}>
            <View style={s.startIcon}><Ionicons name={entry.icon} size={21} color={C.coral} /></View><View style={{ flex: 1 }}><Text style={s.startTitle}>{entry.title}</Text><Text style={[s.fine, { marginTop: 1 }]}>{entry.body}</Text></View><Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={C.ink} style={{ opacity: on ? 1 : .4 }} /></Pressable>; })}
        </Animated.View></>}
      {page === 'ready' && <>{head(called ? `Hazırsın, ${called}.` : 'Hazırsın.', mine ? 'Cevapların kaydedilecek. Kombinlerin ve Dengem bunlara göre ilerler.' : 'Söylediklerine göre ilk örnek kombinin bu. Kendi parçalarınla çok daha iyisi olacak.')}
        {outfit && <Animated.View style={[{ paddingHorizontal: 24, marginTop: 20 }, rise(2)]}><View style={{ borderRadius: T.r(24), overflow: 'hidden', backgroundColor: STAGE.wall }}><View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '27%', backgroundColor: STAGE.floor }} /><Animated.View style={{ transformOrigin: 'top', transform: [{ rotate: hang.interpolate({ inputRange: [-1, 1], outputRange: ['-2.6deg', '2.6deg'] }) }] }}><OutfitRack plain parts={partsOf(outfit, [...pieces, ...DEMO_ITEMS])} height={250} /></Animated.View></View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 }}><Text style={[T.title(20), { color: C.ink, flex: 1 }]}>{outfit.title}</Text>{ideas.length > 1 && <Pressable accessibilityRole="button" accessibilityLabel="Başka bir kombin göster" hitSlop={8} onPress={() => setIdea(value => value + 1)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, opacity: pressed ? .5 : 1 })}><Ionicons name="shuffle" size={17} color={C.coral} /><Text style={{ color: C.coral, fontSize: 14, fontWeight: '600' }}>Başka göster</Text></Pressable>}</View><Text style={s.fine}>{outfit.reason}</Text></Animated.View>}
        <Animated.View style={[{ paddingHorizontal: 24, marginTop: 18 }, rise(3)]}>{!!refused && <Text style={[s.fine, { marginTop: 0, marginBottom: 14 }]}>{refused}</Text>}<View style={s.list}><SelectList row label={here ? 'Havan nereden?' : 'Hava için şehrin'} options={CITIES.map(entry => entry.name)} values={here ? [city ?? 'Bulunduğun yer'] : city ? [city] : []} onChange={values => { if (here && values[0] === (city ?? 'Bulunduğun yer')) return; follow.current = false; setHere(false); setCity(values[0]); const place = CITIES.find(entry => entry.name === values[0]); if (place) void fetchWeather(place).catch(() => {}); }} /></View>
          {!mine && <View style={{ gap: 10, marginTop: 18 }}><Text style={s.label}>Nereden başlayalım?</Text>{STARTS.filter(start => start.id !== 'wellness' || !data.wellness).map(start => <Pressable key={start.id} accessibilityRole="button" onPress={() => onFinish(answers(), start.id)} style={({ pressed }) => [s.start, { opacity: pressed ? .75 : 1 }]}><View style={s.startIcon}><Ionicons name={start.icon} size={22} color={C.coral} /></View><View style={{ flex: 1 }}><Text style={s.startTitle}>{start.title}</Text><Text style={s.fine}>{start.id === 'wellness' && !answers().body ? 'Birkaç soruyla günlük kalorini hesapla.' : start.body}</Text></View><Ionicons name="chevron-forward" size={18} color={C.muted} /></Pressable>)}</View>}
        </Animated.View></>}
    </ScrollView>
      {below && <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 56 }}>{FADE.map(opacity => <View key={opacity} style={{ flex: 1, backgroundColor: C.bg, opacity }} />)}<Ionicons name="chevron-down" size={18} color={C.muted} style={{ position: 'absolute', bottom: 0, alignSelf: 'center' }} /></View>}
    </View>
    {(page !== 'ready' || known) && <View style={{ paddingHorizontal: 24, paddingTop: 10, paddingBottom: insets.bottom + 10, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: blocked }} disabled={blocked} onPress={page === 'ready' ? () => onFinish(answers()) : forward} style={({ pressed }) => [s.primary, { opacity: blocked ? .35 : 1, transform: [{ scale: pressed ? .98 : 1 }] }]}>{asking ? <ActivityIndicator color={C.white} /> : <Text style={s.primaryText}>{page === 'ready' ? 'Kaydet ve başla' : 'Devam et'}</Text>}</Pressable>
      {later && <Pressable accessibilityRole="button" onPress={later.act} style={s.quiet}><Text style={s.quietText}>{later.label}</Text></Pressable>}
      {page === 'name' && !known && onRestore && <Pressable accessibilityRole="button" disabled={restoring} onPress={() => { void restore(); }} style={[s.quiet, { marginTop: 0 }]}>{restoring ? <ActivityIndicator color={C.coral} /> : <Text style={[s.quietText, { color: C.muted, fontWeight: '400' }]}>Yedeğim var, geri yükle</Text>}</Pressable>}
      {page === 'name' && !!restoreError && !restoring && <Text accessibilityLiveRegion="polite" style={{ color: C.warningText, fontSize: 13, lineHeight: 19, textAlign: 'center' }}>{restoreError}</Text>}
    </View>}
  </KeyboardAvoidingView>;
}
const s = themed(() => StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, height: 56, width: '100%', maxWidth: 760, alignSelf: 'center' }, page: { paddingTop: 18, paddingBottom: 30, width: '100%', maxWidth: 760, alignSelf: 'center' },
  title: { ...T.title(34), color: C.ink, marginBottom: 10 }, body: { fontSize: 16, lineHeight: 24, color: C.muted }, fine: { fontSize: 13, lineHeight: 19, color: C.muted, marginTop: 3 }, label: { fontSize: 14, fontWeight: '600', color: C.ink, marginBottom: 10 },
  primary: { minHeight: 56, borderRadius: T.r(28), backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' }, primaryText: { color: C.white, fontSize: 16, fontWeight: '600' }, quiet: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 4 }, quietText: { color: C.green, fontSize: 15, fontWeight: '600' }, corner: { minWidth: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  list: { borderRadius: T.r(18), backgroundColor: C.panel, paddingHorizontal: 16 }, start: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: T.r(18), backgroundColor: C.panel, minHeight: 76 }, startIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.navActive, alignItems: 'center', justifyContent: 'center' }, startTitle: { fontSize: 16, fontWeight: '600', color: C.ink },
}));
