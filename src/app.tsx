import React, { startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Appearance, AppState, Animated, FlatList, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { TextInput } from './controls';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import { ProfileEditor } from './profile';
import { ProfilePage } from './profile-page';
import { ColourPage } from './colour-page';
import { BottomSheet, Line, PageHead, RoundButton, Segments } from './page-ui';
import { TodayPage } from './today-page';
import { TomorrowPage } from './tomorrow-page';
import { ReportPage } from './report-page';
import { CapsulePage } from './capsule-page';
import { Insight } from './insight';
import { ShoppingCheck } from './shopping-check';
import { GarmentPage } from './garment-page';
import { Discover, matchesFor, Saved } from './outfit-page';
import { OutfitView, partsOf } from './outfit-view';
import { PlanPage } from './plan-page';
import { PlanEditor } from './plan-editor';
import { dayLabel, PlaceSheet } from './place-sheet';
import { WellnessPage, WellnessView } from './wellness-page';
import type { Wellness } from './wellness';
import { HealthPage } from './health-page';
import { emptyHealth, toggleDose } from './health';
import { DayPlan, placeOutfit, turkeyDate } from './day-planner';
import { Welcome } from './welcome';
import { Answers, Start, applyAnswers, bodyOf, sexOf, withBody, withWellness } from './welcome-data';
import { Chip } from './feature-ui';
import { Settings, SettingsSection } from './settings';
import { ahead } from './ahead';
import { choicesFor } from './choices';
import { dailyLooks, dailyOutfits } from './daily';
import { buyingIdeas } from './stylist';
import { useAhead, useSwitch } from './use-ahead';
import { syncWidget } from './widget';
import { onReminderOpened, remindersAvailable, requestReminderPermission, syncDoses, syncMorning, syncReminder, syncReport } from './reminders';
import { MORNING_TIME } from './morning';
import { atRest } from './at-rest';
import { AppData, CATEGORIES, Category, DEMO_ITEMS, Garment, Occasion, Outfit, createBackup, emptyData, parseBackup, recommend, removeItem, saveItem, tastes } from './domain';
import { GarmentArt } from './garment-art';
import { ErrorBoundary } from './error-boundary';
import { loadData, saveData, takeLoadNotice } from './storage';
import { keepPhoto, persistPhoto } from './photos';
import { replacePhotos } from './backup-format';
import { backupFilesAvailable, pickBackup, shareBackupFile } from './backup';
import { plainMessage } from './cutout-domain';
import { pressAvailable } from './cutout';
import { prepareWorn } from './worn';
import { displayed, onShelf, Shown, studioDay, studioPicture, stuck, waiting } from './studio';
import { pressDisclosure, PressError } from './press-domain';
import { GarmentEditor } from './garment-editor';
import { ShopImport } from './shop-import';
import { linkAvailable } from './link-view';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { FONTS } from './fonts';
import { byKind, kindOf, kindsIn } from './kinds';
import { Before, lookAt, newcomers, NEXT_VISIT } from './newcomers';
import { NewTag } from './new-tag';
import { WardrobeStage } from './wardrobe-stage';
import { FullWardrobe } from './full-wardrobe';
import { Greeting } from './greeting';
import { greetedOn, setGreeted, setWelcomed, welcomed } from './greeted';
import { Hold, HoldScroll } from './hold-scroll';
import { hoursFrom } from './hours';
import { CityPage } from './city-page';
import { forgetEverything } from './sign-out';
import { useSteady, useWeather } from './use-weather';
import { keepWeatherFresh } from './background-weather';
import { loadPlaces } from './location';
import { loadWeather } from './weather-client';
import { WeekPage } from './week-page';
import { C, T, applyTheme, themed } from './theme';
import { knock } from './feel';
import { markWorn } from './wardrobe-tools';
import { basketOf, setLaundry } from './laundry';
import { LaundryPage, UndressSheet } from './laundry-page';
import { forgottenPieces, letRest, waitingPieces } from './forgotten';
import { ForgottenPage } from './forgotten-page';
import { OutfitWorkshop } from './outfit-workshop';

type Tab = 'today' | 'wardrobe' | 'outfit' | 'wellness' | 'profile';
type IconName = React.ComponentProps<typeof Ionicons>['name'];
const NAV: { id: Tab; label: string; icon: IconName }[] = [{ id: 'today', label: 'Bugün', icon: 'today-outline' }, { id: 'wardrobe', label: 'Gardırop', icon: 'shirt-outline' }, { id: 'outfit', label: 'Kombin', icon: 'sparkles-outline' }, { id: 'wellness', label: 'Dengem', icon: 'nutrition-outline' }, { id: 'profile', label: 'Profil', icon: 'person-outline' }];
const WARDROBE = ['Parçalarım', 'Kapsüller', 'İçgörü'] as const, OUTFIT = ['Keşfet', 'Haftam', 'Planım', 'Kayıtlı'] as const;
// A page that closes must be gone before the next one opens: iPhone shows one full-screen page at a time.
const next = (open: () => void) => { setTimeout(open, 420); };
function Icon({ name, size = 22, color = C.ink }: { name: IconName; size?: number; color?: string }) { return <Ionicons name={name} size={size} color={color} />; }
function Button({ label, onPress, secondary = false, icon, disabled = false }: { label: string; onPress: () => void; secondary?: boolean; icon?: IconName; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({ pressed }) => [s.button, secondary && s.secondary, { opacity: disabled ? 0.45 : pressed ? 0.75 : 1 }]}>{icon && <Icon name={icon} color={secondary ? C.ink : C.white} size={18} />}<Text style={[s.buttonText, secondary && { color: C.ink }]}>{label}</Text></Pressable>;
}
function Empty({ title, body, action, onPress, icon = 'shirt-outline' }: { title: string; body: string; action?: string; onPress?: () => void; icon?: IconName }) { return <View style={s.empty}><View style={s.emptyIcon}><Icon name={icon} size={32} color={C.green} /></View><Text style={s.sectionTitle}>{title}</Text><Text style={[s.body, { textAlign: 'center' }]}>{body}</Text>{action && onPress && <Button label={action} onPress={onPress} />}</View>; }
function StudioRow({ text, action, onPress }: { text: string; action: string; onPress: () => void }) {
  return <View style={s.studioRow}><Icon name="camera-outline" size={19} color={C.green} /><Text style={[s.meta, { flex: 1 }]}>{text}</Text><Pressable accessibilityRole="button" onPress={onPress} style={s.viewSwitch}><Text style={s.viewSwitchText}>{action}</Text></Pressable></View>;
}
// Every piece has its place on the rail, except on a phone that cannot make its product picture.
const hangs = (item: Shown) => pressAvailable || onShelf(item);
const GarmentCard = React.memo(function GarmentCard({ item, fresh, onSelect }: { item: Shown; fresh: boolean; onSelect: (item: Garment) => void }) {
  const motion = useRef(new Animated.Value(0)).current;
  const animate = useCallback(() => { Animated.sequence([Animated.timing(motion, { toValue: 1, duration: 130, useNativeDriver: true }), Animated.spring(motion, { toValue: 0, friction: 3, useNativeDriver: true })]).start(); }, [motion]);
  return <Pressable accessibilityRole="button" accessibilityLabel={`${item.name}${fresh ? ', yeni' : ''}, detayları aç`} onPressIn={animate} onPress={() => onSelect(item)} style={s.garmentCard}><Animated.View style={{ backgroundColor: C.tile, borderRadius: T.r(16), transform: [{ rotate: motion.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-7deg'] }) }] }}><GarmentArt item={item} size={142} hanger />{fresh && <NewTag width={34} />}</Animated.View><Text style={s.itemName} numberOfLines={1}>{item.name}</Text><Text style={s.meta}>{item.wanted ? `Almak istiyorsun · ${item.colorName}` : item.waits ? item.waits[0].toLocaleUpperCase('tr') + item.waits.slice(1) : !onShelf(item) ? 'Kendi fotoğrafın' : item.similar ? `Benzer görsel · ${item.colorName}` : `${item.fit} kesim · ${item.colorName}`}</Text></Pressable>;
});

// The start picture stays until the wardrobe can be shown whole: no half-ready page and no waiting text in between.
void SplashScreen.preventAutoHideAsync().catch(() => {});

export default function App() { return <SafeAreaProvider><ErrorBoundary><Visits /></ErrorBoundary></SafeAreaProvider>; }
/** Leaving starts the whole app anew, so that nothing the last person did stays in memory either. */
function Visits() {
  const [visit, setVisit] = useState({ number: 0, notice: '' });
  return <Main key={visit.number} opening={visit.notice} onLeft={notice => setVisit(previous => ({ number: previous.number + 1, notice }))} />;
}
function TabBar({ tab, onTab }: { tab: Tab; onTab: (tab: Tab) => void }) {
  const [shown, open] = useSwitch(tab, onTab);
  return <View style={s.nav}>{NAV.map(entry => <Pressable key={entry.id} onPress={() => open(entry.id)} accessibilityRole="tab" accessibilityState={{ selected: shown === entry.id }} style={s.navItem}><View style={[s.navIcon, shown === entry.id && s.navIconActive]}><Icon name={entry.icon} color={shown === entry.id ? C.coral : C.muted} size={22} /></View><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.8} style={[s.navText, shown === entry.id && { color: C.coral }]}>{entry.label}</Text></Pressable>)}</View>;
}
function Main({ opening, onLeft }: { opening: string; onLeft: (notice: string) => void }) {
  const [data, setData] = useState<AppData>(emptyData);
  const [ready, setReady] = useState(false);
  const [fontsLoaded, fontError] = useFonts(FONTS);
  // Colors and typefaces are shared by every screen, so they are set before any of them renders.
  const theme = applyTheme(data.design, data.color);
  // The keyboard, the menus and Apple's own controls follow the colour, not the phone's dark mode. This needs 'automatic' in app.config.ts.
  useEffect(() => { if (Platform.OS !== 'web') Appearance.setColorScheme(theme.dark ? 'dark' : 'light'); }, [theme.dark]);
  useEffect(() => { SystemUI.setBackgroundColorAsync(theme.colors.bg).catch(() => {}); }, [theme]);
  const [loadError, setLoadError] = useState(false);
  const [tab, setTab] = useState<Tab>('today');
  const [closet, setCloset] = useState<typeof WARDROBE[number]>('Parçalarım');
  const [style, setStyle] = useState<typeof OUTFIT[number]>('Keşfet');
  const [balance, setBalance] = useState<WellnessView>('Bugün');
  const [settings, setSettings] = useState<SettingsSection>();
  const [placing, setPlacing] = useState<Outfit>();
  const [planning, setPlanning] = useState<{ plan?: DayPlan; date?: string }>();
  const [adding, setAdding] = useState(false), [importing, setImporting] = useState(false), latest = useRef<Garment[]>([]);
  latest.current = data.items;
  // New pieces carry a tag until the next visit.
  const [before, setBefore] = useState<Before>(), tagged = useMemo(() => newcomers(data.items, before), [data.items, before]);
  useEffect(() => { let left = 0; const listener = AppState.addEventListener('change', state => { if (state === 'background') left = Date.now(); else if (state === 'active' && left) { if (Date.now() - left > NEXT_VISIT) setBefore(lookAt(latest.current)); left = 0; } }); return () => listener.remove(); }, []);
  const [shopping, setShopping] = useState(false);
  const [colours, setColours] = useState(false);
  const [cities, setCities] = useState(false);
  const [basket, setBasket] = useState(false), [undress, setUndress] = useState<Outfit>(), [recall, setRecall] = useState<string>();
  const [filter, setFilter] = useState<Category | 'Tümü'>('Tümü');
  const [query, setQuery] = useState('');
  const [occasion, setOccasion] = useState<Occasion>('Günlük');
  const [listed, setListed] = useState(false);
  const [stageFailed, setStageFailed] = useState(false);
  const [held, setHeld] = useState<Garment | null>(null);
  const [editor, setEditor] = useState<Garment | 'new' | null>(null);
  const [notice, setNotice] = useState(opening);
  const [saveError, setSaveError] = useState(false);
  const [saveAttempt, setSaveAttempt] = useState(0);
  const [loadWarning, setLoadWarning] = useState('');
  const [working, setWorking] = useState('');
  const [studio, setStudio] = useState(''), [silent, setSilent] = useState(false), pressed = useRef(new Set<string>()), early = useRef<Set<string>>(undefined);
  const [confirm, setConfirm] = useState<{ title: string; body: string; label: string; action: () => void; first?: { label: string; action: () => void } } | null>(null);
  const [editProfile, setEditProfile] = useState(false);
  const [restoreError, setRestoreError] = useState('');
  // The welcome: its pages and questions on the first opening, once after the update that brought them, and whenever asked for.
  const [welcome, setWelcome] = useState<{ seen: boolean; known: boolean }>();
  const [workshopPlan, setWorkshopPlan] = useState<DayPlan>();
  const [workshop, setWorkshop] = useState<Outfit | null>(null);
  const [pinned, setPinned] = useState<string>();
  const { forecast: newest, problem, retry } = useWeather(ready, data.weatherCity, !!data.weatherHere, name => setData(previous => previous.weatherHere && previous.weatherCity !== name ? { ...previous, weatherCity: name } : previous));
  const forecast = useSteady(newest, turkeyDate());
  const [kind, setKind] = useState<string>();
  const [wide, setWide] = useState(false), [fresh, setFresh] = useState<string>(), [greeting, setGreeting] = useState(false);
  // Tomorrow and the week open from Today or from a notification, which may come while another page is open: then they wait for it to close.
  const [page, setPage] = useState<'tomorrow' | 'report'>(), [asked, setAsked] = useState<'tomorrow' | 'report'>();
  const scroll = useRef<Hold>(null), wideAt = useRef<string>(undefined), back = useRef(false), wish = useRef(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; Promise.all([loadData(), welcomed(), loadPlaces(), loadWeather()]).then(([value, seen]) => { if (!mounted.current) return; setData(value); setBefore(lookAt(value.items)); if (!seen || !value.profile) setWelcome({ seen, known: !!value.profile }); if (value.profile?.occasions?.[0]) setOccasion(value.profile.occasions[0]); setReady(true); const message = takeLoadNotice(); if (message) setLoadWarning(message); }).catch(() => { if (mounted.current) setLoadError(true); }); return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    let active = true;
    if (ready) saveData(data).then(() => { if (active) setSaveError(false); }).catch(() => { if (active) setSaveError(true); });
    return () => { active = false; };
  }, [data, ready, saveAttempt]);
  const [woken, setWoken] = useState(0);
  useEffect(() => { if (ready) syncReminder(data.reminderHour).catch(() => setNotice('Hatırlatma ayarlanamadı. Ayarlar’dan yeniden dene.')); }, [ready, data.reminderHour, woken]);
  // Taken doses matter too: a course that ends has one reminder per dose. Coming back to the app renews what did not fit before.
  const [dosesUntil, setDosesUntil] = useState<string>();
  useEffect(() => { if (!ready) return; const timer = setTimeout(() => { syncDoses(data.health).then(setDosesUntil).catch(() => setNotice('İlaç hatırlatmaları ayarlanamadı. Uygulamayı kapatıp yeniden aç.')); }, 400); return () => clearTimeout(timer); }, [ready, data.health, woken]);
  useEffect(() => { if (ready) syncReport(!!data.weeklyReport).catch(() => setNotice('Haftalık karne bildirimi ayarlanamadı. Ayarlar’dan yeniden dene.')); }, [ready, data.weeklyReport, woken]);
  const watched = ready && (!!data.weatherHere || !!data.weatherCity);
  useEffect(() => { if (watched) void keepWeatherFresh(); }, [watched]);
  // The widget is a convenience: a failed refresh must not interrupt the app.
  useEffect(() => { if (!ready) return; let needed = true;
    // What the other pages will ask for is worked out here too, one after the other, only while nobody touches the wardrobe.
    const rest = async () => { await atRest(300); await new Promise<void>(done => setTimeout(done, 0)); }, over = () => !needed;
    const timer = setTimeout(async () => {
      try {
        await ahead(() => dailyLooks(data, new Date(), forecast), over, rest);
        if (needed) await syncWidget(data, forecast);
        await ahead(() => matchesFor(data, data.profile?.occasions?.[0] ?? 'Günlük'), over, rest);
        await ahead(() => buyingIdeas(data.items, data.preferences, data.profile), over, rest);
      } catch { /* Each page works out what is missing. */ }
    }, 800);
    return () => { needed = false; clearTimeout(timer); };
  }, [ready, data, forecast]);
  useEffect(() => ready ? onReminderOpened(what => what === 'dose' ? openBalance('Sağlık') : what === 'morning' ? changeTab('today') : setAsked(what === 'report' ? 'report' : 'tomorrow')) : undefined, [ready]);
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(''), 6000); return () => clearTimeout(timer); }, [notice]);
  useEffect(() => { scroll.current?.scrollTo(0); }, [tab, closet, style, balance, settings]);
  // An app that comes back on another day shows that day.
  const rest = useRef('');
  useEffect(() => { const listener = AppState.addEventListener('change', state => { if (state !== 'active') return; if (rest.current === 'soon') rest.current = ''; setWoken(value => value + 1); }); return () => listener.remove(); }, []);
  // The date is part of what is shown, so the day also changes in an app that stays open.
  const date = turkeyDate();
  // The first outfit is worked out behind the start picture; later ones in the background, while the page stays usable.
  const dressed = useRef(false), chosen = useAhead(() => ({ daily: dailyOutfits(data, new Date(), forecast, 1)[0], ...dailyLooks(data, new Date(), forecast, 1)[0] }), [data, forecast, date], !dressed.current);
  const { daily, weather } = chosen.value!;
  useEffect(() => { dressed.current = !!daily; }, [daily]);
  const open = loadError || (ready && (fontsLoaded || !!fontError));
  useEffect(() => { if (open) SplashScreen.hide(); }, [open]);
  // The call promises a suggestion, so it is on only while the wardrobe gives one. Coming back may follow a permission given in the phone's settings.
  const calls = !!daily;
  useEffect(() => { if (ready) syncMorning(calls ? data.morning : undefined, data.profile?.name).catch(() => setNotice('Sabah bildirimi ayarlanamadı. Profil’den yeniden dene.')); }, [ready, calls, data.morning, data.profile?.name, woken]);
  const hours = useMemo(() => hoursFrom(forecast), [forecast, Math.floor(Date.now() / 3600000)]);
  // The first opening of a day starts with that day's outfit. Nobody is greeted on the day they arrive, or over a page they opened.
  const newcomer = useRef<boolean>(undefined);
  if (ready && newcomer.current === undefined) newcomer.current = !!welcome;
  const busy = !!(held || editor || workshop || planning || placing || adding || importing || shopping || cities || colours || basket || undress || recall || confirm || working || welcome || wide || editProfile || page || asked), canGreet = ready && !!data.profile && !!daily && data.worn?.date !== date && !busy;
  useEffect(() => {
    if (!canGreet) return;
    if (newcomer.current) { newcomer.current = false; void setGreeted(date); return; }
    let active = true;
    // The forecast may take a moment; without one the outfit still follows the person's style.
    const timer = setTimeout(() => { void greetedOn().then(async last => { if (!active || last === date) return; await ahead(() => choicesFor(data, date, daily!.outfit, daily!.weather), () => !active); if (!active) return; void setGreeted(date); setGreeting(true); }); }, data.weatherCity && !forecast && !problem ? 2500 : 250);
    return () => { active = false; clearTimeout(timer); };
  }, [canGreet, date, forecast, problem]);
  const covered = !!(held || editor || workshop || planning || placing || adding || importing || shopping || cities || colours || confirm || working || welcome || wide || editProfile || page);
  useEffect(() => {
    if (!ready || !asked || covered) return;
    setGreeting(false);
    const timer = setTimeout(() => { setPage(asked); setAsked(undefined); }, 420);
    return () => clearTimeout(timer);
  }, [ready, asked, covered]);
  // A piece the person has just added comes forward in its own place. One whose picture is made later changes there: the row stays where it is.
  const shelf = useRef<Set<string>>(undefined), ironing = useRef(false);
  useEffect(() => {
    if (!ready) return;
    const now = data.items.filter(hangs).map(item => item.id), added = shelf.current ? now.filter(id => !shelf.current!.has(id) && !pressed.current.has(id)) : [];
    early.current ??= new Set(data.items.map(item => item.id));
    shelf.current = new Set(now);
    if (added.length && added.length < 7 && added.length < now.length) { setFilter('Tümü'); setKind(undefined); setListed(false); setQuery(''); setFresh(added[added.length - 1]); }
  }, [ready, data.items]);
  // What is added counts as owned, unless the person came to add something they only want.
  useEffect(() => { if (!editor) { wish.current = false; ironing.current = false; } }, [editor]);
  // A piece opened from the full-screen wardrobe closes back into it.
  useEffect(() => { if (!held) back.current = false; }, [held]);
  const { value: sport } = useAhead(() => recommend(data.items, tastes(data), 'Spor', data.saved, data.rejected, data.feedback, data.profile?.brands, { profile: data.profile })[0], [data]);
  const outside = useMemo(() => weather && { temperature: weather.low, rain: weather.rain, wind: weather.wind }, [weather?.low, weather?.rain, weather?.wind]);
  const resting = useMemo(() => waitingPieces(data, date, outside), [data, date, outside]), forgotten = forgottenPieces(resting), unworn = forgotten[0];
  // A single pass over the wardrobe, grouped by category, replaces per-rail rescans.
  // The same object as long as the piece is the same, so that its card and its place on the rail are not drawn anew.
  const looks = useRef(new WeakMap<Garment, Shown>()), allowed = !!data.onlinePress, lastAllowed = useRef(allowed);
  const shown = useMemo(() => {
    if (lastAllowed.current !== allowed) { looks.current = new WeakMap(); lastAllowed.current = allowed; }
    return data.items.map(item => { let look = looks.current.get(item); if (!look) looks.current.set(item, look = displayed(item, allowed)); return look; });
  }, [data.items, allowed]);
  const rails = useMemo(() => {
    const needle = query.toLocaleLowerCase('tr');
    const groups = new Map<Category, Shown[]>();
    for (const item of shown) {
      if (filter !== 'Tümü' && item.category !== filter) continue;
      if (kind && filter !== 'Tümü' && kindOf(item) !== kind) continue;
      if (needle && !`${item.name} ${item.colorName}`.toLocaleLowerCase('tr').includes(needle)) continue;
      groups.set(item.category, [...(groups.get(item.category) ?? []), item]);
    }
    for (const [category, list] of groups) groups.set(category, byKind(list));
    return { groups, total: [...groups.values()].reduce((sum, list) => sum + list.length, 0), line: CATEGORIES.flatMap(category => groups.get(category) ?? []).filter(hangs) };
  }, [shown, filter, query, kind]);
  const kinds = useMemo(() => filter === 'Tümü' ? [] : kindsIn(data.items.filter(item => item.category === filter)), [data.items, filter]);
  const washing = basketOf(data.items).length, demo = data.items.some(item => item.demo), rack = !listed && !stageFailed && (rails.line.length > 0 || !rails.total);
  const plain = useMemo(() => data.items.filter(item => !onShelf(item)), [data.items]);
  // Pictures of the person's own are made ready to wear while nothing else happens, so that an outfit never waits for them.
  useEffect(() => {
    let needed = true;
    const timer = setTimeout(() => { void (async () => { for (const item of data.items) { if (!needed) return; if (!item.image || !onShelf(item)) continue; await atRest(); if (needed) await prepareWorn(item); } })(); }, 4000);
    return () => { needed = false; clearTimeout(timer); };
  }, [data.items]);
  // Makes product pictures one after the other. A piece whose picture fails stays in the list with its own photo.
  // `quiet` is for pieces the app takes up by itself: only good news is told, and nothing at all about those that waited since an earlier day.
  async function makeStudio(items: Garment[], quiet = false) {
    if (studio) return;
    const unseen = quiet && items.every(item => early.current?.has(item.id));
    setSilent(unseen);
    let made = 0, alike = 0, failed = 0, problem = '';
    for (const [index, item] of items.entries()) {
      setStudio(`Mağaza görünümü hazırlanıyor · ${index + 1}/${items.length}`);
      const change = (next: Partial<Garment>) => setData(previous => ({ ...previous, items: previous.items.map(entry => entry.id === item.id && entry.image === item.image ? { ...entry, ...next } : entry) }));
      pressed.current.add(item.id);
      try {
        await atRest();
        const picture = await studioPicture(item);
        await atRest();
        if (!mounted.current) return;
        const image = persistPhoto(picture.image);
        if (picture.similar) alike++;
        change({ image, originalImage: item.originalImage ?? item.image, cutout: true, studio: true, similar: picture.similar, brush: [], studioTries: undefined, studioTried: undefined });
        made++;
      } catch (error) {
        failed++; pressed.current.delete(item.id);
        problem = plainMessage(error, 'Mağaza görünümü hazırlanamadı.');
        // Without free pictures or a connection the photo is not to blame, and the next piece would fail the same way.
        if (error instanceof PressError && !error.refused) { rest.current = error.spent ? studioDay() : 'soon'; break; }
        change({ studioTries: (item.studioTries ?? 0) + 1, studioTried: studioDay() });
      }
    }
    setStudio('');
    if (unseen || (quiet && !made)) return;
    const note = alike ? ` ${alike} parçada ürünün aynısı çıkmadı, benzer görsel kullanıldı.` : '';
    setNotice(quiet || !problem ? `${made} parçanın mağaza görünümü hazır.${note}` : `${made ? `${made} parça hazır, ${failed} parça olmadı.${note} ` : ''}${problem}`);
  }
  /** Shows what was just added where it now is: in the row at the end of its own kind, or in the list on a phone that cannot make its picture. */
  function showAdded(items: Garment[], notice: string) {
    openWardrobe('Parçalarım'); setFilter('Tümü'); setKind(undefined); setQuery('');
    const last = items[items.length - 1], place = !!last && hangs(last);
    setListed(!place); if (place) setFresh(last.id);
    setNotice(last && place && !onShelf(last) ? `${notice} Görseli sırayla hazırlanacak.` : notice);
  }
  function askStudio(items: Garment[]) {
    if (!pressAvailable || !items.length) return;
    if (data.onlinePress) { void makeStudio(items); return; }
    setConfirm({ title: 'Mağaza görünümü hazırlansın mı?', label: 'İzin ver ve hazırla', body: `${pressDisclosure} Fotoğrafta görünmeyen yerleri yapay zekâ tamamlar, bu yerler gerçeğinden farklı olabilir.`, action: () => { setData(previous => ({ ...previous, onlinePress: true })); void makeStudio(items); } });
  }
  // Once allowed, pieces that still wait for their picture get it without being asked for: after they are added, and
  // when the app is opened again on a day with free pictures.
  useEffect(() => {
    if (!ready || !pressAvailable || !data.onlinePress || studio || editor || held || importing) return;
    if (rest.current === 'soon' || rest.current === studioDay()) return;
    const next = waiting(data.items, studioDay());
    if (!next.length) return;
    const timer = setTimeout(() => { void makeStudio(next, true); }, next.every(item => early.current?.has(item.id)) ? 6000 : 1200);
    return () => clearTimeout(timer);
  }, [ready, data.items, data.onlinePress, studio, editor, held, importing, woken]);
  const unclear = useMemo(() => stuck(data.items), [data.items]);
  function changeTab(to: Tab) { setTab(to); setSettings(undefined); }
  function openWardrobe(part: typeof WARDROBE[number]) { setCloset(part); changeTab('wardrobe'); }
  function openOutfits(part: typeof OUTFIT[number]) { setStyle(part); changeTab('outfit'); }
  function openBalance(part: WellnessView) { setBalance(part); changeTab('wellness'); }
  /** Suggestions around one piece, or for one occasion. */
  function discover({ item, occasion: wanted }: { item?: Garment; occasion?: Occasion }) {
    setPinned(item?.id);
    const place = wanted ?? (item && !item.occasions.includes(occasion) ? item.occasions[0] : undefined);
    if (place) setOccasion(place);
    openOutfits('Keşfet');
  }
  const changeWellness = (change: (previous: Wellness) => Wellness) => setData(previous => previous.wellness ? { ...previous, wellness: change(previous.wellness) } : previous);
  function saveOutfit(outfit: Outfit) {
    const exists = data.saved.some(entry => entry.id === outfit.id);
    setData(previous => ({ ...previous, saved: exists ? previous.saved.filter(entry => entry.id !== outfit.id) : [outfit, ...previous.saved], feedback: (previous.feedback ?? []).filter(entry => entry.id !== outfit.id) }));
    setNotice(exists ? 'Kombin kaydedilenlerden çıkarıldı.' : 'Kombin kaydedildi. Tercihlerin sonraki önerilere yansıyacak.');
  }
  async function changeReminder(reminderHour?: number) {
    if (reminderHour !== undefined && !await requestReminderPermission().catch(() => false)) { setNotice('Bildirim izni verilmedi. Telefonunun Ayarlar bölümünden izin verebilirsin.'); return; }
    setData(previous => ({ ...previous, reminderHour }));
  }
  async function changeReport(on: boolean) {
    const allowed = !on || await requestReminderPermission().catch(() => false);
    if (allowed) setData(previous => ({ ...previous, weeklyReport: on || undefined }));
    return allowed;
  }
  /** Leaves the open page first, then goes on. */
  const leave = (go: () => void) => { setPage(undefined); next(go); };
  async function changeMorning(morning: string) {
    if (morning && !await requestReminderPermission().catch(() => false)) { setNotice('Bildirim izni verilmedi. Telefonunun Ayarlar bölümünden izin verebilirsin.'); return; }
    setData(previous => ({ ...previous, morning }));
    if (morning && !data.morning) setNotice(`Her sabah ${morning} için ayarlandı. Saatini Profil › Bildirimler’den değiştirebilirsin.`);
  }
  function finishWelcome(answers: Answers, start?: Start) {
    setData(previous => applyAnswers(previous, answers, turkeyDate(), start));
    if (start === 'wellness') openBalance('Bugün');
    // Let the welcome fade out first: the editor opens as a modal.
    if (start === 'add') setTimeout(() => setEditor('new'), 700);
  }
  // On first launch there is nothing to replace yet, so the backup is loaded without asking again.
  async function restoreFirst(): Promise<boolean> {
    try {
      const picked = await pickBackup();
      if (!picked) return false;
      const { data: restored, missing } = await picked.restore();
      setBefore(lookAt(restored.items));
      setData({ ...restored, profile: restored.profile ?? { name: '', gender: 'Belirtmek istemiyorum', brands: [] } });
      setNotice(missing ? `Yedekten geri yüklendi. ${missing} fotoğraf yedekte bulunamadı.` : 'Yedekten geri yüklendi.');
      return true;
    } catch (error) { setRestoreError(error instanceof Error ? error.message : 'Yedek dosyası açılamadı.'); return false; }
  }
  /** There is no account: leaving means that this phone forgets the person. The backup is offered first, and the question comes back after it. */
  function askToLeave(kept = false) {
    setConfirm({
      title: kept ? 'Yedeğin sende mi?' : 'Çıkış yapılsın mı?', label: 'Her şeyi sil ve çıkış yap',
      body: kept ? `${backupFilesAvailable ? 'Yedek dosyasını kaydettiysen' : 'Kopyalanan yedeği güvenli bir yere yapıştırdıysan'} çıkış yapabilirsin. Kaydetmediysen vazgeç: silinenler geri getirilemez.`
        : 'Kombiqo’da hesap yok; çıkış yapınca kıyafetlerin, fotoğrafların, kombinlerin, planların, profilin, beslenme, ilaç ve vitamin kayıtların bu telefondan silinir, hatırlatmaların kapanır. Uygulama karşılama ekranından yeniden başlar. Bu işlem geri alınamaz.',
      action: () => { void signOut(); },
      // The question must be gone before the share sheet opens.
      first: kept ? undefined : { label: 'Önce yedek al', action: () => next(() => { void (backupFilesAvailable ? exportBackup() : copyBackup()).then(done => { if (done) next(() => askToLeave(true)); }); }) },
    });
  }
  async function signOut() {
    // The question closes first, then the app stops saving and showing, so that nothing is written behind the cleaning.
    await new Promise(resolve => setTimeout(resolve, 500));
    mounted.current = false; setReady(false);
    try { onLeft(await forgetEverything() ? '' : 'Bazı geçici dosyalar silinemedi. Tamamen temizlemek için uygulamayı silip yeniden yükleyebilirsin.'); }
    catch { mounted.current = true; setReady(true); setNotice('Çıkış yapılamadı, hiçbir şey silinmedi. Telefonunda yer açıp yeniden dene.'); }
  }
  async function copyBackup(): Promise<boolean> {
    try { await Clipboard.setStringAsync(createBackup(data)); setNotice(backupFilesAvailable ? 'Bilgilerin fotoğrafsız olarak panoya kopyalandı.' : 'Yedek panoya kopyalandı. Güvenli bir yere kaydet.'); return true; }
    catch { setNotice('Yedek kopyalanamadı. Tekrar dene.'); return false; }
  }
  async function exportBackup(): Promise<boolean> {
    setWorking('Yedeğin hazırlanıyor…');
    try {
      const { missing } = await shareBackupFile(data, new Date().toISOString().slice(0, 10));
      setNotice(`Yedek hazırlandı. Paylaşım ekranında bir yere kaydettiğinden emin ol.${missing ? ` ${missing} fotoğraf cihazda bulunamadığı için eklenemedi.` : ''}`);
      return true;
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Yedek oluşturulamadı.'); return false; }
    finally { setWorking(''); }
  }
  function confirmRestore(found: AppData, restore: () => Promise<{ data: AppData; missing: number }>) {
    setConfirm({ title: 'Yedekten geri yüklensin mi?', label: 'Geri yükle', body: `${found.items.length} parça ve ${found.saved.length} kayıtlı kombin yüklenecek. Şu anki gardırobun bu yedekle değiştirilecek.`, action: () => {
      setWorking('Gardırobun geri yükleniyor…');
      restore().then(({ data: restored, missing }) => {
        setData(restored); setBefore(lookAt(restored.items)); setPinned(undefined);
        setNotice(missing ? `Yedekten geri yüklendi. ${missing} fotoğraf yedekte bulunamadı.` : 'Yedekten geri yüklendi.');
      }).catch(error => setNotice(error instanceof Error ? error.message : 'Yedek geri yüklenemedi. Gardırobun değiştirilmedi.')).finally(() => setWorking(''));
    } });
  }
  async function restoreFromClipboard() {
    let text: string;
    try { text = await Clipboard.getStringAsync(); } catch { setNotice('Panodaki metne erişilemedi.'); return; }
    if (!text.trim()) { setNotice('Yedek metni bulunamadı. Önce bir yedek oluşturup tekrar dene.'); return; }
    try { const found = parseBackup(text); confirmRestore(found, async () => replacePhotos(found, keepPhoto)); }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Yedek okunamadı.'); }
  }
  async function restoreFromFile() {
    try { const picked = await pickBackup(); if (picked) confirmRestore(picked.data, picked.restore); }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Yedek dosyası açılamadı.'); }
  }
  if (loadError) return <SafeAreaView style={s.safe}><Empty title="Gardırobunu açamadık" body="Kayıtlı verilerin üzerine yazmadık. Uygulamayı kapatıp tekrar açmayı dene." icon="cloud-offline-outline" /></SafeAreaView>;
  if (!open) return <View style={s.safe} />;
  // Below the stage, so that nothing it says can push the clothes up or down.
  const helper = studio ? !silent && <View accessibilityLiveRegion="polite" style={s.studioRow}><ActivityIndicator color={C.coral} /><Text style={[s.meta, { flex: 1 }]}>{studio}</Text></View>
    : !pressAvailable && plain.length > 0 ? <View style={s.studioRow}><Icon name="list-outline" size={19} color={C.green} /><Text style={[s.meta, { flex: 1 }]}>{`Fotoğrafla eklediğin ${plain.length} parça listede duruyor. Askıdaki mağaza görünümü bu cihazda hazırlanamıyor.`}</Text></View>
    : !data.onlinePress && plain.length > 0 ? <StudioRow text={`${plain.length} parçan mağaza görünümünü bekliyor. Bir kez izin ver, gerisi kendiliğinden hazırlansın.`} action="İzin ver" onPress={() => askStudio(plain)} />
    : unclear.length > 0 ? <StudioRow text={`${unclear[0].name} için daha net bir görsel gerekiyor. Ürünün mağaza sitesindeki görselini ekleyebilirsin.`} action="Görsel ekle" onPress={() => setEditor(unclear[0])} /> : null;
  const start = <View style={s.welcome}><View style={s.row}><Icon name="sunny-outline" color={C.coral} /><Text style={s.cardLabel}>İLK ADIM</Text></View><Text style={s.welcomeTitle}>{'Dolabını ekle,\nher sabah hazır ol.'}</Text><Text style={s.body}>Kıyafetlerini bir kez ekle. Havaya ve planına göre kombinin her gün burada hazır olsun.</Text><View style={s.welcomeArt}>{(['Üstler', 'Altlar', 'Ayakkabılar'] as const).map(category => DEMO_ITEMS.find(item => item.category === category)!).map(item => <GarmentArt key={item.id} item={item} size={92} tile={theme.dark ? C.tile : undefined} />)}</View><Button label="İlk kıyafetimi ekle" icon="add" onPress={() => setEditor('new')} /><Button secondary label="Örnek gardıropla keşfet" onPress={() => setData(previous => ({ ...previous, items: [...DEMO_ITEMS], onboarded: true }))} /><Button secondary label="Mevsim kapsüllerine bak" onPress={() => openWardrobe('Kapsüller')} /><Text style={s.fine}>Fotoğrafların ve tercihlerin bu cihazda saklanır.</Text></View>;
  // Nothing lies under the first welcome; the app is built while the welcome fades out.
  return <View style={s.safe}>{!!data.profile && <SafeAreaView style={s.safe} edges={['top', 'left', 'right', 'bottom']}><StatusBar style={theme.dark ? 'light' : 'dark'} /><View style={s.app}>
    {loadWarning ? <View style={s.saveError}><Text accessibilityLiveRegion="assertive" style={s.error}>{loadWarning}</Text><Button secondary label="Anladım" onPress={() => setLoadWarning('')} /></View> : null}
    {saveError && <View style={s.saveError}><Text accessibilityLiveRegion="assertive" style={s.error}>Değişiklikler cihazına kaydedilemedi. Boş alanı kontrol et ve uygulamayı kapatmadan yeniden dene.</Text><Button secondary label="Kaydetmeyi yeniden dene" onPress={() => setSaveAttempt(value => value + 1)} /></View>}
    <HoldScroll ref={scroll} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      {tab === 'today' && <TodayPage data={data} daily={daily} weather={weather} updated={forecast?.fetchedAt} problem={problem} onRetry={retry} hours={hours} onMorning={remindersAvailable && data.morning === undefined ? wanted => void changeMorning(wanted ? MORNING_TIME : '') : undefined} onHealth={() => openBalance('Sağlık')} onDose={key => setData(previous => previous.health ? { ...previous, health: toggleDose(previous.health, turkeyDate(), key) } : previous)} start={!data.items.length ? start : undefined} onWellness={changeWellness}
        onWorn={outfit => { setData(previous => markWorn(previous, outfit)); setNotice('Giydiklerin kaydedildi. Kaç kez giydiğin parçaların sayfasında.'); }} onUndress={setUndress} onBasket={() => setBasket(true)} onWashed={outfit => { setData(previous => setLaundry(previous, outfit.itemIds, false)); setNotice('Seçtiğin kombin geri geldi.'); }}
        onChange={outfit => { if (outfit) discover({ occasion: outfit.occasion }); else openOutfits('Planım'); }} onTomorrow={() => setPage('tomorrow')} onReport={() => setPage('report')} onGarment={setHeld} onOpen={setWorkshop} onPlan={plan => setPlanning({ plan })} onMenu={() => openBalance('Menüm')} onBalance={() => openBalance('Bugün')} onSport={() => discover({ occasion: 'Spor' })} onCity={() => setCities(true)} onAdd={() => setAdding(true)} />}
      {tab === 'wardrobe' && <>
        <PageHead title="Gardırobun">{data.items.length > 0 && <RoundButton icon="basket-outline" count={washing} label={washing ? `Kirli sepeti, ${washing} parça` : 'Kirli sepeti'} onPress={() => setBasket(true)} />}<RoundButton filled icon="add" label="Ekle" onPress={() => setAdding(true)} /></PageHead>
        <Segments options={WARDROBE} value={closet} onChange={setCloset} />
        {closet === 'Kapsüller' && <CapsulePage data={data} onChange={setData} onOpen={setWorkshop} onPlace={setPlacing} />}
        {closet === 'İçgörü' && <View style={{ marginBottom: 22 }}><Line icon="pricetag-outline" title="Bir şey almayı mı düşünüyorsun?" detail="Almadan önce sor: dolabında benzeri var mı, kaç kombin olur?" onPress={() => setShopping(true)} last /></View>}
        {closet === 'İçgörü' && <Insight data={data} onGarment={setHeld} waiting={resting} onForgotten={item => setRecall(item.id)} onBasket={() => setBasket(true)} />}
        {closet === 'Parçalarım' && !data.items.length && start}
        {closet === 'Parçalarım' && data.items.length > 0 && <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>{(['Tümü', ...CATEGORIES] as const).map(category => <Chip key={category} label={category} selected={filter === category} onPress={() => { setFilter(category); setKind(undefined); }} />)}</ScrollView>
          {kinds.length > 1 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>{kinds.map(value => <Chip key={value} label={value} selected={kind === value} onPress={() => setKind(kind === value ? undefined : value)} />)}</ScrollView>}
          {!rails.total && <Empty title={query ? 'Bu parça görünmüyor' : 'Burada henüz bir parça yok'} body={query ? 'Başka bir isim veya renk ile aramayı dene.' : 'Fotoğrafını ekle, gardırobunda yerini alsın.'} action="Kıyafet ekle" onPress={() => setEditor('new')} />}
          {!rack && helper}
          {rack && rails.line.length > 0 && <><View style={{ marginTop: 6 }}><WardrobeStage items={rails.line} stage={theme.stage} paused={!!held || !!editor || !!welcome || wide || greeting} page={scroll.current ?? undefined} focus={fresh} onFocused={() => setFresh(undefined)} at={wideAt} tagged={tagged} onFull={() => setWide(true)} onOpen={setHeld} onFail={() => setStageFailed(true)} /></View><View style={s.sectionRow}><Text style={[s.meta, { flex: 1 }]}>Kaydırarak gez, dokunup eline al.</Text><Pressable accessibilityRole="button" onPress={() => startTransition(() => { setListed(true); setQuery(''); })} style={s.viewSwitch}><Icon name="search-outline" size={16} color={C.green} /><Text style={s.viewSwitchText}>Ara ve listele</Text></Pressable></View></>}
          {rack && helper}
          {demo && <View style={s.demoBanner}><Icon name="information-circle-outline" size={16} color={C.green} /><Text style={s.demoText}>Örnek parçalar gösteriliyor. Kendi kıyafetlerini ekleyebilirsin.</Text></View>}
          {unworn && rack && <View style={[s.panel, { marginTop: 14, paddingVertical: 4, paddingHorizontal: 16 }]}><Line icon="time-outline" title={`${unworn.item.name}, ${unworn.days} gündür askıda`} detail={forgotten.length > 1 ? `Onu ve ${forgotten.length - 1} parçayı daha unutmuş olabilirsin` : 'Onunla yeni kombinlere bak'} action="Kombinleri" actionLabel={`${unworn.item.name}, yeni kombinleri gör`} onAction={() => setRecall(unworn.item.id)} last /></View>}
          {!rack && <>
            <View style={s.search}><Icon name="search-outline" size={18} color={C.muted} /><TextInput value={query} onChangeText={setQuery} placeholder="Gardırobunda ara" placeholderTextColor={C.muted} style={s.searchInput} accessibilityLabel="Gardırobunda ara" />{query.length > 0 && <Pressable onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel="Aramayı temizle"><Icon name="close-circle" size={18} color={C.muted} /></Pressable>}</View>
            {!stageFailed && rails.line.length > 0 && <View style={{ alignItems: 'flex-end' }}><Pressable accessibilityRole="button" onPress={() => startTransition(() => { setListed(false); setQuery(''); })} style={s.viewSwitch}><Icon name="shirt-outline" size={16} color={C.green} /><Text style={s.viewSwitchText}>Askıya dön</Text></Pressable></View>}
            {CATEGORIES.flatMap((category): [string, Garment[]][] => { const rail = rails.groups.get(category) ?? []; return filter === 'Dış giyim' ? kindsIn(rail).map(value => [value, rail.filter(item => kindOf(item) === value)]) : [[category, rail]]; }).map(([title, rail]) => { return rail.length ? <View key={title} style={s.railSection}><View style={s.sectionRow}><Text style={s.sectionTitle}>{title}</Text><Text style={s.count}>{rail.length} parça</Text></View><FlatList horizontal data={rail} keyExtractor={item => item.id} renderItem={({ item }) => <GarmentCard item={item} fresh={tagged.has(item.id)} onSelect={setHeld} />} showsHorizontalScrollIndicator={false} contentContainerStyle={s.rail} initialNumToRender={6} /></View> : null; })}
          </>}
        </>}
      </>}
      {tab === 'outfit' && <>
        <PageHead title="Kombin">{style === 'Planım' && <RoundButton filled icon="add" label="Plan ekle" onPress={() => setPlanning({})} />}</PageHead>
        <Segments options={OUTFIT} value={style} onChange={setStyle} />
        {style === 'Keşfet' && <Discover data={data} daily={daily} occasion={occasion} pinned={pinned} onOccasion={setOccasion} onPin={setPinned} onChange={setData} onPlace={setPlacing} onOpen={setWorkshop} onGarment={setHeld} onWardrobe={() => openWardrobe('Parçalarım')} onBasket={() => setBasket(true)} onColours={() => setColours(true)} />}
        {style === 'Haftam' && <WeekPage data={data} forecast={forecast} onChange={setData} onNotice={setNotice} onOpen={setWorkshop} onGarment={setHeld} onAdd={() => setAdding(true)} onBasket={() => setBasket(true)} />}
        {style === 'Planım' && <PlanPage data={data} onChange={setData} onNotice={setNotice} onPlan={(plan, day) => setPlanning({ plan, date: day })} />}
        {style === 'Kayıtlı' && <Saved data={data} onPlace={setPlacing} onOpen={setWorkshop} onRemove={saveOutfit} onGarment={setHeld} onDiscover={() => openOutfits('Keşfet')} />}
      </>}
      {tab === 'wellness' && <WellnessPage view={balance} onView={setBalance} value={data.wellness} age={data.profile?.age} body={bodyOf(data)} sex={sexOf(data.profile?.gender)} sport={sport && <OutfitView parts={partsOf(sport, data.items)} height={112} />} onChange={change => setData(previous => withWellness(previous, change(previous.wellness)))} onConfirm={setConfirm} onNotice={setNotice} onSportOutfit={() => discover({ occasion: 'Spor' })}
        health={<HealthPage value={data.health} until={dosesUntil} onChange={change => setData(previous => ({ ...previous, health: change(previous.health ?? emptyHealth()) }))} onSync={() => setWoken(value => value + 1)} onConfirm={setConfirm} onNotice={setNotice} />} />}
      {tab === 'profile' && !settings && <ProfilePage data={data} stage={theme.stage} onChange={setData} onEdit={() => setEditProfile(true)} onCity={() => setCities(true)} onColours={() => setColours(true)} onAgain={() => setWelcome({ seen: false, known: true })} onLeave={() => askToLeave()} onSettings={setSettings} onNumber={what => what === 'saved' ? openOutfits('Kayıtlı') : openWardrobe(what === 'worn' ? 'İçgörü' : 'Parçalarım')} onResetLearned={() => { setData(previous => ({ ...previous, feedback: [] })); setNotice('Öğrenilen beğeniler sıfırlandı.'); }} />}
      {tab === 'profile' && settings && <Settings section={settings} press={!!data.onlinePress} onPress={onlinePress => setData(previous => ({ ...previous, onlinePress }))} online={!!data.onlineAnalysis} onOnline={onlineAnalysis => setData(previous => ({ ...previous, onlineAnalysis }))} reminderHour={data.reminderHour} onReminder={changeReminder} report={!!data.weeklyReport} onReport={on => { void changeReport(on).then(done => { if (!done) setNotice('Bildirim izni verilmedi. Telefonunun Ayarlar bölümünden izin verebilirsin.'); }); }} morning={data.morning} onMorning={changeMorning} filesAvailable={backupFilesAvailable} hasDemo={demo} hiddenCount={data.rejected.length} onBack={() => setSettings(undefined)} onNotice={setNotice}
        onExport={exportBackup} onRestoreFile={restoreFromFile} onCopy={copyBackup} onRestoreClipboard={restoreFromClipboard}
        onRestoreHidden={() => { setData(previous => ({ ...previous, rejected: [] })); setNotice('Gizlenen öneriler geri getirildi.'); }}
        onRemoveDemo={() => setConfirm({ title: 'Örnek gardırop kaldırılsın mı?', label: 'Kaldır', body: 'Kendi eklediğin parçalar kalacak. Örnek parçaları içeren kayıtlı kombinler de kaldırılacak.', action: () => setData(previous => previous.items.filter(item => item.demo).reduce((next, item) => removeItem(next, item.id), previous)) })}
        onDeleteAll={() => askToLeave()} />}
    </HoldScroll>
    {notice ? <Pressable onPress={() => setNotice('')} accessibilityRole="button" accessibilityLabel="Bildirimi kapat" style={s.toast}><Text accessibilityLiveRegion="polite" style={s.toastText}>{notice}</Text><Icon name="close" color={C.white} size={18} /></Pressable> : null}
    <TabBar tab={tab} onTab={to => { setNotice(''); changeTab(to); }} />
  </View>
  {greeting && daily && !busy && <Greeting data={data} daily={daily} hours={hours} onClose={() => setGreeting(false)} onOpen={outfit => { setGreeting(false); next(() => setWorkshop(outfit)); }} onWear={outfit => { setData(previous => markWorn(previous, outfit)); setGreeting(false); changeTab('today'); setNotice('Giydiklerin kaydedildi. Güzel bir gün olsun.'); }} />}
  {page === 'tomorrow' && <TomorrowPage data={data} forecast={forecast} onClose={() => setPage(undefined)} onWellness={changeWellness}
    onReady={(day, outfit, planId) => { if (outfit) setData(previous => placeOutfit(previous, outfit, day, planId)); knock(); setPage(undefined); setNotice(outfit ? 'Yarın hazır. Kombinin sabah Bugün sayfasında. İyi geceler.' : 'Yarın hazır. İyi geceler.'); }}
    onPlan={(plan, day) => leave(() => setPlanning({ plan, date: day }))} onCity={() => leave(() => setCities(true))} onHealth={() => { setPage(undefined); openBalance('Sağlık'); }} onMenu={() => { setPage(undefined); openBalance('Bugün'); }} onAdd={() => leave(() => setAdding(true))} />}
  {page === 'report' && <ReportPage data={data} onClose={() => setPage(undefined)} onWorn={(outfit, day) => setData(previous => markWorn(previous, outfit, day))} onGarment={item => leave(() => setHeld(item))} onWeek={() => { setPage(undefined); openOutfits('Haftam'); }} onBalance={() => { setPage(undefined); openBalance('Bugün'); }} onHealth={() => { setPage(undefined); openBalance('Sağlık'); }} onRemind={changeReport} />}
  {wide && <FullWardrobe items={shown.filter(hangs)} stage={theme.stage} at={wideAt} tagged={tagged} onClose={() => setWide(false)} onFail={() => { setWide(false); setStageFailed(true); }} onOpen={item => { wideAt.current = item.id; back.current = true; setWide(false); next(() => setHeld(item)); }} />}
  {data.profile && editProfile && <ProfileEditor profile={data.profile} body={bodyOf(data)} planned={!!data.wellness} onSave={(values, body) => { setData(previous => withBody({ ...previous, profile: { brands: [], ...previous.profile, ...values } }, body, turkeyDate())); setEditProfile(false); }} onClose={() => setEditProfile(false)} />}
  {workshop && <OutfitWorkshop outfit={workshop} data={data} onClose={() => { setWorkshop(null); setWorkshopPlan(undefined); }} onSave={outfit => { setData(previous => ({ ...previous, saved: [outfit, ...previous.saved.filter(entry => entry.id !== outfit.id)], plans: workshopPlan ? [...(previous.plans ?? []).filter(p => p.id !== workshopPlan.id), { ...workshopPlan, title: workshopPlan.title.trim() || 'Günün planı', outfit }].slice(-100) : previous.plans, rejected: previous.rejected.filter(id => id !== outfit.id) })); setNotice(workshopPlan ? 'Kombin gün planına ve kayıtlara eklendi.' : 'Kombin kaydedildi.'); setWorkshop(null); setWorkshopPlan(undefined); }} onWear={outfit => { setData(previous => markWorn(previous, outfit)); setNotice('Giydiklerin kaydedildi. Bugün sayfanda görünüyor.'); setWorkshop(null); setWorkshopPlan(undefined); }} />}
  {held && <GarmentPage item={held} items={rails.line} data={data} stage={theme.stage} studio={studio} canPress={pressAvailable} onShow={item => { wideAt.current = item.id; setHeld(item); }} onClose={() => { if (back.current) next(() => setWide(true)); setHeld(null); }} onEdit={(item, iron) => { setHeld(null); ironing.current = !!iron; next(() => setEditor(item)); }} onCombine={item => { setHeld(null); discover({ item }); }} onOpen={outfit => { setHeld(null); next(() => setWorkshop(outfit)); }}
    onLaundry={(item, laundry) => setData(previous => setLaundry(previous, [item.id], laundry))} onStudio={item => { setHeld(null); next(() => askStudio([item])); }} onWanted={(item, wanted) => { setData(previous => ({ ...previous, items: previous.items.map(entry => entry.id === item.id ? { ...entry, wanted: wanted || undefined } : entry) })); }} />}
  {basket && <LaundryPage data={data} onChange={setData} onClose={() => setBasket(false)} />}
  {undress && <UndressSheet outfit={undress} data={data} onClose={() => setUndress(undefined)} onDone={ids => { setData(previous => setLaundry(previous, ids, true)); setUndress(undefined); setNotice(`${ids.length} parça kirli sepetinde. Temizlenince Gardırop’taki sepetten askısına döndür.`); }} />}
  {recall && <ForgottenPage data={data} pieces={forgotten.length ? forgotten : resting.slice(0, 2)} start={recall} weather={outside} onClose={() => setRecall(undefined)} onPlace={outfit => { setRecall(undefined); next(() => setPlacing(outfit)); }} onOpen={outfit => { setRecall(undefined); next(() => setWorkshop(outfit)); }} onGarment={item => { setRecall(undefined); next(() => setHeld(item)); }} onRest={item => setData(previous => letRest(previous, item.id))} />}
  {placing && <PlaceSheet data={data} onClose={() => setPlacing(undefined)} onPlace={(day, planId) => { setData(previous => placeOutfit(previous, placing, day, planId)); setPlacing(undefined); setNotice(day === date ? 'Bugünün kombini seçildi. Bugün sayfasında seni bekliyor.' : `${dayLabel(day)} için hazır. Kombin › Planım’da duruyor.`); }} />}
  {planning && <PlanEditor data={data} plan={planning.plan} date={planning.date} onClose={() => setPlanning(undefined)} onSave={plan => { setData(previous => ({ ...previous, plans: [...(previous.plans ?? []).filter(entry => entry.id !== plan.id), plan].slice(-100) })); setPlanning(undefined); setNotice(plan.date === date ? 'Planın Bugün sayfasında.' : 'Planın kaydedildi. Kombin › Planım’da duruyor.'); }} onDelete={id => { setData(previous => ({ ...previous, plans: previous.plans?.filter(entry => entry.id !== id) })); setPlanning(undefined); }} onOpen={(outfit, plan) => { setPlanning(undefined); next(() => { setWorkshopPlan(plan); setWorkshop(outfit); }); }} />}
  {adding && <BottomSheet title="Ne ekleyelim?" onClose={() => setAdding(false)}><View>
    <Line icon="camera-outline" title="Kıyafetlerimi ekle" detail="Ürün fotoğrafı veya ayna karşısında çektiğin fotoğraf" onPress={() => { setAdding(false); next(() => setEditor('new')); }} />
    {linkAvailable && <Line icon="cart-outline" title="İnternetten aldıklarım" detail="Mağaza hesabındaki siparişlerinden seç" onPress={() => { setAdding(false); next(() => setImporting(true)); }} />}
    <Line icon="bag-outline" title="Almak istediğim parçalar" detail="Fotoğrafını ekle, haftanda ve seyahatinde dene" onPress={() => { setAdding(false); wish.current = true; next(() => setEditor('new')); }} />
    <Line icon="pricetag-outline" title="Almadan önce sor" detail="Linkini yapıştır: dolabına uyuyor mu, benzeri var mı?" onPress={() => { setAdding(false); next(() => setShopping(true)); }} />
    <Line icon="leaf-outline" title="Mevsim kapsülünden seç" detail="Birbirine uyan hazır parçalar" onPress={() => { setAdding(false); openWardrobe('Kapsüller'); }} last /></View></BottomSheet>}
  {importing && <ShopImport items={data.items} onClose={() => setImporting(false)} onAdd={item => setData(previous => saveItem(previous, item))} onDone={count => { setImporting(false); showAdded(latest.current.slice(-count), `${count} parça gardırobuna eklendi.`); if (!data.onlinePress) next(() => askStudio(latest.current.filter(item => !onShelf(item)))); }} />}
  {colours && <ColourPage data={data} onColoring={coloring => setData(previous => ({ ...previous, profile: { name: '', gender: 'Belirtmek istemiyorum', brands: [], ...previous.profile, coloring } }))} onOutfits={() => { setColours(false); setPinned(undefined); openOutfits('Keşfet'); }} onGarment={item => { setColours(false); next(() => setHeld(item)); }} onClose={() => setColours(false)} />}
  {shopping && <ShoppingCheck data={data} onClose={() => setShopping(false)} onWant={item => { setData(previous => saveItem(previous, item)); setShopping(false); showAdded([item], 'Almak istediklerine eklendi. Haftanda ve seyahatinde deneyebilirsin.'); }} />}
  {cities && <CityPage city={data.weatherCity} here={!!data.weatherHere} onClose={() => setCities(false)} onChoose={(weatherCity, here) => { setData(previous => ({ ...previous, weatherCity, weatherHere: here || undefined })); setCities(false); }} />}
  {editor && <GarmentEditor iron={ironing.current} online={!!data.onlineAnalysis} onOnline={onlineAnalysis => setData(previous => ({ ...previous, onlineAnalysis }))} pressAllowed={!!data.onlinePress} onPressAllowed={onlinePress => setData(previous => ({ ...previous, onlinePress }))} item={editor === 'new' ? undefined : editor} onClose={() => setEditor(null)} onSave={saved => { const known = data.items.find(entry => entry.id === saved.id), item = { ...saved, wanted: known ? known.wanted : wish.current || undefined }; setData(previous => saveItem(previous, item)); setEditor(null); if (!known) showAdded([item], `${item.name} gardırobuna eklendi.`); else setNotice(known.category !== item.category ? 'Parçan güncellendi. Kategorisi değiştiği için eski kombinlerinden çıkarıldı.' : 'Parçan güncellendi.'); }} onSaveAll={saved => { const items = saved.map(item => ({ ...item, wanted: wish.current || undefined })); setData(previous => items.reduce(saveItem, previous)); setEditor(null); showAdded(items, items.length > 1 ? `${items.length} parça gardırobuna eklendi.` : `${items[0].name} gardırobuna eklendi.`); if (!data.onlinePress) setTimeout(() => askStudio(items), 500); }} onDelete={editor === 'new' ? undefined : () => { setData(previous => removeItem(previous, editor.id)); setEditor(null); setNotice('Parçan kaldırıldı.'); }} />}
  <Modal visible={!!confirm} transparent animationType="fade" onRequestClose={() => setConfirm(null)}><View style={s.backdrop}><View style={s.confirm}><Text style={s.sectionTitle}>{confirm?.title}</Text><Text style={s.body}>{confirm?.body}</Text>{confirm?.first && <Button label={confirm.first.label} icon="archive-outline" onPress={() => { confirm.first?.action(); setConfirm(null); }} />}<Button secondary={!!confirm?.first} label={confirm?.label ?? ''} onPress={() => { confirm?.action(); setConfirm(null); }} /><Button secondary label="Vazgeç" onPress={() => setConfirm(null)} /></View></View></Modal>
  {working ? <View style={[StyleSheet.absoluteFill, s.backdrop]}><View accessibilityViewIsModal accessibilityLiveRegion="polite" style={s.confirm}><ActivityIndicator color={C.coral} /><Text style={[s.body, { textAlign: 'center' }]}>{working} Uygulamayı kapatma.</Text></View></View> : null}
  </SafeAreaView>}
    {welcome && <Welcome {...welcome} data={data} restoreError={restoreError} onSeen={() => { void setWelcomed(); }} onDesign={design => setData(previous => ({ ...previous, design }))} onColor={color => setData(previous => ({ ...previous, color }))} onFinish={finishWelcome} onGone={() => setWelcome(undefined)} onRestore={backupFilesAvailable ? restoreFirst : undefined} />}
  </View>;
}

const s = themed(() => StyleSheet.create({
  saveError: { backgroundColor: C.warningBg, padding: 14, marginHorizontal: 24, borderRadius: T.r(14) },
  safe: { flex: 1, backgroundColor: C.bg }, app: { flex: 1, width: '100%', maxWidth: 760, alignSelf: 'center' },
  content: { padding: 24, paddingBottom: 34 }, body: { color: C.muted, fontSize: 14, lineHeight: 22 }, meta: { fontSize: 12, color: C.muted, lineHeight: 18 }, fine: { fontSize: 12, lineHeight: 18, color: C.muted, marginTop: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 }, button: { minHeight: 49, paddingHorizontal: 18, paddingVertical: 13, borderRadius: T.r(15), backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 9, marginTop: 10 }, secondary: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.line }, buttonText: { color: C.white, fontSize: 14, fontWeight: '600' },
  welcome: { backgroundColor: C.warmPanel, borderRadius: T.r(25), padding: 23, marginBottom: 20 }, cardLabel: { fontSize: 11, letterSpacing: 1.5, color: C.coral, fontWeight: '700' }, welcomeTitle: { ...T.title(38), color: C.ink, marginTop: 22, marginBottom: 14 }, welcomeArt: { flexDirection: 'row', justifyContent: 'center', marginVertical: 12 }, 
  search: { flexDirection: 'row', gap: 9, alignItems: 'center', borderBottomWidth: 1, borderColor: C.line, paddingBottom: 12, marginBottom: 17 }, searchInput: { flex: 1, fontSize: 14, color: C.ink, paddingVertical: 5 }, chips: { flexDirection: 'row', gap: 8, paddingBottom: 8 }, wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  studioRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.panel, borderRadius: T.r(14), paddingHorizontal: 14, paddingVertical: 8, marginTop: 10 },
  viewSwitch: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 }, viewSwitchText: { color: C.green, fontSize: 13, fontWeight: '600' },
  demoBanner: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 14 }, demoText: { flex: 1, color: C.green, fontSize: 11, lineHeight: 16 }, railSection: { marginTop: 28 }, sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginVertical: 12 }, sectionTitle: { color: C.ink, fontSize: 18, fontWeight: '600', lineHeight: 25 }, count: { fontSize: 12, color: C.muted }, rail: { gap: 8, paddingTop: 2, paddingBottom: 7 }, garmentCard: { width: 154, alignItems: 'center' }, itemName: { width: '100%', fontSize: 12, fontWeight: '500', color: C.ink, marginTop: 9, textAlign: 'center' }, 
  nav: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 4, paddingTop: 9, paddingBottom: 9, borderTopWidth: 1, borderColor: C.line, backgroundColor: C.bg }, navItem: { flex: 1, alignItems: 'center', gap: 4, minHeight: 53 }, navIcon: { paddingHorizontal: 13, paddingVertical: 5, borderRadius: T.r(16) }, navIconActive: { backgroundColor: C.navActive }, navText: { fontSize: 10, color: C.muted, fontWeight: '500' },
  empty: { alignItems: 'center', paddingVertical: 38, paddingHorizontal: 10, gap: 12 }, emptyIcon: { width: 70, height: 70, borderRadius: 35, backgroundColor: C.pale, justifyContent: 'center', alignItems: 'center', marginBottom: 6 }, panel: { backgroundColor: C.panel, borderRadius: T.r(18), padding: 20, marginTop: 22, gap: 8 }, reject: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 7, paddingVertical: 14, marginTop: 7 }, iconButton: { padding: 10, minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  editorHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 8, borderBottomWidth: 1, borderColor: C.line }, photoPreview: { backgroundColor: C.panel, gap: 10, borderWidth: 1, borderColor: C.line, borderRadius: T.r(20), alignItems: 'center', padding: 18 }, fieldLabel: { fontSize: 11, letterSpacing: 1.5, color: C.green, fontWeight: '700', marginTop: 26 }, input: { marginTop: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.field, borderRadius: T.r(12), padding: 15, fontSize: 15, color: C.ink }, colorButton: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: C.hairlineStrong, alignItems: 'center', justifyContent: 'center' }, error: { color: C.warningText, fontSize: 13, marginTop: 18 }, backdrop: { flex: 1, backgroundColor: C.scrim, justifyContent: 'center', alignItems: 'center', padding: 25 }, confirm: { width: '100%', maxWidth: 400, backgroundColor: C.bg, borderRadius: T.r(22), padding: 24, gap: 12 }, toast: { position: 'absolute', bottom: 82, left: 20, right: 20, backgroundColor: C.ink, padding: 16, borderRadius: T.r(14), flexDirection: 'row', gap: 10, alignItems: 'center' }, toastText: { color: C.white, fontSize: 12, lineHeight: 19, flex: 1 },
}));
