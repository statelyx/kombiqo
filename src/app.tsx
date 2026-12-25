import type { DayPlan, Forecast } from './day-planner';
import { DayPage } from './day-page';
import { WellnessPage } from './wellness-page';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Animated, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { SafePage } from './safe-page';
import { StatusBar } from 'expo-status-bar';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import { ProfileEditor, SelectList, BRANDS } from './profile';
import { ProfilePage } from './profile-page';
import { Answers, Start, Welcome } from './welcome';
import { Chip } from './feature-ui';
import { Settings } from './settings';
import { dailyLooks, dailyOccasion, dailyOutfits } from './daily';
import { fetchWeather } from './weather-client';
import { syncWidget } from './widget';
import { onReminderOpened, requestReminderPermission, syncReminder } from './reminders';
import { OutfitComposition } from './outfit-composition';
import { SwipeCard } from './swipe-card';
import { rateOutfit } from './domain';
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
import { GarmentStage, WardrobeStage } from './wardrobe-stage';
import { C, T, applyTheme, themed } from './theme';
import { PhotoBrush } from './photo-brush';
import { SUBTYPES, markWorn } from './wardrobe-tools';
import { OutfitWorkshop } from './outfit-workshop';
import { SmartAdd } from './smart-add';

type Tab = 'wardrobe' | 'ideas' | 'saved' | 'profile' | 'day' | 'wellness' | 'settings';
type IconName = React.ComponentProps<typeof Ionicons>['name'];
const NAV: { id: Tab; label: string; icon: IconName }[] = [{ id: 'wardrobe', label: 'Gardırobum', icon: 'grid-outline' }, { id: 'ideas', label: 'Kombinler', icon: 'sparkles-outline' }, { id: 'day', label: 'Günüm', icon: 'calendar-outline' }, { id: 'wellness', label: 'Dengem', icon: 'nutrition-outline' }, { id: 'saved', label: 'Kayıtlar', icon: 'bookmark-outline' }, { id: 'profile', label: 'Profil', icon: 'person-outline' }];
function Icon({ name, size = 22, color = C.ink }: { name: IconName; size?: number; color?: string }) { return <Ionicons name={name} size={size} color={color} />; }
function Button({ label, onPress, secondary = false, icon, disabled = false }: { label: string; onPress: () => void; secondary?: boolean; icon?: IconName; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({ pressed }) => [s.button, secondary && s.secondary, { opacity: disabled ? 0.45 : pressed ? 0.75 : 1 }]}>{icon && <Icon name={icon} color={secondary ? C.ink : C.white} size={18} />}<Text style={[s.buttonText, secondary && { color: C.ink }]}>{label}</Text></Pressable>;
}
function Empty({ title, body, action, onPress, icon = 'shirt-outline' }: { title: string; body: string; action?: string; onPress?: () => void; icon?: IconName }) { return <View style={s.empty}><View style={s.emptyIcon}><Icon name={icon} size={32} color={C.green} /></View><Text style={s.sectionTitle}>{title}</Text><Text style={[s.body, { textAlign: 'center' }]}>{body}</Text>{action && onPress && <Button label={action} onPress={onPress} />}</View>; }
const GarmentCard = React.memo(function GarmentCard({ item, onSelect }: { item: Garment; onSelect: (item: Garment) => void }) {
  const motion = useRef(new Animated.Value(0)).current;
  const animate = useCallback(() => { Animated.sequence([Animated.timing(motion, { toValue: 1, duration: 130, useNativeDriver: true }), Animated.spring(motion, { toValue: 0, friction: 3, useNativeDriver: true })]).start(); }, [motion]);
  return <Pressable accessibilityRole="button" accessibilityLabel={`${item.name}, detayları aç`} onPressIn={animate} onPress={() => onSelect(item)} style={s.garmentCard}><Animated.View style={{ backgroundColor: C.tile, borderRadius: T.r(16), transform: [{ rotate: motion.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-7deg'] }) }] }}><GarmentArt item={item} size={142} hanger /></Animated.View><Text style={s.itemName} numberOfLines={1}>{item.name}</Text><Text style={s.meta}>{!onShelf(item) ? 'Stüdyo görseli yok' : item.similar ? `Benzer görsel · ${item.colorName}` : `${item.fit} kesim · ${item.colorName}`}</Text></Pressable>;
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
  const [tab, setTab] = useState<Tab>('wardrobe');
  const [settingsFrom, setSettingsFrom] = useState<Tab>('wardrobe');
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
  const [undo, setUndo] = useState<Pick<AppData, 'saved' | 'rejected' | 'feedback'> | null>(null);
  const [workshopPlan, setWorkshopPlan] = useState<DayPlan>();
  const [workshop, setWorkshop] = useState<Outfit | null>(null);
  const [pinned, setPinned] = useState<string>();
  const [forecast, setForecast] = useState<Forecast>();
  const [offset, setOffset] = useState(0);
  const scroll = useRef<ScrollView>(null);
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
  useEffect(() => ready ? onReminderOpened(() => changeTab('day')) : undefined, [ready]);
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(''), 6000); return () => clearTimeout(timer); }, [notice]);
  useEffect(() => { scroll.current?.scrollTo({ y: 0, animated: false }); }, [tab]);
  const today = useMemo(() => dailyOutfits(data, new Date(), forecast, 1)[0], [data, forecast]);
  const look = useMemo(() => dailyLooks(data, new Date(), forecast, 1)[0].look, [data, forecast]);
  const matches = useMemo(() => recommend(data.items, tastes(data), occasion, data.saved, [...data.rejected, ...data.saved.map(entry => entry.id)], data.feedback, data.profile?.brands, { pinned, profile: data.profile }), [data, occasion, pinned]);
  // The outfit shown by the widget comes first, so tapping the widget leads to it.
  const ideas = useMemo(() => today && !pinned && occasion === dailyOccasion(data) ? [today.outfit, ...matches.filter(entry => entry.id !== today.outfit.id)] : matches, [today, matches, pinned, occasion, data]);
  const visibleIdeas = ideas.length ? [...ideas.slice(offset % ideas.length), ...ideas.slice(0, offset % ideas.length)].slice(0, 3) : [];
  // A single pass over the wardrobe, grouped by category, replaces per-rail rescans.
  const rails = useMemo(() => {
    const needle = query.toLocaleLowerCase('tr');
    const groups = new Map<Category, Garment[]>();
    for (const item of data.items) {
      if (filter !== 'Tümü' && item.category !== filter) continue;
      if (needle && !`${item.name} ${item.colorName}`.toLocaleLowerCase('tr').includes(needle)) continue;
      groups.set(item.category, [...(groups.get(item.category) ?? []), item]);
    }
    return { groups, total: [...groups.values()].reduce((sum, list) => sum + list.length, 0), line: CATEGORIES.flatMap(category => groups.get(category) ?? []).filter(onShelf) };
  }, [data.items, filter, query]);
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
  const openEditor = useCallback((item: Garment) => setEditor(item), []);
  function openSettings() { if (tab !== 'settings') setSettingsFrom(tab); changeTab('settings'); }
  function changeTab(next: Tab) { setTab(next); setOffset(0); setUndo(null); }
  function vote(outfit: Outfit, liked: boolean) {
    setUndo({ saved: data.saved, rejected: data.rejected, feedback: data.feedback });
    setData(previous => rateOutfit(previous, outfit, liked));
    setOffset(0);
  }
  function saveOutfit(outfit: Outfit) {
    const exists = data.saved.some(entry => entry.id === outfit.id);
    setData(previous => ({ ...previous, saved: exists ? previous.saved.filter(entry => entry.id !== outfit.id) : [outfit, ...previous.saved], feedback: (previous.feedback ?? []).filter(entry => entry.id !== outfit.id) }));
    setNotice(exists ? 'Kombin kaydedilenlerden çıkarıldı.' : 'Kombin kaydedildi. Tercihlerin sonraki önerilere yansıyacak.');
  }
  async function changeReminder(reminderHour?: number) {
    if (reminderHour !== undefined && !await requestReminderPermission().catch(() => false)) { setNotice('Bildirim izni verilmedi. Telefonunun Ayarlar bölümünden izin verebilirsin.'); return; }
    setData(previous => ({ ...previous, reminderHour }));
  }
  function finishWelcome({ name, collections, fits, occasions, city }: Answers, start?: Start) {
    const first = !data.profile;
    setData(previous => ({ ...previous,
      profile: { gender: 'Belirtmek istemiyorum', brands: [], ...previous.profile, name, collections, occasions },
      preferences: { ...previous.preferences, fits: fits.length ? fits : previous.preferences.fits, styles: first && previous.design ? [previous.design] : previous.preferences.styles },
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
      setData(emptyData()); changeTab('wardrobe');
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
        setData(restored); setUndo(null); setOffset(0); setPinned(undefined);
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
  return <SafeAreaView style={s.safe} edges={['top', 'left', 'right', 'bottom']}><StatusBar style={theme.dark ? 'light' : 'dark'} /><View style={s.app}>
    <View style={s.header}><Pressable onPress={() => changeTab('wardrobe')} accessibilityRole="button" accessibilityLabel="Kombiqo, gardıroba dön"><Text style={s.brand}>kombiqo<Text style={{ color: C.coral }}>.</Text></Text></Pressable><View style={s.headerRight}><View style={s.localBadge}><View style={s.dot} /><Text style={s.localText}>SANA ÖZEL</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Ayarları aç" onPress={openSettings} hitSlop={6} style={s.avatar}><Icon name="settings-outline" size={18} color={C.green} /></Pressable></View></View>
    {loadWarning ? <View style={s.saveError}><Text accessibilityLiveRegion="assertive" style={s.error}>{loadWarning}</Text><Button secondary label="Anladım" onPress={() => setLoadWarning('')} /></View> : null}
    {saveError && <View style={s.saveError}><Text accessibilityLiveRegion="assertive" style={s.error}>Değişiklikler cihazına kaydedilemedi. Boş alanı kontrol et ve uygulamayı kapatmadan yeniden dene.</Text><Button secondary label="Kaydetmeyi yeniden dene" onPress={() => setSaveAttempt(value => value + 1)} /></View>}
    <ScrollView ref={scroll} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      {tab === 'wardrobe' && <>
        <View style={s.headingRow}><View style={{ flex: 1 }}><Text style={s.eyebrow}>AZ PARÇA. DAHA ÇOK OLASILIK.</Text><Text style={s.title}>Senin gardırobun.</Text><Text style={s.body}>{data.items.length ? `${data.items.length} parça, keşfedilecek yeni eşleşmeler.` : 'İyi kombinler, elindekilerle başlar.'}</Text></View><Pressable onPress={() => setEditor('new')} accessibilityRole="button" accessibilityLabel="Yeni kıyafet ekle" style={s.addButton}><Icon name="add" color={C.white} size={26} /></Pressable></View>
        {!data.onboarded && <View style={s.welcome}><View style={s.row}><Icon name="sunny-outline" color={C.coral} /><Text style={s.cardLabel}>TANIŞALIM MI?</Text></View><Text style={s.welcomeTitle}>{'Yeni kıyafet değil,\nyeni bir bakış.'}</Text><Text style={s.body}>Dolabındaki parçaları bir araya getir. Tarzını keşfet, sana uyan kombinleri sakla.</Text><View style={s.welcomeArt}>{(['Üstler', 'Altlar', 'Ayakkabılar'] as const).map(category => DEMO_ITEMS.find(item => item.category === category)!).map(item => <GarmentArt key={item.id} item={item} size={92} tile={theme.dark ? C.tile : undefined} />)}</View><Button label="İlk kıyafetimi ekle" icon="add" onPress={() => setEditor('new')} /><Button secondary label="Örnek gardıropla keşfet" onPress={() => setData(previous => ({ ...previous, items: [...DEMO_ITEMS], onboarded: true }))} /><Text style={s.fine}>Fotoğrafların ve tercihlerin bu cihazda saklanır.</Text></View>}
        {data.onboarded && <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>{(['Tümü', ...CATEGORIES] as const).map(category => <Chip key={category} label={category} selected={filter === category} onPress={() => setFilter(category)} />)}</ScrollView>
          {!rails.total && <Empty title={query ? 'Bu parça görünmüyor' : 'Burada henüz bir parça yok'} body={query ? 'Başka bir isim veya renk ile aramayı dene.' : 'Fotoğrafını ekle, gardırobunda yerini alsın.'} action="Kıyafet ekle" onPress={() => setEditor('new')} />}
          {(!!studio || plain.length > 0) && <View accessibilityLiveRegion="polite" style={s.studioRow}>{studio ? <ActivityIndicator color={C.coral} /> : <Icon name="camera-outline" size={19} color={C.green} />}<Text style={[s.meta, { flex: 1 }]}>{studio || `${plain.length} parçanın stüdyo görseli yok. Bu yüzden askıda değil, listede duruyor.`}</Text>{!studio && pressAvailable && <Pressable accessibilityRole="button" onPress={() => askStudio(plain)} style={s.viewSwitch}><Text style={s.viewSwitchText}>Hazırla</Text></Pressable>}</View>}
          {rack && rails.line.length > 0 && <><View style={{ marginTop: 6 }}><WardrobeStage items={rails.line} stage={theme.stage} paused={!!held || !!editor || !data.profile} onOpen={setHeld} onFail={() => setStageFailed(true)} /></View><View style={s.sectionRow}><Text style={[s.meta, { flex: 1 }]}>Kaydırarak gez, dokunup eline al.</Text><Pressable accessibilityRole="button" onPress={() => { setListed(true); setQuery(''); }} style={s.viewSwitch}><Icon name="search-outline" size={16} color={C.green} /><Text style={s.viewSwitchText}>Ara ve listele</Text></Pressable></View></>}
          {demo && <View style={s.demoBanner}><Icon name="information-circle-outline" size={16} color={C.green} /><Text style={s.demoText}>Örnek parçalar gösteriliyor. Kendi kıyafetlerini ekleyebilirsin.</Text></View>}
          <View style={{ height: 20 }} />
          <Pressable accessibilityRole="button" onPress={() => changeTab('ideas')} style={s.inspiration}><View style={{ flex: 1 }}><Text style={[s.eyebrow, { color: C.coral }]}>BUGÜN NE GİYSEM?</Text><Text style={s.inspirationTitle}>{today?.weather ? today.weather.label : 'Dolabında yeni bir fikir var.'}</Text><Text style={s.meta}>{look.length ? look.map(row => row.text).join(' + ') : 'Kendi parçalarınla kombinlerini keşfet'}</Text></View><View style={s.roundArrow}><Icon name="arrow-forward" color={C.coral} /></View></Pressable>
          {data.weatherCity === undefined && <View style={{ marginTop: -11, marginBottom: 23 }}><Button secondary label="Havaya göre önermek için şehrini seç" icon="partly-sunny-outline" onPress={openSettings} /></View>}
          {!rack && <>
            <View style={s.search}><Icon name="search-outline" size={18} color={C.muted} /><TextInput value={query} onChangeText={setQuery} placeholder="Gardırobunda ara" placeholderTextColor={C.muted} style={s.searchInput} accessibilityLabel="Gardırobunda ara" />{query.length > 0 && <Pressable onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel="Aramayı temizle"><Icon name="close-circle" size={18} color={C.muted} /></Pressable>}</View>
            {!stageFailed && rails.line.length > 0 && <View style={{ alignItems: 'flex-end' }}><Pressable accessibilityRole="button" onPress={() => { setListed(false); setQuery(''); }} style={s.viewSwitch}><Icon name="shirt-outline" size={16} color={C.green} /><Text style={s.viewSwitchText}>Askıya dön</Text></Pressable></View>}
            {CATEGORIES.map(category => { const rail = rails.groups.get(category); return rail?.length ? <View key={category} style={s.railSection}><View style={s.sectionRow}><Text style={s.sectionTitle}>{category}</Text><Text style={s.count}>{rail.length} parça</Text></View><View style={s.railLine} /><FlatList horizontal data={rail} keyExtractor={item => item.id} renderItem={({ item }) => <GarmentCard item={item} onSelect={openEditor} />} showsHorizontalScrollIndicator={false} contentContainerStyle={s.rail} initialNumToRender={6} /></View> : null; })}
          </>}
          <View style={s.footerNote}><Icon name="leaf-outline" color={C.green} size={17} /><Text style={s.meta}>En iyi başlangıç, zaten sahip oldukların.</Text></View>
        </>}
      </>}
      {tab === 'ideas' && <>
        <SelectList label="Bu parçayla kombin yap" options={['Serbest', ...data.items.filter(item => !item.laundry).map(item => `${item.name} · ${item.id}`)]} values={[pinned ? `${data.items.find(item => item.id === pinned)?.name} · ${pinned}` : 'Serbest']} onChange={v => { setPinned(v[0] === 'Serbest' ? undefined : v[0].split(' · ').pop()); setOffset(0); }} />
        <Text style={[s.eyebrow, { marginTop: 28 }]}>BİRAZ İLHAM, TAMAMEN SEN.</Text><Text style={s.title}>Bugünün olasılıkları.</Text><Text style={s.body}>Sağa kaydır, kaydet. Sola kaydır, geç. Beğenilerin sonraki eşleşmeleri şekillendirsin.</Text>
        <View style={[s.wrap, { marginTop: 24 }]}>{OCCASIONS.map(value => <Chip key={value} label={value} selected={occasion === value} onPress={() => { setOccasion(value); setOffset(0); }} />)}</View>
        <View style={s.sectionRow}><Text style={s.meta}>{ideas.length} eşleşme · {tastes(data).styles.join(' / ')}</Text><Pressable accessibilityRole="button" accessibilityLabel="Farklı kombinler göster" onPress={() => setOffset(value => value + 1)}><Icon name="shuffle-outline" color={C.coral} /></Pressable></View>
        {!visibleIdeas.length && <Empty title={data.rejected.length ? 'Yeni bir başlangıç yapalım' : data.saved.length ? 'Bu tur tamamlandı' : 'Birkaç parça daha lazım'} body={`${occasion} için işaretlenmiş bir üst, bir alt (veya elbise) ve ayakkabı ekle. Kıyafetlerin kullanım alanlarını da düzenleyebilirsin.`} action={data.rejected.length ? 'Gizlenen önerileri geri getir' : 'Gardırobuma git'} onPress={() => data.rejected.length ? setData(previous => ({ ...previous, rejected: [] })) : changeTab('wardrobe')} icon="sparkles-outline" />}
        {visibleIdeas[0] && <SwipeCard key={visibleIdeas[0].id} onRate={liked => vote(visibleIdeas[0], liked)}><OutfitCard outfit={visibleIdeas[0]} items={data.items} index={0} saved={false} onOpen={() => setWorkshop(visibleIdeas[0])} onSave={() => vote(visibleIdeas[0], true)} /></SwipeCard>}
        {undo && <Button secondary label="Son kaydırmayı geri al" icon="arrow-undo-outline" onPress={() => { setData(previous => ({ ...previous, ...undo })); setUndo(null); setOffset(0); }} />}
        {data.feedback?.length && data.feedback[data.feedback.length - 1].liked === false ? <SelectList label="Son öneriyi neden geçtin? · isteğe bağlı" options={['Tarz', 'Renk', 'Kesim', 'Fazla açık', 'Fazla kapalı', 'Fazla resmi']} values={data.feedback[data.feedback.length - 1].reason ? [data.feedback[data.feedback.length - 1].reason!] : []} onChange={values => setData(previous => ({ ...previous, feedback: previous.feedback?.map((vote, index, all) => index === all.length - 1 ? { ...vote, reason: values[0] } : vote) }))} /> : null}
        <Text style={[s.fine, { marginTop: 22 }]}>Kombinler renk, kesim ve tercihlerine göre cihazında hazırlanır.</Text>
      </>}
      {tab === 'saved' && <>
        <Text style={s.eyebrow}>TEKRAR GİYMEYE DEĞER.</Text><Text style={s.title}>İyi fikirlerin burada.</Text><Text style={s.body}>{data.saved.length} kayıtlı kombin · Bir sonraki güne hazır.</Text>
        {!data.saved.length ? <Empty title="İlk favorin seni bekliyor" body="Beğendiğin kombindeki yer imi simgesine dokun. Sonra burada kolayca bul." action="Kombinleri keşfet" onPress={() => changeTab('ideas')} icon="bookmark-outline" /> : data.saved.map((outfit, index) => <OutfitCard key={outfit.id} outfit={outfit} items={data.items} index={index} saved onOpen={() => setWorkshop(outfit)} onSave={() => saveOutfit(outfit)} />)}
      </>}
      {tab === 'day' && <DayPage data={data} onChange={setData} onOpen={(outfit, plan) => { setWorkshopPlan(plan); setWorkshop(outfit); }} />}
      {tab === 'wellness' && <WellnessPage value={data.wellness} age={data.profile?.age} onChange={change => setData(previous => ({ ...previous, wellness: change(previous.wellness) }))} onConfirm={setConfirm} onNotice={setNotice} onSportOutfit={() => { setOccasion('Spor'); setPinned(undefined); changeTab('ideas'); }} />}
      {tab === 'profile' && <ProfilePage data={data} stage={theme.stage} onChange={setData} onEdit={() => setEditProfile(true)} onAgain={() => setAgain(true)} onWellness={() => changeTab('wellness')} onSettings={openSettings} onSaved={() => changeTab('saved')} onSelect={item => { setPinned(item.id); changeTab('ideas'); }} onOpen={setWorkshop} onResetLearned={() => { setData(previous => ({ ...previous, feedback: [] })); setUndo(null); setNotice('Öğrenilen beğeniler sıfırlandı.'); }} />}
      {tab === 'settings' && <Settings press={!!data.onlinePress} onPress={onlinePress => setData(previous => ({ ...previous, onlinePress }))} city={data.weatherCity} onCity={weatherCity => setData(previous => ({ ...previous, weatherCity }))} online={!!data.onlineAnalysis} onOnline={onlineAnalysis => setData(previous => ({ ...previous, onlineAnalysis }))} reminderHour={data.reminderHour} onReminder={changeReminder} filesAvailable={backupFilesAvailable} hasDemo={demo} hiddenCount={data.rejected.length} onBack={() => changeTab(settingsFrom)} onProfile={() => setEditProfile(true)} onNotice={setNotice}
        onExport={exportBackup} onRestoreFile={restoreFromFile} onCopy={copyBackup} onRestoreClipboard={restoreFromClipboard}
        onRestoreHidden={() => { setData(previous => ({ ...previous, rejected: [] })); setNotice('Gizlenen öneriler geri getirildi.'); }}
        onRemoveDemo={() => setConfirm({ title: 'Örnek gardırop kaldırılsın mı?', label: 'Kaldır', body: 'Kendi eklediğin parçalar kalacak. Örnek parçaları içeren kayıtlı kombinler de kaldırılacak.', action: () => setData(previous => previous.items.filter(item => item.demo).reduce((next, item) => removeItem(next, item.id), previous)) })}
        onDeleteAll={() => setConfirm({ title: 'Tüm verilerin silinsin mi?', label: 'Kalıcı olarak sil', body: 'Kıyafetlerin, fotoğrafların, kombinlerin, planların, profilin ve beslenme kayıtların bu cihazdan silinecek. Paylaştığın yedek dosyaları etkilenmez. Bu işlem geri alınamaz.', action: deleteEverything })} />}
    </ScrollView>
    {notice ? <Pressable onPress={() => setNotice('')} accessibilityRole="button" accessibilityLabel="Bildirimi kapat" style={s.toast}><Text accessibilityLiveRegion="polite" style={s.toastText}>{notice}</Text><Icon name="close" color={C.white} size={18} /></Pressable> : null}
    <View style={s.nav}>{NAV.map(entry => <Pressable key={entry.id} onPress={() => changeTab(entry.id)} accessibilityRole="tab" accessibilityState={{ selected: tab === entry.id }} style={s.navItem}><View style={[s.navIcon, tab === entry.id && s.navIconActive]}><Icon name={entry.icon} color={tab === entry.id ? C.coral : C.muted} size={22} /></View><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.8} style={[s.navText, tab === entry.id && { color: C.coral }]}>{entry.label}</Text></Pressable>)}</View>
  </View>
  {(!data.profile || again) && <Welcome data={data} stage={theme.stage} again={again} restoreError={restoreError} onDesign={design => setData(previous => ({ ...previous, design }))} onFinish={finishWelcome} onClose={() => setAgain(false)} onRestore={backupFilesAvailable ? restoreFirst : undefined} />}
  {data.profile && editProfile && <ProfileEditor profile={data.profile} onSave={values => { setData(previous => ({ ...previous, profile: { brands: [], ...previous.profile, ...values } })); setEditProfile(false); }} onClose={() => setEditProfile(false)} />}
  {workshop && <OutfitWorkshop outfit={workshop} data={data} onClose={() => { setWorkshop(null); setWorkshopPlan(undefined); }} onSave={outfit => { setData(previous => ({ ...previous, saved: [outfit, ...previous.saved.filter(entry => entry.id !== outfit.id)], plans: workshopPlan ? [...(previous.plans ?? []).filter(p => p.id !== workshopPlan.id), { ...workshopPlan, title: workshopPlan.title.trim() || 'Günün planı', outfit }].slice(-100) : previous.plans, rejected: previous.rejected.filter(id => id !== outfit.id) })); setNotice(workshopPlan ? 'Kombin gün planına ve kayıtlara eklendi.' : 'Kombin kaydedildi.'); setWorkshop(null); setWorkshopPlan(undefined); }} onWear={outfit => { setData(previous => markWorn(previous, outfit)); setNotice('Bugün giydiklerin kaydedildi.'); }} />}
  {held && <GarmentStage item={held} items={rails.line} stage={theme.stage} onClose={() => setHeld(null)} onEdit={item => { setHeld(null); setTimeout(() => setEditor(item), 400); }} onCombine={item => { setHeld(null); setPinned(item.id); changeTab('ideas'); }} />}
  {editor && <GarmentEditor online={!!data.onlineAnalysis} onOnline={onlineAnalysis => setData(previous => ({ ...previous, onlineAnalysis }))} pressAllowed={!!data.onlinePress} onPressAllowed={onlinePress => setData(previous => ({ ...previous, onlinePress }))} item={editor === 'new' ? undefined : editor} onClose={() => setEditor(null)} onSave={item => { const known = data.items.find(entry => entry.id === item.id); setData(previous => saveItem(previous, item)); setEditor(null); setNotice(!known ? 'Parçan gardıroba eklendi.' : known.category !== item.category ? 'Parçan güncellendi. Kategorisi değiştiği için eski kombinlerinden çıkarıldı.' : 'Parçan güncellendi.'); if (!known && !onShelf(item)) setTimeout(() => askStudio([item]), 500); }} onSaveAll={items => { setData(previous => items.reduce(saveItem, previous)); setEditor(null); setNotice(items.length > 1 ? `${items.length} parça gardırobuna eklendi.` : 'Parçan gardıroba eklendi.'); setTimeout(() => askStudio(items), 500); }} onDelete={editor === 'new' ? undefined : () => { setData(previous => removeItem(previous, editor.id)); setEditor(null); setNotice('Parçan kaldırıldı.'); }} />}
  <Modal visible={!!confirm} transparent animationType="fade" onRequestClose={() => setConfirm(null)}><View style={s.backdrop}><View style={s.confirm}><Text style={s.sectionTitle}>{confirm?.title}</Text><Text style={s.body}>{confirm?.body}</Text><Button label={confirm?.label ?? ''} onPress={() => { confirm?.action(); setConfirm(null); }} /><Button secondary label="Vazgeç" onPress={() => setConfirm(null)} /></View></View></Modal>
  {working ? <View style={[StyleSheet.absoluteFill, s.backdrop]}><View accessibilityViewIsModal accessibilityLiveRegion="polite" style={s.confirm}><ActivityIndicator color={C.coral} /><Text style={[s.body, { textAlign: 'center' }]}>{working} Uygulamayı kapatma.</Text></View></View> : null}
  </SafeAreaView>;
}

function OutfitCard({ outfit, items, index, saved, onSave, onReject, onOpen }: { outfit: Outfit; items: Garment[]; index: number; saved: boolean; onSave: () => void; onReject?: () => void; onOpen?: () => void }) {
  const parts = outfit.itemIds.map(id => items.find(item => item.id === id)).filter((item): item is Garment => !!item);
  return <View style={s.outfitCard}><View style={s.sectionRow}><Text style={s.eyebrow}>EŞLEŞME {String(index + 1).padStart(2, '0')} · {outfit.occasion.toLocaleUpperCase('tr')}</Text><Pressable accessibilityRole="button" accessibilityLabel={saved ? 'Kombini kayıtlardan çıkar' : 'Kombini kaydet'} onPress={onSave} style={s.iconButton}><Icon name={saved ? 'bookmark' : 'bookmark-outline'} color={C.coral} /></Pressable></View><OutfitComposition parts={parts} />{onOpen && <Button secondary label="Kombin panosunu aç" onPress={onOpen} />}<View style={s.palette}>{parts.map(item => <View key={item.id} style={[s.paletteDot, { backgroundColor: item.color }]} />)}</View><Text style={s.outfitTitle}>{outfit.title}</Text><Text style={s.body}>{outfit.reason}</Text><Text style={s.outfitParts}>{parts.map(item => item.name).join(' + ')}</Text>{onReject && <Pressable accessibilityRole="button" onPress={onReject} style={s.reject}><Text style={s.meta}>Bu eşleşme bana göre değil</Text><Icon name="close-outline" size={17} color={C.muted} /></Pressable>}</View>;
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
  header: { paddingHorizontal: 24, paddingVertical: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: C.line }, brand: { fontSize: 31, fontWeight: '800', letterSpacing: -1.5, color: C.ink }, headerRight: { flexDirection: 'row', alignItems: 'center', gap: 14 }, localBadge: { flexDirection: 'row', alignItems: 'center', gap: 6 }, dot: { width: 5, height: 5, backgroundColor: C.green, borderRadius: 3 }, localText: { fontSize: 11, letterSpacing: 1.2, color: C.green, fontWeight: '700' }, avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 24, paddingBottom: 34 }, headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 24 }, eyebrow: { color: C.green, fontSize: 11, letterSpacing: 1.7, fontWeight: '700', marginBottom: 9 }, title: { ...T.title(32), color: C.ink, marginBottom: 8 }, body: { color: C.muted, fontSize: 14, lineHeight: 22 }, meta: { fontSize: 12, color: C.muted, lineHeight: 18 }, fine: { fontSize: 12, lineHeight: 18, color: C.muted, marginTop: 12 },
  addButton: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.coral, justifyContent: 'center', alignItems: 'center' }, row: { flexDirection: 'row', alignItems: 'center', gap: 12 }, button: { minHeight: 49, paddingHorizontal: 18, paddingVertical: 13, borderRadius: T.r(15), backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 9, marginTop: 10 }, secondary: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.line }, buttonText: { color: C.white, fontSize: 14, fontWeight: '600' },
  welcome: { backgroundColor: C.warmPanel, borderRadius: T.r(25), padding: 23, marginBottom: 20 }, cardLabel: { fontSize: 11, letterSpacing: 1.5, color: C.coral, fontWeight: '700' }, welcomeTitle: { ...T.title(38), color: C.ink, marginTop: 22, marginBottom: 14 }, welcomeArt: { flexDirection: 'row', justifyContent: 'center', marginVertical: 12 }, inspiration: { flexDirection: 'row', gap: 14, alignItems: 'center', backgroundColor: C.accentPanel, padding: 19, borderRadius: T.r(18), marginBottom: 23 }, inspirationTitle: { color: C.ink, ...T.title(22), marginBottom: 5 }, roundArrow: { width: 36, height: 36, backgroundColor: C.softPanel, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  search: { flexDirection: 'row', gap: 9, alignItems: 'center', borderBottomWidth: 1, borderColor: C.line, paddingBottom: 12, marginBottom: 17 }, searchInput: { flex: 1, fontSize: 14, color: C.ink, paddingVertical: 5 }, chips: { flexDirection: 'row', gap: 8, paddingBottom: 8 }, wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  studioRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.panel, borderRadius: T.r(14), paddingHorizontal: 14, paddingVertical: 8, marginTop: 10 },
  viewSwitch: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 }, viewSwitchText: { color: C.green, fontSize: 13, fontWeight: '600' },
  demoBanner: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 14 }, demoText: { flex: 1, color: C.green, fontSize: 11, lineHeight: 16 }, railSection: { marginTop: 28 }, sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginVertical: 12 }, sectionTitle: { color: C.ink, fontSize: 18, fontWeight: '600', lineHeight: 25 }, count: { fontSize: 12, color: C.muted }, railLine: { height: 1, backgroundColor: C.rail, position: 'absolute', top: 65, left: 0, right: 0 }, rail: { gap: 8, paddingTop: 2, paddingBottom: 7 }, garmentCard: { width: 154, alignItems: 'center' }, itemName: { width: '100%', fontSize: 12, fontWeight: '500', color: C.ink, marginTop: 9, textAlign: 'center' }, footerNote: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 35 },
  nav: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 4, paddingTop: 9, paddingBottom: 9, borderTopWidth: 1, borderColor: C.line, backgroundColor: C.bg }, navItem: { flex: 1, alignItems: 'center', gap: 4, minHeight: 53 }, navIcon: { paddingHorizontal: 13, paddingVertical: 5, borderRadius: T.r(16) }, navIconActive: { backgroundColor: C.navActive }, navText: { fontSize: 10, color: C.muted, fontWeight: '500' },
  empty: { alignItems: 'center', paddingVertical: 38, paddingHorizontal: 10, gap: 12 }, emptyIcon: { width: 70, height: 70, borderRadius: 35, backgroundColor: C.pale, justifyContent: 'center', alignItems: 'center', marginBottom: 6 }, panel: { backgroundColor: C.panel, borderRadius: T.r(18), padding: 20, marginTop: 22, gap: 8 }, outfitCard: { borderRadius: T.r(23), padding: 20, backgroundColor: C.cardPanel, marginTop: 20 }, outfitArt: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', minHeight: 160, paddingVertical: 12 }, palette: { flexDirection: 'row', gap: 5, marginBottom: 14 }, paletteDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 1, borderColor: C.hairline }, outfitTitle: { ...T.title(28), color: C.ink, marginBottom: 9 }, outfitParts: { fontSize: 12, lineHeight: 19, color: C.green, marginTop: 15 }, reject: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 7, paddingVertical: 14, marginTop: 7 }, iconButton: { padding: 10, minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  editorHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 8, borderBottomWidth: 1, borderColor: C.line }, photoPreview: { backgroundColor: C.panel, gap: 10, borderWidth: 1, borderColor: C.line, borderRadius: T.r(20), alignItems: 'center', padding: 18 }, fieldLabel: { fontSize: 11, letterSpacing: 1.5, color: C.green, fontWeight: '700', marginTop: 26 }, input: { marginTop: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.white, borderRadius: T.r(12), padding: 15, fontSize: 15, color: C.ink }, colorButton: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: C.hairlineStrong, alignItems: 'center', justifyContent: 'center' }, error: { color: C.warningText, fontSize: 13, marginTop: 18 }, backdrop: { flex: 1, backgroundColor: C.scrim, justifyContent: 'center', alignItems: 'center', padding: 25 }, confirm: { width: '100%', maxWidth: 400, backgroundColor: C.bg, borderRadius: T.r(22), padding: 24, gap: 12 }, toast: { position: 'absolute', bottom: 82, left: 20, right: 20, backgroundColor: C.ink, padding: 16, borderRadius: T.r(14), flexDirection: 'row', gap: 10, alignItems: 'center' }, toastText: { color: C.white, fontSize: 12, lineHeight: 19, flex: 1 },
}));
