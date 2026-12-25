import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Animated, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { SafePage } from './safe-page';
import { StatusBar } from 'expo-status-bar';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import { ProfileEditor, SelectList, BRANDS } from './profile';
import { ProfilePage } from './profile-page';
import { BottomSheet, FullPage, Line, PageHead, RoundButton, Segments } from './page-ui';
import { TodayPage } from './today-page';
import { CapsulePage } from './capsule-page';
import { Insight } from './insight';
import { ShoppingCheck } from './shopping-check';
import { GarmentPage } from './garment-page';
import { Discover, Saved } from './outfit-page';
import { OutfitRack, partsOf } from './outfit-rack';
import { PlanPage } from './plan-page';
import { PlanEditor } from './plan-editor';
import { dayLabel, PlaceSheet } from './place-sheet';
import { WellnessPage, WellnessView } from './wellness-page';
import type { Wellness } from './wellness';
import { CITIES, DayPlan, Forecast, placeOutfit, turkeyDate } from './day-planner';
import { Answers, Start, Welcome } from './welcome';
import { Chip } from './feature-ui';
import { Settings, SettingsSection } from './settings';
import { dailyLooks, dailyOutfits } from './daily';
import { fetchWeather } from './weather-client';
import { syncWidget } from './widget';
import { onReminderOpened, requestReminderPermission, syncReminder } from './reminders';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { AppData, CATEGORIES, Category, COLORS, DEMO_ITEMS, Fit, Garment, OCCASIONS, Occasion, Outfit, STYLES, Style, createBackup, emptyData, parseBackup, recommend, removeItem, saveItem, tastes, toggleValue } from './domain';
import { GarmentArt } from './garment-art';
import { ErrorBoundary } from './error-boundary';
import { clearLeftovers, loadData, saveData, takeLoadNotice } from './storage';
import { keepPhoto, persistPhoto } from './photos';
import { replacePhotos } from './backup-format';
import { backupFilesAvailable, clearBackupFiles, pickBackup, shareBackupFile } from './backup';
import { Analysis, fromEvidence } from './analysis-domain';
import { onlineAnalysisAvailable } from './analysis';
import { localEvidence } from './local-analysis';
import { OutfitPiece, Part, partOf, plainMessage } from './cutout-domain';
import { cutoutAvailable, cutoutHint, pressAvailable, readOutfit, removeBackground } from './cutout';
import { onShelf, pressPiece, studioPicture } from './studio';
import { OutfitPick } from './outfit-pick';
import { pressDisclosure } from './press-domain';
import { useFonts } from 'expo-font';
import * as SystemUI from 'expo-system-ui';
import { FONTS } from './fonts';
import { byKind, kindOf, kindsIn } from './kinds';
import { WardrobeStage } from './wardrobe-stage';
import { FullWardrobe } from './full-wardrobe';
import { Greeting } from './greeting';
import { greetedOn, setGreeted } from './greeted';
import { Hold, HoldScroll } from './hold-scroll';
import { hoursFrom } from './hours';
import { WeekPage } from './week-page';
import { C, T, applyTheme, themed } from './theme';
import { PhotoBrush } from './photo-brush';
import { longUnworn, markWorn, sendToWash, SUBTYPES } from './wardrobe-tools';
import { OutfitWorkshop } from './outfit-workshop';
import { SmartAdd } from './smart-add';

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
const GarmentCard = React.memo(function GarmentCard({ item, onSelect }: { item: Garment; onSelect: (item: Garment) => void }) {
  const motion = useRef(new Animated.Value(0)).current;
  const animate = useCallback(() => { Animated.sequence([Animated.timing(motion, { toValue: 1, duration: 130, useNativeDriver: true }), Animated.spring(motion, { toValue: 0, friction: 3, useNativeDriver: true })]).start(); }, [motion]);
  return <Pressable accessibilityRole="button" accessibilityLabel={`${item.name}, detayları aç`} onPressIn={animate} onPress={() => onSelect(item)} style={s.garmentCard}><Animated.View style={{ backgroundColor: C.tile, borderRadius: T.r(16), transform: [{ rotate: motion.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-7deg'] }) }] }}><GarmentArt item={item} size={142} hanger /></Animated.View><Text style={s.itemName} numberOfLines={1}>{item.name}</Text><Text style={s.meta}>{item.wanted ? `Almak istiyorsun · ${item.colorName}` : !onShelf(item) ? 'Stüdyo görseli yok' : item.similar ? `Benzer görsel · ${item.colorName}` : `${item.fit} kesim · ${item.colorName}`}</Text></Pressable>;
});

export default function App() { return <SafeAreaProvider><ErrorBoundary><Main /></ErrorBoundary></SafeAreaProvider>; }
function Main() {
  const [data, setData] = useState<AppData>(emptyData);
  const [ready, setReady] = useState(false);
  const [fontsLoaded, fontError] = useFonts(FONTS);
  // Colors and typefaces are shared by every screen, so they are set before any of them renders.
  const theme = applyTheme(data.design);
  useEffect(() => { SystemUI.setBackgroundColorAsync(theme.colors.bg).catch(() => {}); }, [theme]);
  const [loadError, setLoadError] = useState(false);
  const [tab, setTab] = useState<Tab>('today');
  const [closet, setCloset] = useState<typeof WARDROBE[number]>('Parçalarım');
  const [style, setStyle] = useState<typeof OUTFIT[number]>('Keşfet');
  const [balance, setBalance] = useState<WellnessView>('Bugün');
  const [settings, setSettings] = useState<SettingsSection>();
  const [placing, setPlacing] = useState<Outfit>();
  const [planning, setPlanning] = useState<{ plan?: DayPlan; date?: string }>();
  const [adding, setAdding] = useState(false);
  const [shopping, setShopping] = useState(false);
  const [cities, setCities] = useState(false);
  const [filter, setFilter] = useState<Category | 'Tümü'>('Tümü');
  const [query, setQuery] = useState('');
  const [occasion, setOccasion] = useState<Occasion>('Günlük');
  const [listed, setListed] = useState(false);
  const [stageFailed, setStageFailed] = useState(false);
  const [held, setHeld] = useState<Garment | null>(null);
  const [editor, setEditor] = useState<Garment | 'new' | null>(null);
  const [notice, setNotice] = useState('');
  const [saveError, setSaveError] = useState(false);
  const [saveAttempt, setSaveAttempt] = useState(0);
  const [loadWarning, setLoadWarning] = useState('');
  const [working, setWorking] = useState('');
  const [studio, setStudio] = useState('');
  const [confirm, setConfirm] = useState<{ title: string; body: string; label: string; action: () => void } | null>(null);
  const [editProfile, setEditProfile] = useState(false);
  const [restoreError, setRestoreError] = useState('');
  const [again, setAgain] = useState(false);
  const [workshopPlan, setWorkshopPlan] = useState<DayPlan>();
  const [workshop, setWorkshop] = useState<Outfit | null>(null);
  const [pinned, setPinned] = useState<string>();
  const [forecast, setForecast] = useState<Forecast>();
  const [kind, setKind] = useState<string>();
  const [wide, setWide] = useState(false), [fresh, setFresh] = useState<string>(), [greeting, setGreeting] = useState(false);
  const scroll = useRef<Hold>(null), wideAt = useRef<string>(undefined), back = useRef(false), wish = useRef(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; loadData().then(value => { if (!mounted.current) return; setData(value); if (value.profile?.occasions?.[0]) setOccasion(value.profile.occasions[0]); setReady(true); const message = takeLoadNotice(); if (message) setLoadWarning(message); }).catch(() => { if (mounted.current) setLoadError(true); }); return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    let active = true;
    if (ready) saveData(data).then(() => { if (active) setSaveError(false); }).catch(() => { if (active) setSaveError(true); });
    return () => { active = false; };
  }, [data, ready, saveAttempt]);
  useEffect(() => { if (ready) syncReminder(data.reminderHour).catch(() => setNotice('Hatırlatma ayarlanamadı. Ayarlar’dan yeniden dene.')); }, [ready, data.reminderHour]);
  // The widget is a convenience: a failed refresh must not interrupt the app.
  useEffect(() => { if (!ready) return; const timer = setTimeout(() => { syncWidget(data, forecast).catch(() => {}); }, 800); return () => clearTimeout(timer); }, [ready, data, forecast]);
  // Refresh the forecast when the city changes and whenever the app comes back to the front.
  useEffect(() => {
    let active = true;
    setForecast(undefined);
    if (!ready || !data.weatherCity) return;
    const city = data.weatherCity;
    // Without a forecast the daily outfit still works from style and occasion.
    const refresh = () => { fetchWeather(city).then(result => { if (active) setForecast(result); }).catch(() => {}); };
    refresh();
    const listener = AppState.addEventListener('change', state => { if (state === 'active') refresh(); });
    return () => { active = false; listener.remove(); };
  }, [ready, data.weatherCity]);
  useEffect(() => ready ? onReminderOpened(() => openOutfits('Planım')) : undefined, [ready]);
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(''), 6000); return () => clearTimeout(timer); }, [notice]);
  useEffect(() => { scroll.current?.scrollTo(0); }, [tab, closet, style, balance, settings]);
  // An app that comes back on another day shows that day.
  const [, setWoken] = useState(0);
  useEffect(() => { const listener = AppState.addEventListener('change', state => { if (state === 'active') setWoken(value => value + 1); }); return () => listener.remove(); }, []);
  // The date is part of what is shown, so the day also changes in an app that stays open.
  const date = turkeyDate();
  const daily = useMemo(() => dailyOutfits(data, new Date(), forecast, 1)[0], [data, forecast, date]);
  const { look, weather } = useMemo(() => dailyLooks(data, new Date(), forecast, 1)[0], [data, forecast, date]);
  const hours = useMemo(() => hoursFrom(forecast), [forecast, Math.floor(Date.now() / 3600000)]);
  // The first opening of a day starts with that day's outfit. Nobody is greeted on the day they arrive, or over a page they opened.
  const newcomer = useRef<boolean>(undefined);
  if (ready && newcomer.current === undefined) newcomer.current = !data.profile;
  const busy = !!(held || editor || workshop || planning || placing || adding || shopping || cities || confirm || working || again || wide || editProfile), canGreet = ready && !!data.profile && !!daily && data.worn?.date !== date && !busy;
  useEffect(() => {
    if (!canGreet) return;
    if (newcomer.current) { newcomer.current = false; void setGreeted(date); return; }
    let active = true;
    // The forecast may take a moment; without one the outfit still follows the person's style.
    const timer = setTimeout(() => { void greetedOn().then(last => { if (!active || last === date) return; void setGreeted(date); setGreeting(true); }); }, data.weatherCity && !forecast ? 2500 : 250);
    return () => { active = false; clearTimeout(timer); };
  }, [canGreet, date, forecast]);
  // A piece that has just got its place on the line comes forward.
  const shelf = useRef<Set<string>>(undefined);
  useEffect(() => {
    if (!ready) return;
    const now = data.items.filter(onShelf).map(item => item.id), added = shelf.current ? now.filter(id => !shelf.current!.has(id)) : [];
    shelf.current = new Set(now);
    if (added.length && added.length < 7 && added.length < now.length) { setFilter('Tümü'); setKind(undefined); setListed(false); setQuery(''); setFresh(added[added.length - 1]); }
  }, [ready, data.items]);
  // What is added counts as owned, unless the person came to add something they only want.
  useEffect(() => { if (!editor) wish.current = false; }, [editor]);
  // A piece opened from the full-screen wardrobe closes back into it.
  useEffect(() => { if (!held) back.current = false; }, [held]);
  const sport = useMemo(() => recommend(data.items, tastes(data), 'Spor', data.saved, data.rejected, data.feedback, data.profile?.brands, { profile: data.profile })[0], [data]);
  const unworn = useMemo(() => longUnworn(data.items, date), [data.items, date]);
  // A single pass over the wardrobe, grouped by category, replaces per-rail rescans.
  const rails = useMemo(() => {
    const needle = query.toLocaleLowerCase('tr');
    const groups = new Map<Category, Garment[]>();
    for (const item of data.items) {
      if (filter !== 'Tümü' && item.category !== filter) continue;
      if (kind && filter !== 'Tümü' && kindOf(item) !== kind) continue;
      if (needle && !`${item.name} ${item.colorName}`.toLocaleLowerCase('tr').includes(needle)) continue;
      groups.set(item.category, [...(groups.get(item.category) ?? []), item]);
    }
    for (const [category, list] of groups) groups.set(category, byKind(list));
    return { groups, total: [...groups.values()].reduce((sum, list) => sum + list.length, 0), line: CATEGORIES.flatMap(category => groups.get(category) ?? []).filter(onShelf) };
  }, [data.items, filter, query, kind]);
  const kinds = useMemo(() => filter === 'Tümü' ? [] : kindsIn(data.items.filter(item => item.category === filter)), [data.items, filter]);
  const demo = data.items.some(item => item.demo), rack = !listed && !stageFailed && (rails.line.length > 0 || !rails.total);
  const plain = useMemo(() => data.items.filter(item => !onShelf(item)), [data.items]);
  // Makes product pictures one after the other. A piece whose picture fails stays in the list with its own photo.
  async function makeStudio(items: Garment[]) {
    if (studio) return;
    let made = 0, alike = 0, failed = 0, problem = '';
    for (const [index, item] of items.entries()) {
      setStudio(`Stüdyo görselin hazırlanıyor · ${index + 1}/${items.length}`);
      try {
        const picture = await studioPicture(item), image = persistPhoto(picture.image);
        if (picture.similar) alike++;
        setData(previous => ({ ...previous, items: previous.items.map(entry => entry.id === item.id && entry.image === item.image ? { ...entry, image, originalImage: entry.originalImage ?? item.image, cutout: true, studio: true, similar: picture.similar, brush: [] } : entry) }));
        made++;
      } catch (error) {
        failed++;
        problem = plainMessage(error, 'Stüdyo görseli hazırlanamadı.');
        if (/^Bugün/.test(problem)) break;
      }
    }
    setStudio('');
    const note = alike ? ` ${alike} parçada ürünün aynısı çıkmadı, benzer görsel kullanıldı.` : '';
    setNotice(!problem ? `${made} parça yerini aldı.${note}` : `${made ? `${made} parça hazır, ${failed} parça olmadı.${note} ` : ''}${problem}`);
  }
  function askStudio(items: Garment[]) {
    if (!pressAvailable || !items.length) return;
    if (data.onlinePress) { void makeStudio(items); return; }
    setConfirm({ title: 'Mağaza görünümü hazırlansın mı?', label: 'İzin ver ve hazırla', body: `${pressDisclosure.replace(/^Ütüle dediğinde/, 'Onaylarsan')} Fotoğrafta görünmeyen yerleri yapay zekâ tamamlar, bu yerler gerçeğinden farklı olabilir.`, action: () => { setData(previous => ({ ...previous, onlinePress: true })); void makeStudio(items); } });
  }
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
  function finishWelcome({ name, collections, fits, directions, occasions, city }: Answers, start?: Start) {
    const first = !data.profile;
    setData(previous => ({ ...previous,
      profile: { gender: 'Belirtmek istemiyorum', brands: [], ...previous.profile, name, collections, occasions },
      preferences: { ...previous.preferences, directions, fits: fits.length ? fits : previous.preferences.fits, styles: first && previous.design ? [previous.design] : previous.preferences.styles },
      weatherCity: city ?? previous.weatherCity,
      ...(start === 'demo' ? { items: [...DEMO_ITEMS], onboarded: true } : {}),
    }));
    if (first && occasions[0]) setOccasion(occasions[0]);
    setAgain(false);
    if (start === 'wellness') changeTab('wellness');
    // Let the welcome screen close first: the editor opens as another modal.
    if (start === 'add') setTimeout(() => setEditor('new'), 500);
  }
  // On first launch there is nothing to replace yet, so the backup is loaded without asking again.
  async function restoreFirst() {
    try {
      const picked = await pickBackup();
      if (!picked) return;
      const { data: restored, missing } = await picked.restore();
      setData({ ...restored, profile: restored.profile ?? { name: '', gender: 'Belirtmek istemiyorum', brands: [] } });
      setNotice(missing ? `Yedekten geri yüklendi. ${missing} fotoğraf yedekte bulunamadı.` : 'Yedekten geri yüklendi.');
    } catch (error) { setRestoreError(error instanceof Error ? error.message : 'Yedek dosyası açılamadı.'); }
  }
  function deleteEverything() {
    setPinned(undefined);
    // Let the confirmation close first: the welcome screen opens as another modal.
    setTimeout(() => {
      setData(emptyData()); changeTab('today');
      try { clearBackupFiles(); } catch { /* The system also clears temporary files. */ }
      clearLeftovers().catch(() => {});
    }, 500);
  }
  async function copyBackup() {
    try { await Clipboard.setStringAsync(createBackup(data)); setNotice(backupFilesAvailable ? 'Bilgilerin fotoğrafsız olarak panoya kopyalandı.' : 'Yedek panoya kopyalandı. Güvenli bir yere kaydet.'); }
    catch { setNotice('Yedek kopyalanamadı. Tekrar dene.'); }
  }
  async function exportBackup() {
    setWorking('Yedeğin hazırlanıyor…');
    try {
      const { missing } = await shareBackupFile(data, new Date().toISOString().slice(0, 10));
      setNotice(`Yedek hazırlandı. Paylaşım ekranında bir yere kaydettiğinden emin ol.${missing ? ` ${missing} fotoğraf cihazda bulunamadığı için eklenemedi.` : ''}`);
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Yedek oluşturulamadı.'); }
    finally { setWorking(''); }
  }
  function confirmRestore(found: AppData, restore: () => Promise<{ data: AppData; missing: number }>) {
    setConfirm({ title: 'Yedekten geri yüklensin mi?', label: 'Geri yükle', body: `${found.items.length} parça ve ${found.saved.length} kayıtlı kombin yüklenecek. Şu anki gardırobun bu yedekle değiştirilecek.`, action: () => {
      setWorking('Gardırobun geri yükleniyor…');
      restore().then(({ data: restored, missing }) => {
        setData(restored); setPinned(undefined);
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
  if (!ready || (!fontsLoaded && !fontError)) return <SafeAreaView style={[s.safe, { justifyContent: 'center' }]}><ActivityIndicator color={C.coral} /><Text style={[s.body, { textAlign: 'center', marginTop: 15 }]}>Gardırobun hazırlanıyor…</Text></SafeAreaView>;
  const start = <View style={s.welcome}><View style={s.row}><Icon name="sunny-outline" color={C.coral} /><Text style={s.cardLabel}>TANIŞALIM MI?</Text></View><Text style={s.welcomeTitle}>{'Dolabını ekle,\nher sabah hazır ol.'}</Text><Text style={s.body}>Kıyafetlerini bir kez ekle. Havaya ve planına göre kombinin her gün burada hazır olsun.</Text><View style={s.welcomeArt}>{(['Üstler', 'Altlar', 'Ayakkabılar'] as const).map(category => DEMO_ITEMS.find(item => item.category === category)!).map(item => <GarmentArt key={item.id} item={item} size={92} tile={theme.dark ? C.tile : undefined} />)}</View><Button label="İlk kıyafetimi ekle" icon="add" onPress={() => setEditor('new')} /><Button secondary label="Örnek gardıropla keşfet" onPress={() => setData(previous => ({ ...previous, items: [...DEMO_ITEMS], onboarded: true }))} /><Button secondary label="Mevsim kapsüllerine bak" onPress={() => openWardrobe('Kapsüller')} /><Text style={s.fine}>Fotoğrafların ve tercihlerin bu cihazda saklanır.</Text></View>;
  return <SafeAreaView style={s.safe} edges={['top', 'left', 'right', 'bottom']}><StatusBar style={theme.dark ? 'light' : 'dark'} /><View style={s.app}>
    {loadWarning ? <View style={s.saveError}><Text accessibilityLiveRegion="assertive" style={s.error}>{loadWarning}</Text><Button secondary label="Anladım" onPress={() => setLoadWarning('')} /></View> : null}
    {saveError && <View style={s.saveError}><Text accessibilityLiveRegion="assertive" style={s.error}>Değişiklikler cihazına kaydedilemedi. Boş alanı kontrol et ve uygulamayı kapatmadan yeniden dene.</Text><Button secondary label="Kaydetmeyi yeniden dene" onPress={() => setSaveAttempt(value => value + 1)} /></View>}
    <HoldScroll ref={scroll} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      {tab === 'today' && <TodayPage data={data} daily={daily} weather={weather} hours={hours} look={look} start={!data.items.length ? start : undefined} onWellness={changeWellness}
        onWorn={outfit => { setData(previous => markWorn(previous, outfit)); setNotice('Giydiklerin kaydedildi. Kaç kez giydiğin parçaların sayfasında.'); }} onWash={outfit => { setData(previous => sendToWash(previous, outfit)); setNotice('Üstün ve altın çamaşırda. Temizlenince Gardırop › İçgörü’den geri al.'); }}
        onChange={outfit => { if (outfit) discover({ occasion: outfit.occasion }); else openOutfits('Planım'); }} onWeek={() => openOutfits('Haftam')} onGarment={setHeld} onOpen={setWorkshop} onPlan={plan => setPlanning({ plan })} onMenu={() => openBalance('Menüm')} onBalance={() => openBalance('Bugün')} onSport={() => discover({ occasion: 'Spor' })} onCity={() => setCities(true)} onAdd={() => setAdding(true)} />}
      {tab === 'wardrobe' && <>
        <PageHead title="Gardırobun"><RoundButton filled icon="add" label="Ekle" onPress={() => setAdding(true)} /></PageHead>
        <Segments options={WARDROBE} value={closet} onChange={setCloset} />
        {closet === 'Kapsüller' && <CapsulePage data={data} onChange={setData} onOpen={setWorkshop} onPlace={setPlacing} />}
        {closet === 'İçgörü' && <Insight data={data} onGarment={setHeld} onCombine={item => discover({ item })} onClean={item => setData(previous => ({ ...previous, items: previous.items.map(entry => entry.id === item.id ? { ...entry, laundry: false } : entry) }))} />}
        {closet === 'Parçalarım' && !data.items.length && start}
        {closet === 'Parçalarım' && data.items.length > 0 && <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>{(['Tümü', ...CATEGORIES] as const).map(category => <Chip key={category} label={category} selected={filter === category} onPress={() => { setFilter(category); setKind(undefined); }} />)}</ScrollView>
          {kinds.length > 1 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[s.chips, { marginTop: -8 }]}>{kinds.map(value => <Chip key={value} label={value} selected={kind === value} onPress={() => setKind(kind === value ? undefined : value)} />)}</ScrollView>}
          {!rails.total && <Empty title={query ? 'Bu parça görünmüyor' : 'Burada henüz bir parça yok'} body={query ? 'Başka bir isim veya renk ile aramayı dene.' : 'Fotoğrafını ekle, gardırobunda yerini alsın.'} action="Kıyafet ekle" onPress={() => setEditor('new')} />}
          {(!!studio || plain.length > 0) && <View accessibilityLiveRegion="polite" style={s.studioRow}>{studio ? <ActivityIndicator color={C.coral} /> : <Icon name="camera-outline" size={19} color={C.green} />}<Text style={[s.meta, { flex: 1 }]}>{studio || `${plain.length} parçanın stüdyo görseli yok. Bu yüzden askıda değil, listede duruyor.`}</Text>{!studio && pressAvailable && <Pressable accessibilityRole="button" onPress={() => askStudio(plain)} style={s.viewSwitch}><Text style={s.viewSwitchText}>Hazırla</Text></Pressable>}</View>}
          {rack && rails.line.length > 0 && <><View style={{ marginTop: 6 }}><WardrobeStage items={rails.line} stage={theme.stage} paused={!!held || !!editor || !data.profile || wide || greeting} page={scroll.current ?? undefined} focus={fresh} onFocused={() => setFresh(undefined)} onIndex={at => { wideAt.current = rails.line[at]?.id; }} onFull={() => setWide(true)} onOpen={setHeld} onFail={() => setStageFailed(true)} /></View><View style={s.sectionRow}><Text style={[s.meta, { flex: 1 }]}>Kaydırarak gez, dokunup eline al.</Text><Pressable accessibilityRole="button" onPress={() => { setListed(true); setQuery(''); }} style={s.viewSwitch}><Icon name="search-outline" size={16} color={C.green} /><Text style={s.viewSwitchText}>Ara ve listele</Text></Pressable></View></>}
          {demo && <View style={s.demoBanner}><Icon name="information-circle-outline" size={16} color={C.green} /><Text style={s.demoText}>Örnek parçalar gösteriliyor. Kendi kıyafetlerini ekleyebilirsin.</Text></View>}
          {unworn && rack && <View style={[s.panel, { marginTop: 14, paddingVertical: 4, paddingHorizontal: 16 }]}><Line icon="time-outline" title={`${unworn.item.name}, ${unworn.days} gündür askıda`} detail="Onunla yeni bir kombin yap" action="Gör" actionLabel={`${unworn.item.name}, parçayı aç`} onAction={() => setHeld(unworn.item)} last /></View>}
          {!rack && <>
            <View style={s.search}><Icon name="search-outline" size={18} color={C.muted} /><TextInput value={query} onChangeText={setQuery} placeholder="Gardırobunda ara" placeholderTextColor={C.muted} style={s.searchInput} accessibilityLabel="Gardırobunda ara" />{query.length > 0 && <Pressable onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel="Aramayı temizle"><Icon name="close-circle" size={18} color={C.muted} /></Pressable>}</View>
            {!stageFailed && rails.line.length > 0 && <View style={{ alignItems: 'flex-end' }}><Pressable accessibilityRole="button" onPress={() => { setListed(false); setQuery(''); }} style={s.viewSwitch}><Icon name="shirt-outline" size={16} color={C.green} /><Text style={s.viewSwitchText}>Askıya dön</Text></Pressable></View>}
            {CATEGORIES.flatMap((category): [string, Garment[]][] => { const rail = rails.groups.get(category) ?? []; return filter === 'Dış giyim' ? kindsIn(rail).map(value => [value, rail.filter(item => kindOf(item) === value)]) : [[category, rail]]; }).map(([title, rail]) => { return rail.length ? <View key={title} style={s.railSection}><View style={s.sectionRow}><Text style={s.sectionTitle}>{title}</Text><Text style={s.count}>{rail.length} parça</Text></View><FlatList horizontal data={rail} keyExtractor={item => item.id} renderItem={({ item }) => <GarmentCard item={item} onSelect={setHeld} />} showsHorizontalScrollIndicator={false} contentContainerStyle={s.rail} initialNumToRender={6} /></View> : null; })}
          </>}
        </>}
      </>}
      {tab === 'outfit' && <>
        <PageHead title="Kombin">{style === 'Planım' && <RoundButton filled icon="add" label="Plan ekle" onPress={() => setPlanning({})} />}</PageHead>
        <Segments options={OUTFIT} value={style} onChange={setStyle} />
        {style === 'Keşfet' && <Discover data={data} daily={daily} occasion={occasion} pinned={pinned} onOccasion={setOccasion} onPin={setPinned} onChange={setData} onPlace={setPlacing} onOpen={setWorkshop} onGarment={setHeld} onWardrobe={() => openWardrobe('Parçalarım')} />}
        {style === 'Haftam' && <WeekPage data={data} forecast={forecast} onChange={setData} onNotice={setNotice} onOpen={setWorkshop} onGarment={setHeld} onAdd={() => setAdding(true)} />}
        {style === 'Planım' && <PlanPage data={data} onChange={setData} onNotice={setNotice} onPlan={(plan, day) => setPlanning({ plan, date: day })} />}
        {style === 'Kayıtlı' && <Saved data={data} onPlace={setPlacing} onOpen={setWorkshop} onRemove={saveOutfit} onGarment={setHeld} onDiscover={() => openOutfits('Keşfet')} />}
      </>}
      {tab === 'wellness' && <WellnessPage view={balance} onView={setBalance} value={data.wellness} age={data.profile?.age} sport={sport && <OutfitRack parts={partsOf(sport, data.items)} height={112} />} onChange={change => setData(previous => ({ ...previous, wellness: change(previous.wellness) }))} onConfirm={setConfirm} onNotice={setNotice} onSportOutfit={() => discover({ occasion: 'Spor' })} />}
      {tab === 'profile' && !settings && <ProfilePage data={data} stage={theme.stage} onChange={setData} onEdit={() => setEditProfile(true)} onAgain={() => setAgain(true)} onSettings={setSettings} onNumber={what => what === 'saved' ? openOutfits('Kayıtlı') : openWardrobe(what === 'worn' ? 'İçgörü' : 'Parçalarım')} onResetLearned={() => { setData(previous => ({ ...previous, feedback: [] })); setNotice('Öğrenilen beğeniler sıfırlandı.'); }} />}
      {tab === 'profile' && settings && <Settings section={settings} press={!!data.onlinePress} onPress={onlinePress => setData(previous => ({ ...previous, onlinePress }))} online={!!data.onlineAnalysis} onOnline={onlineAnalysis => setData(previous => ({ ...previous, onlineAnalysis }))} reminderHour={data.reminderHour} onReminder={changeReminder} filesAvailable={backupFilesAvailable} hasDemo={demo} hiddenCount={data.rejected.length} onBack={() => setSettings(undefined)} onNotice={setNotice}
        onExport={exportBackup} onRestoreFile={restoreFromFile} onCopy={copyBackup} onRestoreClipboard={restoreFromClipboard}
        onRestoreHidden={() => { setData(previous => ({ ...previous, rejected: [] })); setNotice('Gizlenen öneriler geri getirildi.'); }}
        onRemoveDemo={() => setConfirm({ title: 'Örnek gardırop kaldırılsın mı?', label: 'Kaldır', body: 'Kendi eklediğin parçalar kalacak. Örnek parçaları içeren kayıtlı kombinler de kaldırılacak.', action: () => setData(previous => previous.items.filter(item => item.demo).reduce((next, item) => removeItem(next, item.id), previous)) })}
        onDeleteAll={() => setConfirm({ title: 'Tüm verilerin silinsin mi?', label: 'Kalıcı olarak sil', body: 'Kıyafetlerin, fotoğrafların, kombinlerin, planların, profilin ve beslenme kayıtların bu cihazdan silinecek. Paylaştığın yedek dosyaları etkilenmez. Bu işlem geri alınamaz.', action: deleteEverything })} />}
    </HoldScroll>
    {notice ? <Pressable onPress={() => setNotice('')} accessibilityRole="button" accessibilityLabel="Bildirimi kapat" style={s.toast}><Text accessibilityLiveRegion="polite" style={s.toastText}>{notice}</Text><Icon name="close" color={C.white} size={18} /></Pressable> : null}
    <View style={s.nav}>{NAV.map(entry => <Pressable key={entry.id} onPress={() => changeTab(entry.id)} accessibilityRole="tab" accessibilityState={{ selected: tab === entry.id }} style={s.navItem}><View style={[s.navIcon, tab === entry.id && s.navIconActive]}><Icon name={entry.icon} color={tab === entry.id ? C.coral : C.muted} size={22} /></View><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.8} style={[s.navText, tab === entry.id && { color: C.coral }]}>{entry.label}</Text></Pressable>)}</View>
  </View>
  {(!data.profile || again) && <Welcome data={data} stage={theme.stage} again={again} restoreError={restoreError} onDesign={design => setData(previous => ({ ...previous, design }))} onFinish={finishWelcome} onClose={() => setAgain(false)} onRestore={backupFilesAvailable ? restoreFirst : undefined} />}
  {greeting && daily && !busy && <Greeting data={data} daily={daily} hours={hours} onClose={() => setGreeting(false)} onOpen={outfit => { setGreeting(false); next(() => setWorkshop(outfit)); }} onWear={outfit => { setData(previous => markWorn(previous, outfit)); setGreeting(false); changeTab('today'); setNotice('Giydiklerin kaydedildi. Güzel bir gün olsun.'); }} />}
  {wide && <FullWardrobe items={data.items.filter(onShelf)} stage={theme.stage} start={wideAt.current} onClose={() => setWide(false)} onFail={() => { setWide(false); setStageFailed(true); }} onOpen={item => { wideAt.current = item.id; back.current = true; setWide(false); next(() => setHeld(item)); }} />}
  {data.profile && editProfile && <ProfileEditor profile={data.profile} onSave={values => { setData(previous => ({ ...previous, profile: { brands: [], ...previous.profile, ...values } })); setEditProfile(false); }} onClose={() => setEditProfile(false)} />}
  {workshop && <OutfitWorkshop outfit={workshop} data={data} onClose={() => { setWorkshop(null); setWorkshopPlan(undefined); }} onSave={outfit => { setData(previous => ({ ...previous, saved: [outfit, ...previous.saved.filter(entry => entry.id !== outfit.id)], plans: workshopPlan ? [...(previous.plans ?? []).filter(p => p.id !== workshopPlan.id), { ...workshopPlan, title: workshopPlan.title.trim() || 'Günün planı', outfit }].slice(-100) : previous.plans, rejected: previous.rejected.filter(id => id !== outfit.id) })); setNotice(workshopPlan ? 'Kombin gün planına ve kayıtlara eklendi.' : 'Kombin kaydedildi.'); setWorkshop(null); setWorkshopPlan(undefined); }} onWear={outfit => { setData(previous => markWorn(previous, outfit)); setNotice('Giydiklerin kaydedildi. Bugün sayfanda görünüyor.'); setWorkshop(null); setWorkshopPlan(undefined); }} />}
  {held && <GarmentPage item={held} items={rails.line} data={data} stage={theme.stage} studio={studio} canPress={pressAvailable} onShow={item => { wideAt.current = item.id; setHeld(item); }} onClose={() => { if (back.current) next(() => setWide(true)); setHeld(null); }} onEdit={item => { setHeld(null); next(() => setEditor(item)); }} onCombine={item => { setHeld(null); discover({ item }); }} onOpen={outfit => { setHeld(null); next(() => setWorkshop(outfit)); }}
    onLaundry={(item, laundry) => setData(previous => ({ ...previous, items: previous.items.map(entry => entry.id === item.id ? { ...entry, laundry } : entry) }))} onStudio={item => { setHeld(null); next(() => askStudio([item])); }} onWanted={(item, wanted) => { setData(previous => ({ ...previous, items: previous.items.map(entry => entry.id === item.id ? { ...entry, wanted: wanted || undefined } : entry) })); }} />}
  {placing && <PlaceSheet data={data} onClose={() => setPlacing(undefined)} onPlace={(day, planId) => { setData(previous => placeOutfit(previous, placing, day, planId)); setPlacing(undefined); setNotice(day === date ? 'Bugünün kombini seçildi. Bugün sayfasında seni bekliyor.' : `${dayLabel(day)} için hazır. Kombin › Planım’da duruyor.`); }} />}
  {planning && <PlanEditor data={data} plan={planning.plan} date={planning.date} onClose={() => setPlanning(undefined)} onSave={plan => { setData(previous => ({ ...previous, plans: [...(previous.plans ?? []).filter(entry => entry.id !== plan.id), plan].slice(-100) })); setPlanning(undefined); setNotice(plan.date === date ? 'Planın Bugün sayfasında.' : 'Planın kaydedildi. Kombin › Planım’da duruyor.'); }} onDelete={id => { setData(previous => ({ ...previous, plans: previous.plans?.filter(entry => entry.id !== id) })); setPlanning(undefined); }} onOpen={(outfit, plan) => { setPlanning(undefined); next(() => { setWorkshopPlan(plan); setWorkshop(outfit); }); }} />}
  {adding && <BottomSheet title="Ne ekleyelim?" onClose={() => setAdding(false)}><View>
    <Line icon="camera-outline" title="Kıyafetlerimi ekle" detail="Ürün fotoğrafı veya ayna karşısında çektiğin fotoğraf" onPress={() => { setAdding(false); next(() => setEditor('new')); }} />
    <Line icon="bag-outline" title="Almak istediğim parçalar" detail="Fotoğrafını ekle, haftanda ve seyahatinde dene" onPress={() => { setAdding(false); wish.current = true; next(() => setEditor('new')); }} />
    <Line icon="pricetag-outline" title="Almadan önce sor" detail="Dolabına uyuyor mu, benzeri var mı?" onPress={() => { setAdding(false); next(() => setShopping(true)); }} />
    <Line icon="leaf-outline" title="Mevsim kapsülünden seç" detail="Birbirine uyan hazır parçalar" onPress={() => { setAdding(false); openWardrobe('Kapsüller'); }} last /></View></BottomSheet>}
  {shopping && <ShoppingCheck data={data} onClose={() => setShopping(false)} />}
  {cities && <FullPage title="Hangi şehirdesin?" onClose={() => setCities(false)}><Text style={s.body}>Kombinin ve araç takımın bu şehrin havasına göre hazırlanır. Tahmin için yalnızca şehrin adı gönderilir.</Text>{[...CITIES.map(city => city.name), ''].map(city => <Line key={city} title={city || 'Havayı kullanma'} detail={data.weatherCity === city ? 'Seçili' : undefined} onPress={() => { setData(previous => ({ ...previous, weatherCity: city })); setCities(false); }} />)}</FullPage>}
  {editor && <GarmentEditor online={!!data.onlineAnalysis} onOnline={onlineAnalysis => setData(previous => ({ ...previous, onlineAnalysis }))} pressAllowed={!!data.onlinePress} onPressAllowed={onlinePress => setData(previous => ({ ...previous, onlinePress }))} item={editor === 'new' ? undefined : editor} onClose={() => setEditor(null)} onSave={saved => { const known = data.items.find(entry => entry.id === saved.id), item = { ...saved, wanted: known ? known.wanted : wish.current || undefined }; setData(previous => saveItem(previous, item)); setEditor(null); setNotice(!known ? 'Parçan gardıroba eklendi.' : known.category !== item.category ? 'Parçan güncellendi. Kategorisi değiştiği için eski kombinlerinden çıkarıldı.' : 'Parçan güncellendi.'); if (!known && !onShelf(item)) setTimeout(() => askStudio([item]), 500); }} onSaveAll={saved => { const items = saved.map(item => ({ ...item, wanted: wish.current || undefined })); setData(previous => items.reduce(saveItem, previous)); setEditor(null); setNotice(items.length > 1 ? `${items.length} parça gardırobuna eklendi.` : 'Parçan gardıroba eklendi.'); setTimeout(() => askStudio(items), 500); }} onDelete={editor === 'new' ? undefined : () => { setData(previous => removeItem(previous, editor.id)); setEditor(null); setNotice('Parçan kaldırıldı.'); }} />}
  <Modal visible={!!confirm} transparent animationType="fade" onRequestClose={() => setConfirm(null)}><View style={s.backdrop}><View style={s.confirm}><Text style={s.sectionTitle}>{confirm?.title}</Text><Text style={s.body}>{confirm?.body}</Text><Button label={confirm?.label ?? ''} onPress={() => { confirm?.action(); setConfirm(null); }} /><Button secondary label="Vazgeç" onPress={() => setConfirm(null)} /></View></View></Modal>
  {working ? <View style={[StyleSheet.absoluteFill, s.backdrop]}><View accessibilityViewIsModal accessibilityLiveRegion="polite" style={s.confirm}><ActivityIndicator color={C.coral} /><Text style={[s.body, { textAlign: 'center' }]}>{working} Uygulamayı kapatma.</Text></View></View> : null}
  </SafeAreaView>;
}

function GarmentEditor({ item, online, onOnline, pressAllowed, onPressAllowed, onClose, onSave, onSaveAll, onDelete }: { item?: Garment; online: boolean; onOnline: (allowed: boolean) => void; pressAllowed: boolean; onPressAllowed: (allowed: boolean) => void; onClose: () => void; onSave: (item: Garment) => void; onSaveAll: (items: Garment[]) => void; onDelete?: () => void }) {
  const [name, setName] = useState(item?.name ?? '');
  const [category, setCategory] = useState<Category>(item?.category ?? 'Üstler');
  const [color, setColor] = useState(item ? { name: item.colorName, hex: item.color } : COLORS[0]);
  const [brand, setBrand] = useState(item?.brand ?? '');
  const [fit, setFit] = useState<Fit>(item?.fit ?? 'Düz');
  const [styles, setStyles] = useState<Style[]>(item?.styles ?? ['Minimal']);
  const [occasions, setOccasions] = useState<Occasion[]>(item?.occasions ?? ['Günlük']);
  const [subtype, setSubtype] = useState(item?.subtype ?? '');
  const [collection, setCollection] = useState(item?.collection ?? 'Unisex');
  const [coverage, setCoverage] = useState(item?.coverage ?? 'Belirtilmedi');
  const [backdrop, setBackdrop] = useState(item?.backdrop ?? 'Krem');
  const [warmth, setWarmth] = useState<Garment['warmth']>(item?.warmth);
  const [seasons, setSeasons] = useState(item?.seasons ?? []);
  const [rainReady, setRainReady] = useState(item?.rainReady);
  const [laundry, setLaundry] = useState(item?.laundry ?? false);
  const [brush, setBrush] = useState(item?.brush ?? []);
  const [brushOpen, setBrushOpen] = useState(false);
  // What the phone read from the photo. Answers the person gave themselves are never overwritten.
  const [person, setPerson] = useState(false);
  const [part, setPart] = useState<Part>('auto');
  const [reading, setReading] = useState('');
  const [outfit, setOutfit] = useState<OutfitPiece[]>([]);
  const [photoError, setPhotoError] = useState('');
  const own = useRef(new Set<string>(item ? ['name', 'category', 'color', 'subtype', 'brand'] : []));
  const latest = useRef(0);
  const [secondOriginal, setSecondOriginal] = useState(item?.secondOriginal);
  const [secondCutout, setSecondCutout] = useState(item?.secondCutout ?? false);
  const [secondImage, setSecondImage] = useState(item?.secondImage);
  const [preferredAngle, setPreferredAngle] = useState<'main' | 'second'>(item?.preferredAngle ?? 'main');
  const [photo, setPhoto] = useState(item?.image);
  const [originalPhoto, setOriginalPhoto] = useState(item?.originalImage ?? item?.image);
  const [cleanedPhoto, setCleanedPhoto] = useState(item?.cutout && !item.studio ? item.image : undefined);
  const [isCutout, setIsCutout] = useState(item?.cutout ?? false);
  const [pressedPhoto, setPressedPhoto] = useState(item?.studio ? item.image : undefined);
  const [similar, setSimilar] = useState(!!item?.similar);
  const [askPress, setAskPress] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  function fill(fields: Analysis) {
    if (fields.category && !own.current.has('category')) { setCategory(fields.category); if (!own.current.has('subtype')) setSubtype(fields.subtype ?? ''); }
    const detected = COLORS.find(entry => entry.name === fields.colorName);
    if (detected && !own.current.has('color')) setColor(detected);
    if (fields.brand && !own.current.has('brand')) setBrand(fields.brand);
    if (fields.name && !own.current.has('name')) setName(fields.name);
  }
  // Reads the garment and cuts it out on the phone, right after the photo is chosen.
  async function readPhoto(source: string, asked: Part) {
    const wanted = asked === 'auto' && own.current.has('category') && partOf(category) !== 'object' ? partOf(category) : asked;
    const turn = ++latest.current;
    setPhotoError(''); setReading('');
    let fields: Analysis = {}, wearing = false;
    try { const evidence = await localEvidence(source, wanted); fields = fromEvidence(evidence); wearing = !!evidence.person; } catch { /* The fields below stay as they are. */ }
    if (turn !== latest.current) return;
    setPerson(wearing); fill(fields);
    setReading(fields.name ? `Algılandı: ${[fields.name, fields.brand].filter(Boolean).join(' · ')}. Yanlışsa aşağıdan düzelt.` : 'Türünü algılayamadım. Aşağıdan seçebilirsin.');
    if (!cutoutAvailable) return;
    const kind = own.current.has('category') ? category : fields.category ?? category;
    try {
      const cleaned = await removeBackground(source, kind === 'Ayakkabılar', partOf(kind) === 'object' ? 'object' : wanted);
      if (turn !== latest.current) return;
      setCleanedPhoto(cleaned); setPressedPhoto(undefined); choosePhoto(cleaned, true);
    } catch (error) { if (turn === latest.current) setPhotoError(plainMessage(error, 'Kıyafet arka plandan ayrılamadı. Orijinal fotoğrafınla devam edebilirsin.')); }
  }
  async function prepareProductPhoto(next: string) {
    setPhoto(next); setOriginalPhoto(next); setCleanedPhoto(undefined); setPressedPhoto(undefined); setAskPress(false); setIsCutout(false); setBrush([]); setPreferredAngle('main'); setPart('auto'); setOutfit([]);
    // A mirror photo of a whole outfit: offer every garment in it. An existing piece only gets a new photo.
    if (!item) {
      latest.current++; setPerson(false); setReading(''); setPhotoError('');
      const pieces = await readOutfit(next).catch(() => []);
      if (pieces.length > 1) { setOutfit(pieces); setReading(`${pieces.length} parça algılandı`); return; }
    }
    await readPhoto(next, 'auto');
  }
  async function takePart(next: Part) {
    if (!originalPhoto || busy) return;
    setPart(next); setBusy(true);
    try { await readPhoto(originalPhoto, next); } finally { setBusy(false); }
  }
  async function pickPhoto(camera = false, second = false) {
    setError(''); setBusy(true);
    try {
      if (camera) {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) { setError('Kamera izni verilmedi. Galeriden fotoğraf seçebilir veya Ayarlar üzerinden izin verebilirsin.'); return; }
      }
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: false, quality: 0.9 };
      const result = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      if (!result.canceled) {
        const resized = await ImageManipulator.manipulateAsync(result.assets[0].uri, [{ resize: { width: Math.min(result.assets[0].width, 1280) } }], { compress: 0.65, format: ImageManipulator.SaveFormat.JPEG, base64: true });
        if (!resized.base64) throw new Error('Fotoğraf okunamadı.');
        const next = `data:image/jpeg;base64,${resized.base64}`;
        if (second) { setSecondImage(next); setSecondOriginal(next); setSecondCutout(false); } else await prepareProductPhoto(next);
      }
    } catch { setError('Fotoğraf açılamadı. Fotoğraf erişimini kontrol edip tekrar dene.'); }
    finally { setBusy(false); }
  }
  async function pastePhoto() {
    if (busy) return;
    setBusy(true); setError('');
    try {
      const image = await Clipboard.getImageAsync({ format: 'png' });
      if (!image) { setError('Panoda görsel bulunamadı. Ürün görselini kopyala veya ekran görüntüsünü galeriden seç.'); return; }
      const resized = await ImageManipulator.manipulateAsync(image.data, [{ resize: { width: Math.min(image.size.width, 1280) } }], { compress: 0.65, format: ImageManipulator.SaveFormat.JPEG, base64: true });
      if (!resized.base64) throw new Error('Görsel okunamadı.');
      const next = `data:image/jpeg;base64,${resized.base64}`;
      await prepareProductPhoto(next);
    } catch { setError('Panodaki görsele erişilemedi. Ekran görüntüsünü galeriden ekleyebilirsin.'); }
    finally { setBusy(false); }
  }
  async function cleanPhoto() {
    if (!originalPhoto || busy) return;
    setBusy(true);
    try { await readPhoto(originalPhoto, part); } finally { setBusy(false); }
  }
  async function pressPhoto() {
    if (!originalPhoto || busy) return;
    setAskPress(false); setBusy(true); setPhotoError('');
    try {
      let cleaned = cleanedPhoto;
      if (!cleaned) { cleaned = await removeBackground(originalPhoto, category === 'Ayakkabılar', partOf(category) === 'object' || part === 'auto' ? partOf(category) : part); setCleanedPhoto(cleaned); }
      const pressed = await pressPiece(cleaned, { category, subtype, colorName: color.name, worn });
      setSimilar(pressed.similar); setPressedPhoto(pressed.image); choosePhoto(pressed.image, true);
    } catch (error) { setPhotoError(plainMessage(error, 'Ütüleme tamamlanamadı. Fotoğrafların korundu.')); }
    finally { setBusy(false); }
  }
  // An untouched photo keeps what was known about it; a new one was read on this screen.
  const worn = person || (originalPhoto === (item?.originalImage ?? item?.image) && !!item?.worn);
  function choosePhoto(next: string | undefined, cut: boolean) { setPhoto(next); setIsCutout(cut); setBrush([]); }
  const preview: Garment = { id: 'preview', brand: brand || undefined, name: name || 'Yeni parça', category, color: color.hex, colorName: color.name, fit, styles, occasions, image: photo, cutout: isCutout, studio: !!photo && photo === pressedPhoto, similar: !!photo && photo === pressedPhoto && similar, worn, subtype: SUBTYPES[category].includes(subtype) ? subtype : undefined, collection, coverage, backdrop, brush, secondImage, secondOriginal, secondCutout, preferredAngle, art: item?.art, laundry, warmth, seasons, rainReady, lastWorn: item?.lastWorn, wearCount: item?.wearCount };
  async function addSingle() {
    if (!originalPhoto || busy) return;
    setOutfit([]); setBusy(true);
    try { await readPhoto(originalPhoto, 'auto'); } finally { setBusy(false); }
  }
  function addOutfit(items: Garment[]) {
    try {
      const originalImage = persistPhoto(originalPhoto), stamp = Date.now();
      onSaveAll(items.map((entry, index) => ({ ...entry, image: persistPhoto(entry.image), originalImage, id: `item-${stamp}-${index}-${Math.random().toString(36).slice(2, 8)}` })));
    } catch { setError('Fotoğraflar kaydedilemedi. Cihazındaki boş alanı kontrol edip tekrar dene.'); }
  }
  function submit() {
    if (!name.trim()) { setError('Parçana bir isim ver.'); return; }
    if (!styles.length || !occasions.length) { setError('En az bir tarz ve kullanım alanı seç.'); return; }
    try {
      const image = persistPhoto(photo);
      const originalImage = isCutout ? persistPhoto(originalPhoto) : undefined;
      onSave({ ...preview, image, originalImage, secondImage: persistPhoto(secondImage), secondOriginal: persistPhoto(secondOriginal), id: item?.id ?? `item-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, name: name.trim(), demo: item?.demo });
    } catch { setError('Fotoğraf kaydedilemedi. Cihazındaki boş alanı kontrol edip tekrar dene.'); }
  }
  return <Modal visible animationType="slide" onRequestClose={onClose}><SafePage><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><View style={[s.app, { flex: 1 }]}><View style={s.editorHeader}><Text style={s.sectionTitle}>{item ? 'Parçanı düzenle' : 'Gardırobuna ekle'}</Text><Pressable accessibilityRole="button" accessibilityLabel="Kıyafet düzenleyiciyi kapat" onPress={onClose} style={s.iconButton}><Icon name="close" /></Pressable></View><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
    <View style={s.photoPreview}><GarmentArt item={preview} size={180} hanger tile={C.tile} />{busy ? <View style={s.row}><ActivityIndicator color={C.coral} /><Text style={s.meta}>Kıyafetin algılanıyor…</Text></View> : <Text accessibilityLiveRegion="polite" style={[s.meta, { textAlign: 'center' }]}>{!photo ? 'Fotoğraf seç; türünü, rengini ve adını telefonun doldursun.' : reading || 'Fotoğrafın hazır'}</Text>}
      {!!photoError && !busy && <Text accessibilityLiveRegion="polite" style={[s.error, { marginTop: 8, textAlign: 'center' }]}>{photoError}</Text>}
      {(cleanedPhoto || pressedPhoto) && !busy && <View style={[s.wrap, { justifyContent: 'center' }]}><Chip label="Orijinal" selected={!isCutout} onPress={() => choosePhoto(originalPhoto, false)} />{cleanedPhoto && <Chip label="Temizlenmiş" selected={isCutout && photo !== pressedPhoto} onPress={() => choosePhoto(cleanedPhoto, true)} />}{pressedPhoto && <Chip label={similar ? 'Benzer görsel' : 'Ütülenmiş'} selected={photo === pressedPhoto} onPress={() => choosePhoto(pressedPhoto, true)} />}</View>}
    </View>
    {person && cutoutAvailable && !busy && <View style={s.panel}><Text style={s.sectionTitle}>Hangi parçayı ekleyelim?</Text><View style={[s.wrap, { marginTop: 4 }]}>{([['upper', 'Üstteki'], ['lower', 'Alttaki'], ['all', 'Tek parça']] as const).map(([value, label]) => <Chip key={value} label={label} selected={part === value || (part === 'auto' && partOf(category) === value)} onPress={() => { void takePart(value); }} />)}</View><Text style={s.fine}>Elinin veya telefonunun kapattığı yerler eksik kalır.</Text></View>}<Button secondary label={busy ? 'Fotoğraf hazırlanıyor…' : photo ? 'Fotoğrafı değiştir' : 'Galeriden fotoğraf seç'} icon="image-outline" onPress={() => pickPhoto()} disabled={busy} />{Platform.OS !== 'web' && <Button secondary label="Kamerayla çek" icon="camera-outline" onPress={() => pickPhoto(true)} disabled={busy} />}
    <Button secondary label="Görsel yapıştır" icon="clipboard-outline" onPress={pastePhoto} disabled={busy} /><Text style={s.fine}>Zara veya başka bir mağazadan aldığın ürünün ekran görüntüsünü galeriden seçebilir, kopyaladığın görseli yapıştırabilirsin. Bağlantı yerine görsel kopyala; sayfa yazılarını kırparak daha temiz sonuç al.</Text>
    {outfit.length > 0 && !busy ? <><OutfitPick pieces={outfit} onAdd={addOutfit} onSingle={() => { void addSingle(); }} />{error ? <Text accessibilityLiveRegion="polite" style={s.error}>{error}</Text> : null}</> : <>
    <View style={s.panel}><Text style={s.sectionTitle}>Fotoğraf stüdyosu</Text><Text style={s.body}>En iyi sonuç için kıyafetin tamamı görünsün. Arka plan telefonunda temizlenir. İstersen kıyafetini ütülenmiş, stüdyoda çekilmiş gibi de görebilirsin.</Text>
    {cutoutAvailable ? <Button label={busy ? 'Fotoğraf işleniyor…' : cleanedPhoto ? 'Yeniden temizle' : 'Arka planı temizle'} icon="sparkles-outline" onPress={cleanPhoto} disabled={busy || !originalPhoto} /> : <Text style={s.fine}>{cutoutHint}</Text>}
    {pressAvailable && !!photo && (askPress ? <View style={{ gap: 10 }}><Text style={s.body}>{pressDisclosure}</Text><Button label="İzin ver ve ütüle" icon="shirt-outline" onPress={() => { onPressAllowed(true); void pressPhoto(); }} disabled={busy} /><Button secondary label="Vazgeç" onPress={() => setAskPress(false)} /></View>
      : <Button label={busy ? 'Fotoğraf işleniyor…' : pressedPhoto ? 'Yeniden ütüle' : 'Ütüle'} icon="shirt-outline" onPress={() => { if (pressAllowed) void pressPhoto(); else setAskPress(true); }} disabled={busy} />)}
    {pressedPhoto && similar && <Text style={s.fine}>Fotoğraftaki ürünün aynısı net çıkmadı. Bu görsel aynı renk ve kumaşta bir benzeri.</Text>}
    {pressedPhoto && <Text style={s.fine}>Ütülenmiş görsel yapay zekâ ile hazırlanır. Küçük yazı, logo ve dikişlerde fark olabilir; orijinaliyle karşılaştır.</Text>}
    <SelectList label="Stüdyo fonu" options={['Krem', 'Taş', 'Şeffaf']} values={[backdrop]} onChange={v => setBackdrop(v[0])} />
    {photo && <Button secondary label="Fırçayla kenarları düzelt" disabled={busy} onPress={() => setBrushOpen(true)} />}
    {brushOpen && photo && <PhotoBrush image={photo} initial={brush} onClose={() => setBrushOpen(false)} onSave={next => { setBrush(next); setBrushOpen(false); }} />}
    <Text style={s.fine}>Arka plan temizleme cihazında yapılır. Sonuç uygun değilse orijinali kaydedebilirsin.</Text></View>
    {photo && <Pressable disabled={busy} onPress={() => { latest.current++; setPerson(false); setReading(''); setPhotoError(''); setPhoto(undefined); setOriginalPhoto(undefined); setCleanedPhoto(undefined); setPressedPhoto(undefined); setAskPress(false); setIsCutout(false); setBrush([]); }} accessibilityRole="button" style={s.reject}><Text style={s.meta}>Fotoğrafı kaldır</Text></Pressable>}
    {onlineAnalysisAvailable && !!photo && <View style={{ marginTop: 22 }}><SmartAdd photo={photo} disabled={busy} online={online} onOnline={onOnline} onApply={fields => {
      fill(fields);
      if (fields.fit) setFit(fields.fit);
      if (fields.styles?.length) setStyles(fields.styles);
      if (fields.occasions?.length) setOccasions(fields.occasions);
    }} /></View>}
    <Text style={s.fieldLabel}>PARÇANIN ADI</Text><TextInput accessibilityLabel="Parçanın adı" value={name} onChangeText={value => { own.current.add('name'); setName(value); }} maxLength={60} placeholder="Örn. Mavi bol kesim gömlek" placeholderTextColor={C.muted} style={s.input} />
    <SelectList label="Marka · isteğe bağlı" options={BRANDS} values={brand ? [brand] : []} custom onChange={values => { own.current.add('brand'); setBrand(values[0] ?? ''); }} />{!brand && <Text style={s.fine}>Marka: Bilinmiyor · İstersen seçebilir veya boş bırakabilirsin.</Text>}{!!brand && <Pressable accessibilityRole="button" onPress={() => setBrand('')} style={s.reject}><Text style={s.meta}>Markayı temizle</Text></Pressable>}
    <Text style={s.fieldLabel}>KATEGORİ</Text><View style={s.wrap}>{CATEGORIES.map(value => <Chip key={value} label={value} selected={category === value} onPress={() => { own.current.add('category'); setCategory(value); }} />)}</View>
    <SelectList label="Ürün türü" options={SUBTYPES[category]} values={SUBTYPES[category].includes(subtype) ? [subtype] : []} onChange={v => { own.current.add('subtype'); setSubtype(v[0]); }} />
    <SelectList label="Koleksiyon" options={['Kadın', 'Erkek', 'Unisex']} values={[collection]} onChange={v => setCollection(v[0])} />
    <SelectList label="Örtücülük" options={['Belirtilmedi', 'Örtücü', 'Açık']} values={[coverage]} onChange={v => setCoverage(v[0])} />
    <SelectList label="Sıcak tutma" options={["Bilinmiyor", "Hafif", "Orta", "Sıcak"]} values={[warmth ?? "Bilinmiyor"]} onChange={v => setWarmth(v[0] === "Bilinmiyor" ? undefined : v[0] as Garment["warmth"])} />
    <SelectList label="Mevsimler" options={["İlkbahar", "Yaz", "Sonbahar", "Kış"]} values={seasons} multiple onChange={setSeasons} />
    <SelectList label="Yağmura uygunluk" options={["Bilinmiyor", "Uygun", "Uygun değil"]} values={[rainReady === undefined ? "Bilinmiyor" : rainReady ? "Uygun" : "Uygun değil"]} onChange={v => setRainReady(v[0] === "Bilinmiyor" ? undefined : v[0] === "Uygun")} />
    <View style={s.row}><Text style={s.body}>Çamaşırda · önerilerde kullanma</Text><Switch accessibilityLabel="Çamaşırda" value={laundry} onValueChange={setLaundry} /></View>
    {category === 'Ayakkabılar' && <View style={s.panel}><Text style={s.sectionTitle}>İki açı, tek ayakkabı</Text><Text style={s.body}>Ana fotoğrafı dış yandan, ikinciyi önden çapraz ve hafif yukarıdan çek. Ayakkabının tamamı görünsün. İkinci fotoğraf isteğe bağlı.</Text><Button secondary label={secondImage ? 'İkinci açıyı değiştir' : 'İkinci açı ekle'} disabled={busy} onPress={() => pickPhoto(false, true)} />{secondImage && <><View style={s.wrap}><Chip label="Yan açı" selected={preferredAngle === 'main'} onPress={() => setPreferredAngle('main')} /><Chip label="Çapraz açı" selected={preferredAngle === 'second'} onPress={() => setPreferredAngle('second')} /></View>{cutoutAvailable && <Button secondary label="İkinci açının arka planını temizle" disabled={busy} onPress={async () => { setBusy(true); try { setSecondImage(await removeBackground(secondOriginal ?? secondImage)); setSecondCutout(true); setPreferredAngle('second'); } catch { setError('İkinci açı temizlenemedi; orijinal korundu.'); } finally { setBusy(false); } }} />}{secondCutout && <Button secondary label="İkinci açının orijinaline dön" onPress={() => { setSecondImage(secondOriginal); setSecondCutout(false); }} />}<Button secondary label="İkinci açıyı kaldır" onPress={() => { setSecondImage(undefined); setSecondOriginal(undefined); setSecondCutout(false); setPreferredAngle('main'); }} /></>}</View>}
    <Text style={s.fieldLabel}>ANA RENK · {color.name.toLocaleUpperCase('tr')}</Text><View style={s.wrap}>{COLORS.map(value => <Pressable key={value.name} accessibilityRole="button" accessibilityLabel={value.name} accessibilityState={{ selected: color.name === value.name }} onPress={() => { own.current.add('color'); setColor(value); }} style={[s.colorButton, { backgroundColor: value.hex }, color.name === value.name && { borderColor: C.coral, borderWidth: 3 }]}>{color.name === value.name && <Icon name="checkmark" size={18} color={['Siyah', 'Bordo', 'Lacivert', 'Kırmızı', 'Mor'].includes(value.name) ? C.white : C.ink} />}</Pressable>)}</View>
    <Text style={s.fieldLabel}>KESİM</Text><View style={s.wrap}>{(['Dar', 'Düz', 'Bol'] as Fit[]).map(value => <Chip key={value} label={value} selected={fit === value} onPress={() => setFit(value)} />)}</View>
    <Text style={s.fieldLabel}>HANGİ TARZLARA YAKIN?</Text><View style={s.wrap}>{STYLES.map(value => <Chip key={value} label={value} selected={styles.includes(value)} onPress={() => setStyles(toggleValue(styles, value))} />)}</View>
    <Text style={s.fieldLabel}>NERELERDE GİYERSİN?</Text><View style={s.wrap}>{OCCASIONS.map(value => <Chip key={value} label={value} selected={occasions.includes(value)} onPress={() => setOccasions(toggleValue(occasions, value))} />)}</View>
    {error ? <Text accessibilityLiveRegion="polite" style={s.error}>{error}</Text> : null}<View style={{ marginTop: 24 }}><Button label="Gardırobuma kaydet" icon="checkmark" onPress={submit} disabled={busy} /></View>{onDelete && !confirmDelete && <Button secondary label="Bu parçayı kaldır" onPress={() => setConfirmDelete(true)} />}{onDelete && confirmDelete && <View accessibilityLiveRegion="polite" style={s.panel}><Text style={s.sectionTitle}>Bu parça kaldırılsın mı?</Text><Text style={s.body}>Bu parçayı içeren kayıtlı kombinler de kaldırılacak.</Text><Button label="Kaldır" disabled={busy} onPress={onDelete} /><Button secondary label="Vazgeç" onPress={() => setConfirmDelete(false)} /></View>}<Text style={s.fine}>Algılanan bilgiler öneridir; hepsini değiştirebilirsin.</Text></>}
    </ScrollView></View></KeyboardAvoidingView></SafePage></Modal>;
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
  editorHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 8, borderBottomWidth: 1, borderColor: C.line }, photoPreview: { backgroundColor: C.panel, gap: 10, borderWidth: 1, borderColor: C.line, borderRadius: T.r(20), alignItems: 'center', padding: 18 }, fieldLabel: { fontSize: 11, letterSpacing: 1.5, color: C.green, fontWeight: '700', marginTop: 26 }, input: { marginTop: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.white, borderRadius: T.r(12), padding: 15, fontSize: 15, color: C.ink }, colorButton: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: C.hairlineStrong, alignItems: 'center', justifyContent: 'center' }, error: { color: C.warningText, fontSize: 13, marginTop: 18 }, backdrop: { flex: 1, backgroundColor: C.scrim, justifyContent: 'center', alignItems: 'center', padding: 25 }, confirm: { width: '100%', maxWidth: 400, backgroundColor: C.bg, borderRadius: T.r(22), padding: 24, gap: 12 }, toast: { position: 'absolute', bottom: 82, left: 20, right: 20, backgroundColor: C.ink, padding: 16, borderRadius: T.r(14), flexDirection: 'row', gap: 10, alignItems: 'center' }, toastText: { color: C.white, fontSize: 12, lineHeight: 19, flex: 1 },
}));
