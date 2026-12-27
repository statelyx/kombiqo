import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Switch, TextInput } from './controls';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { analyzePhoto, onlineAnalysisAvailable } from './analysis';
import { Analysis, fromEvidence, nameFor, PLAIN } from './analysis-domain';
import { BRANDS } from './brands';
import { cutIn } from './buy-advice';
import { cutoutAvailable, cutoutHint, pressAvailable, productPicture, readOutfit, removeBackground } from './cutout';
import { OutfitPiece, Part, partOf, plainMessage } from './cutout-domain';
import { CATEGORIES, Category, COLORS, Fit, Garment, OCCASIONS, Occasion, STYLES, Style } from './domain';
import { Chip } from './feature-ui';
import { GarmentArt } from './garment-art';
import { FABRICS, usualFabric, usualWeather } from './fabrics';
import { habits } from './habits';
import { LinkPage } from './link-page';
import { linkAvailable } from './link-view';
import { localEvidence } from './local-analysis';
import { OutfitPick } from './outfit-pick';
import { Big, IconName, RoundButton, s as p } from './page-ui';
import { Pasted, PasteButton, UNREAD } from './paste-button';
import { PhotoBrush } from './photo-brush';
import { readImage } from './photo-input';
import { persistPhoto } from './photos';
import { pressDisclosure, PressError } from './press-domain';
import type { Found } from './product-finder';
import { findLink, Product, withColour } from './product-link';
import { SelectList } from './profile';
import { SafePage } from './safe-page';
import { SmartAdd } from './smart-add';
import { ironed, ironedHere, pressPiece, stuck, studioDay } from './studio';
import { C, T, themed } from './theme';
import { SUBTYPES } from './wardrobe-tools';

type Props = { item?: Garment; online: boolean; onOnline: (allowed: boolean) => void; pressAllowed: boolean; onPressAllowed: (allowed: boolean) => void; onClose: () => void; onSave: (item: Garment) => void; onSaveAll: (items: Garment[]) => void; onDelete?: () => void; /** Opened to iron the piece. */ iron?: boolean };
/** What a new photo still needs. `iron`: leave to use the studio for ironing. `kind`: the phone could not tell what it is. `poor`: no good picture can be made of it. `later`: nothing is wrong with the photo, the studio could not be used now. */
type Need = '' | 'kind' | 'allow' | 'iron' | 'poor' | 'later';

/** Adds or changes a piece. A photo is read and turned into a product picture by itself; the person looks once and saves. */
export function GarmentEditor({ item, online, onOnline, pressAllowed, onPressAllowed, onClose, onSave, onSaveAll, onDelete, iron }: Props) {
  const [name, setName] = useState(item?.name ?? ''), [category, setCategory] = useState<Category>(item?.category ?? 'Üstler'), [subtype, setSubtype] = useState(item?.subtype ?? '');
  const [color, setColor] = useState(item ? { name: item.colorName, hex: item.color } : COLORS[0]), [brand, setBrand] = useState(item?.brand ?? ''), [fit, setFit] = useState<Fit>(item?.fit ?? 'Düz');
  const [styles, setStyles] = useState<Style[]>(item?.styles ?? ['Minimal']), [occasions, setOccasions] = useState<Occasion[]>(item?.occasions ?? ['Günlük']);
  const [collection, setCollection] = useState(item?.collection ?? 'Unisex'), [coverage, setCoverage] = useState(item?.coverage ?? 'Belirtilmedi'), [backdrop, setBackdrop] = useState(item?.backdrop ?? 'Krem');
  const [warmth, setWarmth] = useState<Garment['warmth']>(item?.warmth), [seasons, setSeasons] = useState(item?.seasons ?? []), [rainReady, setRainReady] = useState(item?.rainReady), [laundry, setLaundry] = useState(item?.laundry ?? false), [fabric, setFabric] = useState(item?.fabric ?? '');
  // The photo as it was added, cut out on the phone, and as a product picture. `photo` is the one of them that is shown.
  const [original, setOriginal] = useState(item?.originalImage ?? item?.image), [cut, setCut] = useState(item?.cutout && !item.studio ? item.image : undefined), [made, setMade] = useState(item?.studio ? item.image : undefined);
  const [photo, setPhoto] = useState(item?.image), [similar, setSimilar] = useState(!!item?.similar), [brush, setBrush] = useState(item?.brush ?? []);
  const [second, setSecond] = useState({ image: item?.secondImage, original: item?.secondOriginal, cutout: item?.secondCutout ?? false, angle: item?.preferredAngle ?? 'main' as 'main' | 'second' });
  const [person, setPerson] = useState(!!item?.worn), [told, setTold] = useState(false), [part, setPart] = useState<Part>('auto'), [outfit, setOutfit] = useState<OutfitPiece[]>([]);
  const [stage, setStage] = useState(''), [need, setNeed] = useState<Need>(item && stuck([item]).length ? 'poor' : ''), [failed, setFailed] = useState(false), [note, setNote] = useState(''), [error, setError] = useState('');
  // The picture before and after it was ironed on request, to choose between.
  const [pressed, setPressed] = useState<{ before: string; similar: boolean; /** Ironed on the phone, and drawn by the studio. */ here?: string; drawn?: string }>();
  const [details, setDetails] = useState(false), [link, setLink] = useState<string | true>(), [brushOpen, setBrushOpen] = useState(false), [confirmDelete, setConfirmDelete] = useState(false);
  const busy = !!stage, isNew = original !== (item?.originalImage ?? item?.image);
  // Answers the person gave themselves are never overwritten by what the phone reads.
  const own = useRef(new Set<string>(item ? ['name', 'category', 'color', 'subtype', 'brand', 'styles', 'occasions', 'fit', 'fabric', 'weather'] : []));
  // What the name is made of, so that it follows when the person corrects the colour or the kind.
  const called = useRef<{ shade?: string; noun?: string }>({});
  const latest = useRef(0), asking = useRef<AbortController>(undefined), fromShop = useRef(!!item?.shop), now = useRef({ category, subtype, color: color.name, person }), scroll = useRef<ScrollView>(null);
  now.current = { category, subtype, color: color.name, person };
  useEffect(() => () => { latest.current++; asking.current?.abort(); }, []);

  function fill(fields: Analysis) {
    if (fields.category && !own.current.has('category')) { setCategory(fields.category); if (!own.current.has('subtype')) setSubtype(fields.subtype ?? ''); }
    const seen = COLORS.find(entry => entry.name === fields.colorName);
    if (seen && !own.current.has('color')) setColor(seen);
    if (fields.brand && !own.current.has('brand')) setBrand(fields.brand);
    if (fields.name && !own.current.has('name')) setName(fields.name);
    if (fields.fit && !own.current.has('fit')) setFit(fields.fit);
    called.current = { shade: fields.shade ?? fields.colorName, noun: fields.noun };
    if (fields.category) { const usual = habits(fields.subtype); if (!own.current.has('styles')) setStyles(usual.styles); if (!own.current.has('occasions')) setOccasions(usual.occasions); }
    if (!own.current.has('fabric')) setFabric(previous => fields.fabric ?? usualFabric(fields.subtype) ?? previous);
    if (fields.category && !own.current.has('weather')) { const usual = usualWeather(fields.subtype); setWarmth(usual.warmth); setSeasons(usual.seasons ?? []); }
  }
  /** Once the person has allowed it, the cut and style are read online while they look at the result. Only the garment itself is sent. */
  async function inspect(picture: string, late: () => boolean) {
    if (!online || !onlineAnalysisAvailable || item) return;
    asking.current?.abort();
    const controller = new AbortController(); asking.current = controller;
    const { fields, source } = await analyzePhoto(picture, true, controller.signal).catch(() => ({ fields: {} as Analysis, source: 'device' }));
    if (late() || controller.signal.aborted || source !== 'online') return;
    if (fields.fit && !own.current.has('fit')) setFit(fields.fit);
    if (fields.styles?.length && !own.current.has('styles')) setStyles(fields.styles);
    if (fields.occasions?.length && !own.current.has('occasions')) setOccasions(fields.occasions);
  }
  /** Reads the photo, cuts the garment out and makes its product picture. Each step may end the work with something the person can do. */
  async function prepare(source: string, asked: Part, known: Analysis = {}) {
    const turn = ++latest.current, late = () => turn !== latest.current;
    const mine = own.current.has('category') ? now.current.category : known.category;
    const wanted = asked === 'auto' && mine && partOf(mine) !== 'object' ? partOf(mine) : asked;
    setNeed(''); setFailed(false); setNote(''); setError(''); setStage('Kıyafetin algılanıyor…');
    try {
      const evidence = await localEvidence(source, wanted).catch(() => ({} as Awaited<ReturnType<typeof localEvidence>>));
      if (late()) return;
      const read = fromEvidence(evidence), fields: Analysis = { ...read, ...known }, worn = !!evidence.person;
      if (known.category && !known.subtype && known.category !== read.category) fields.subtype = undefined;
      // A shop's word on the colour or the kind counts more than the photo, and the exact name then has to fit it.
      if (known.colorName && known.colorName !== read.colorName) fields.shade = known.colorName;
      if (known.category && (known.category !== read.category || (known.subtype && known.subtype !== read.subtype))) fields.noun = fields.subtype?.toLocaleLowerCase('tr') ?? PLAIN[known.category];
      if (known.name) fields.fit = cutIn(known.name) ?? fields.fit;
      else if (known.category) fields.name = nameFor(fields.shade ?? fields.colorName, fields.noun ?? PLAIN[known.category]);
      setPerson(worn); fill(fields);
      const kind = mine ?? fields.category;
      if (!cutoutAvailable) { setNote(cutoutHint); return; }
      const piece = { category: kind ?? now.current.category, subtype: own.current.has('subtype') ? now.current.subtype : fields.subtype, colorName: own.current.has('color') ? now.current.color : fields.colorName ?? now.current.color, worn, photo: fromShop.current && !worn ? source : undefined };
      // A shop's own picture of the product needs no drawing: it is the very item.
      if (kind && !worn) {
        setStage('Arka plan temizleniyor…');
        const shop = await productPicture(source, kind, fromShop.current ? 1 : undefined).catch(() => undefined);
        if (late()) return;
        if (shop) { setMade(shop); setPhoto(shop); setSimilar(false); void inspect(shop, late); return; }
      }
      setStage('Arka plan temizleniyor…');
      let clean: string;
      try { clean = await removeBackground(source, piece.category === 'Ayakkabılar', partOf(piece.category) === 'object' ? 'object' : wanted); }
      catch (problem) { if (!late()) { setNeed('poor'); setNote(plainMessage(problem, 'Kıyafeti arka plandan ayıramadım.')); } return; }
      if (late()) return;
      setCut(clean); setPhoto(clean);
      if (!kind) { setNeed('kind'); return; }
      void inspect(clean, late);
      if (pressAvailable) await press(clean, piece, late, pressAllowed);
    } finally { if (!late()) setStage(''); }
  }
  async function press(clean: string, piece: Parameters<typeof pressPiece>[1], late: () => boolean, allowed: boolean) {
    if (!allowed) { setNeed('allow'); return; }
    setStage('Mağaza görünümü hazırlanıyor…');
    try {
      const picture = await pressPiece(clean, piece);
      if (late()) return;
      setMade(picture.image); setPhoto(picture.image); setSimilar(picture.similar);
    } catch (problem) {
      if (late()) return;
      if (problem instanceof PressError && !problem.refused) { setNeed('later'); setNote(problem.message); }
      else { setNeed('poor'); setFailed(true); }
    }
  }
  /** Goes on from the cutout once the person has allowed the studio. */
  async function goOn() {
    if (!cut || busy) return;
    const turn = ++latest.current, late = () => turn !== latest.current;
    setNeed(''); setNote(''); setStage('Mağaza görünümü hazırlanıyor…');
    try { await press(cut, { category, subtype, colorName: color.name, worn: person, photo: fromShop.current && !person ? original : undefined }, late, true); } finally { if (!late()) setStage(''); }
  }
  /**
   * Irons what is shown. The phone does it on the product's own photo; only `studio`, or a photo with somebody in it, has the
   * picture drawn anew. The picture from before stays at hand until the person has decided.
   */
  async function smooth(studio = false, allowed = pressAllowed) {
    const source = original ?? photo;
    if (!source || !photo || busy) return;
    const turn = ++latest.current, late = () => turn !== latest.current, before = pressed?.before ?? photo, was = pressed?.similar ?? similar;
    const piece = { category, subtype, colorName: color.name, worn: person };
    setNeed(''); setNote(''); setStage('Ütüleniyor, ürün aynı kalacak…');
    try {
      const here = studio ? undefined : await ironedHere(source, piece);
      if (late()) return;
      if (!here && !allowed) { setNeed('iron'); return; }
      const after = here ?? await ironed(source, piece);
      if (late()) return;
      setPressed(previous => ({ ...previous, before, similar: was, ...(here ? { here } : { drawn: after }) })); setMade(after); setPhoto(after); setSimilar(false); setBrush([]); setFailed(false);
    } catch (problem) { if (!late()) setNote(plainMessage(problem, 'Şimdi ütülenemedi. Görselini değiştirmedim.')); }
    finally { if (!late()) setStage(''); }
  }
  const started = useRef(false);
  useEffect(() => { if (iron && !started.current) { started.current = true; void smooth(); } }, []);
  /** `shop`: the picture comes from a shop's page or was copied, so clothes may be shown without a hanger. */
  async function start(source: string, known?: Analysis, shop = false, finished?: string) {
    latest.current++; fromShop.current = shop; setTold(!!known?.category);
    setOriginal(source); setPhoto(source); setCut(undefined); setMade(undefined); setPressed(undefined); setSimilar(false); setBrush([]); setSecond(previous => ({ ...previous, angle: 'main' })); setPart('auto'); setOutfit([]); setPerson(false);
    scroll.current?.scrollTo({ y: 0, animated: true });
    // What was read from the previous photo does not describe this one. What the person typed does.
    if (!item && !own.current.has('name')) setName('');
    if (!item && !own.current.has('brand')) setBrand('');
    if (!item && !own.current.has('fabric')) setFabric('');
    // The page already gave a finished picture and says what the product is.
    if (finished && known?.category) {
      const turn = latest.current;
      if (!known.name) known.name = nameFor(known.shade ?? known.colorName, known.noun ?? known.subtype?.toLocaleLowerCase('tr') ?? PLAIN[known.category]);
      setStage(''); setNeed(''); setFailed(false); setNote(''); setError(''); fill(known); setMade(finished); setPhoto(finished); void inspect(finished, () => turn !== latest.current); return;
    }
    // A mirror photo of a whole outfit: offer every garment in it. An existing piece only gets a new photo.
    if (!item && !known) {
      const turn = latest.current;
      setStage('Kıyafetin algılanıyor…'); setNeed(''); setNote('');
      const pieces = await readOutfit(source).catch(() => []);
      if (turn !== latest.current) return;
      if (pieces.length > 1) { setOutfit(pieces); setStage(''); return; }
    }
    await prepare(source, 'auto', known);
  }
  async function pick(camera = false, other = false) {
    if (busy) return;
    setError('');
    try {
      if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) { setError('Kamera izni verilmedi. Galeriden seçebilir veya Ayarlar’dan izin verebilirsin.'); return; }
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: false, quality: .9 };
      const result = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      if (result.canceled) return;
      setStage('Fotoğraf açılıyor…');
      const { image } = await readImage(result.assets[0].uri);
      if (other) { setSecond({ image, original: image, cutout: false, angle: 'main' }); setStage(''); } else await start(image);
    } catch { setStage(''); setError('Fotoğraf açılamadı. Fotoğraf erişimini kontrol edip tekrar dene.'); }
  }
  async function paste({ image, text, unread }: Pasted) {
    if (busy) return;
    setError('');
    const address = !image && text ? findLink(text) : undefined;
    if (address && linkAvailable) { setLink(address); return; }
    if (!image) { setError(unread ? UNREAD : address ? 'Ürün linki yalnızca telefondaki uygulamada açılır.' : 'Kopyalanmış bir görsel veya ürün linki bulamadım. Görselin üzerine basılı tut, Kopyala de, sonra buraya dön.'); return; }
    try { setStage('Görsel açılıyor…'); await start((await readImage(image)).image, undefined, true); }
    catch { setStage(''); setError('Kopyaladığın görsel açılamadı. Görseli galerine kaydedip oradan seçebilirsin.'); }
  }
  function takeProduct(image: string, product: Product, found?: Found) {
    setLink(undefined);
    const read = found && fromEvidence(found.evidence), same = !!read?.category && read.category === product.category;
    const shade = product.shade ?? (!product.colorName || product.colorName === read?.colorName ? read?.shade : product.colorName);
    void start(found?.image ?? image, { category: product.category, subtype: product.category && product.subtype && SUBTYPES[product.category].includes(product.subtype) ? product.subtype : same ? read.subtype : undefined, colorName: product.colorName ?? read?.colorName, brand: product.brand, name: product.name && withColour(product.name, shade), fabric: product.fabric ?? (same ? read.fabric : undefined), fit: cutIn(product.name) ?? (same ? read.fit : undefined),
      shade, noun: same && (!product.subtype || product.subtype === read.subtype) ? read.noun : undefined }, true, found?.finished);
  }
  const studio = !!photo && photo === made;
  const preview: Garment = { id: 'preview', brand: brand || undefined, name: name || 'Yeni parça', category, color: color.hex, colorName: color.name, fit, styles, occasions, image: photo, cutout: !!photo && (photo === cut || studio), studio, shop: fromShop.current || undefined, similar: studio && similar, worn: person, subtype: SUBTYPES[category].includes(subtype) ? subtype : undefined, collection, coverage, backdrop, brush, secondImage: second.image, secondOriginal: second.original, secondCutout: second.cutout, preferredAngle: second.angle, art: item?.art, laundry, warmth, seasons, rainReady, fabric: fabric || undefined, lastWorn: item?.lastWorn, wearCount: item?.wearCount, washedAt: item?.laundry && !laundry ? item.wearCount ?? 0 : item?.washedAt, addedAt: item?.addedAt, restUntil: item?.restUntil,
    // A photo that just failed is not sent again on its own today.
    ...(!studio && (failed ? { studioTries: 1, studioTried: studioDay() } : !isNew && { studioTries: item?.studioTries, studioTried: item?.studioTried })) };
  function addOutfit(items: Garment[]) {
    try {
      const originalImage = persistPhoto(original), stamp = Date.now();
      onSaveAll(items.map((entry, index) => ({ ...entry, image: persistPhoto(entry.image), originalImage, id: `item-${stamp}-${index}-${Math.random().toString(36).slice(2, 8)}` })));
    } catch { setError('Fotoğraflar kaydedilemedi. Cihazındaki boş alanı kontrol edip tekrar dene.'); }
  }
  function save() {
    if (!name.trim()) { setError('Parçana bir isim ver.'); return; }
    if (!styles.length || !occasions.length) { setDetails(true); setError('En az bir tarz ve kullanım alanı seç.'); return; }
    try {
      onSave({ ...preview, image: persistPhoto(photo), originalImage: preview.cutout ? persistPhoto(original) : undefined, secondImage: persistPhoto(second.image), secondOriginal: persistPhoto(second.original), id: item?.id ?? `item-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, name: name.trim(), demo: item?.demo });
    } catch { setError('Fotoğraf kaydedilemedi. Cihazındaki boş alanı kontrol edip tekrar dene.'); }
  }
  async function cleanSecond() {
    setStage('Arka plan temizleniyor…');
    try { const image = await removeBackground(second.original ?? second.image!); setSecond(previous => ({ ...previous, image, cutout: true, angle: 'second' })); }
    catch { setError('İkinci açı temizlenemedi; orijinal korundu.'); } finally { setStage(''); }
  }
  const chooseKind = (value: Category) => { own.current.add('category'); setCategory(value); if (!SUBTYPES[value].includes(subtype)) setSubtype(''); if (value !== category) rename({ noun: PLAIN[value] }); };
  function rename(change: { shade?: string; noun?: string }) {
    called.current = { ...called.current, ...change };
    if (!own.current.has('name')) setName(nameFor(called.current.shade ?? color.name, called.current.noun ?? (subtype ? subtype.toLocaleLowerCase('tr') : PLAIN[category])));
  }
  const sources = <View style={{ gap: 10 }}>
    <View style={s.pair}><Source icon="images-outline" label="Galeriden seç" onPress={() => { void pick(); }} disabled={busy} />{Platform.OS !== 'web' && <Source icon="camera-outline" label="Fotoğraf çek" onPress={() => { void pick(true); }} disabled={busy} />}{linkAvailable && <Source icon="storefront-outline" label="Mağazada gez" onPress={() => setLink(true)} disabled={busy} />}</View>
    <PasteButton onPaste={pasted => { void paste(pasted); }} disabled={busy} />
  </View>;
  const complaint = !!error && <Text accessibilityLiveRegion="polite" style={s.error}>{error}</Text>;
  const problem = need === 'poor';

  return <Modal visible animationType="slide" onRequestClose={onClose}><SafePage><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <View style={p.bar}><RoundButton icon="close" label="Kıyafet düzenleyiciyi kapat" onPress={onClose} /><Text accessibilityRole="header" style={[T.title(23), { color: C.ink, flex: 1 }]}>{item ? 'Parçanı düzenle' : 'Kıyafet ekle'}</Text></View>
    <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={p.pageBody}>
      {!photo && !item ? <>
        <View style={s.canvas}><Ionicons name="shirt-outline" size={46} color={C.coral} /><Text style={[p.lineTitle, { textAlign: 'center' }]}>{busy ? stage : 'Görselini buraya ekle'}</Text>{busy ? <ActivityIndicator color={C.coral} /> : <Text style={[p.muted, { textAlign: 'center' }]}>Türünü, rengini ve adını telefonun doldurur, mağaza linkinden kumaşını da alır; arka planı kendiliğinden temizlenir.</Text>}</View>
        <View style={{ marginTop: 14 }}>{sources}</View>{complaint}
        <View style={s.tip}><Ionicons name="bulb-outline" size={20} color={C.green} /><Text style={[p.muted, { flex: 1 }]}>En net sonuç, ürünün mağaza sitesindeki tek başına görseliyle çıkar. Görselin üzerine basılı tut, Kopyala de, burada Yapıştır’a dokun.</Text></View>
      </> : <>
        <View style={s.canvas}>
          <GarmentArt raw item={preview} size={200} hanger tile={C.tile} />
          {busy ? <View accessibilityLiveRegion="polite" style={s.row}><ActivityIndicator color={C.coral} /><Text style={p.muted}>{stage}</Text></View> : outfit.length || need === 'kind' ? null : <Text accessibilityLiveRegion="polite" style={[p.muted, { textAlign: 'center' }]}>{studio && similar ? 'Ürünün tam aynısı çıkmadı, bu çok benzeri.' : [brand, subtype || category, color.name, fabric].filter(Boolean).join(' · ')}</Text>}
        </View>
        {outfit.length > 0 && !busy ? <><OutfitPick pieces={outfit} onAdd={addOutfit} onSingle={() => { setOutfit([]); if (original) void prepare(original, 'auto'); }} />{complaint}</> : <>
          {!busy && need === 'allow' && <View style={s.panel}><Text style={p.lineTitle}>Mağaza görünümü hazırlansın mı?</Text><Text style={p.muted}>{pressDisclosure} Görsel yapay zekâ ile hazırlanır; küçük ayrıntılarda fark olabilir.</Text><Big label="İzin ver ve hazırla" icon="sparkles-outline" onPress={() => { onPressAllowed(true); void goOn(); }} /></View>}
          {!busy && need === 'iron' && <View style={s.panel}><Text style={p.lineTitle}>Ütülensin mi?</Text><Text style={p.muted}>{pressDisclosure} Sonuç ürünün aynısı değilse kullanılmaz.</Text><Big label="İzin ver ve ütüle" icon="sparkles-outline" onPress={() => { onPressAllowed(true); void smooth(true, true); }} /></View>}
          {!busy && !!photo && !!original && pressAvailable && !need && !outfit.length && partOf(category) !== 'object' && (pressed
            ? <View style={{ marginTop: 14, gap: 8 }}><View accessibilityRole="radiogroup" accessibilityLabel="Askıda görünecek görsel" style={[s.wrap, { justifyContent: 'center' }]}>{([['Ütülü', pressed.here], [pressed.here ? 'Stüdyo ütüsü' : 'Ütülü', pressed.drawn]] as const).map(([label, picture]) => picture && <Chip key={label} label={label} selected={photo === picture} onPress={() => { setMade(picture); setPhoto(picture); setSimilar(false); setBrush([]); }} />)}<Chip label="Ütüsüz" selected={photo === pressed.before} onPress={() => { if (pressed.before !== cut) setMade(pressed.before); setPhoto(pressed.before); setSimilar(pressed.similar); setBrush([]); }} /></View><Text style={[p.muted, { textAlign: 'center' }]}>Karşılaştır, beğendiğini kaydet.</Text>{!pressed.drawn && <Pressable accessibilityRole="button" onPress={() => { void smooth(true); }} style={[s.more, { justifyContent: 'center' }]}><Text style={p.link}>Hâlâ çok kırışıksa stüdyoda ütüle</Text></Pressable>}{!!pressed.drawn && <Text style={[p.muted, { textAlign: 'center' }]}>Stüdyo ütüsü yapay zekâ ile yeniden çizilir; küçük ayrıntılarda fark olabilir.</Text>}</View>
            : <View style={{ marginTop: 14 }}><Big secondary label="Ütüle" icon="sparkles-outline" onPress={() => { void smooth(); }} /><Text style={[p.muted, { textAlign: 'center', marginTop: 8 }]}>Kendi fotoğrafındaki kat izlerini yumuşatır; dokusu, yazısı ve rengi aynı kalır.</Text></View>)}
          {!busy && need === 'kind' && <View style={s.panel}><Text style={p.lineTitle}>Bunun ne olduğunu seçemedim</Text><Text style={p.muted}>Türünü seç, gerisini ben hazırlayayım. Fotoğraf net değilse ürünün mağaza sitesindeki görselini de ekleyebilirsin.</Text><View style={s.wrap}>{CATEGORIES.map(value => <Chip key={value} label={value} selected={own.current.has('category') && category === value} onPress={() => chooseKind(value)} />)}</View>{pressAvailable && <Big label="Hazırla" icon="sparkles-outline" disabled={!own.current.has('category')} onPress={() => { if (original) void prepare(original, part); }} />}</View>}
          {!busy && problem && <View accessibilityLiveRegion="polite" style={s.panel}><Text style={p.lineTitle}>Daha net bir görsel gerekiyor</Text><Text style={p.text}>Ürününün net görünmesi ve iyi kombinlenebilmesi için, ürünün internet mağazasındaki stüdyo çekim görselini eklemeni rica ediyoruz.</Text><Text style={p.muted}>Mağazada veya Google’da görselin üzerine basılı tut, Kopyala de, sonra Yapıştır’a dokun.</Text>{sources}{!!note && <Text style={p.muted}>{note}</Text>}</View>}
          {!busy && need === 'later' && <View style={s.tip}><Ionicons name="time-outline" size={20} color={C.green} /><Text style={[p.muted, { flex: 1 }]}>{note}</Text></View>}
          {!busy && !need && !!note && <Text style={[p.muted, { marginTop: 12 }]}>{note}</Text>}
          {person && !told && isNew && cutoutAvailable && !busy && <View style={{ marginTop: 14 }}><Text style={p.muted}>Fotoğrafta bir kişi var. Hangi parçayı ekleyelim?</Text><View style={s.wrap}>{([['upper', 'Üstteki'], ['lower', 'Alttaki'], ['all', 'Tek parça']] as const).map(([value, label]) => <Chip key={value} label={label} selected={part === value || (part === 'auto' && partOf(category) === value)} onPress={() => { if (!original) return; own.current.delete('category'); own.current.delete('subtype'); setPart(value); void prepare(original, value); }} />)}</View></View>}

          {!busy && !need && !!made && !!cut && !!original && isNew && <Pressable accessibilityRole="button" onPress={() => { void goOn(); }} style={[s.more, { justifyContent: 'center', marginTop: 4 }]}><Text style={p.link}>Tam aynısı olmadı, yeniden hazırla</Text></Pressable>}
          <Text style={p.label}>Adı</Text><TextInput accessibilityLabel="Parçanın adı" value={name} onChangeText={value => { own.current.add('name'); setName(value); }} maxLength={60} placeholder="Örn. Mavi bol kesim gömlek" placeholderTextColor={C.muted} style={p.input} />
          {!details && complaint}
          <View style={{ marginTop: 16 }}><Big label={busy ? 'Hazırlanıyor…' : problem ? 'Yine de kaydet' : 'Gardırobuma kaydet'} secondary={problem || need === 'allow' || need === 'kind'} icon="checkmark" onPress={save} disabled={busy} /></View>
          {!problem && !busy && <Pressable accessibilityRole="button" accessibilityState={{ expanded: details }} onPress={() => setDetails(value => !value)} style={s.more}><Text style={p.lineTitle}>Ayrıntılar ve fotoğraf</Text><Ionicons name={details ? 'chevron-up' : 'chevron-down'} size={18} color={C.muted} /></Pressable>}
          {problem && !busy && !details && <Pressable accessibilityRole="button" onPress={() => setDetails(true)} style={s.more}><Text style={p.lineTitle}>Ayrıntılar</Text><Ionicons name="chevron-down" size={18} color={C.muted} /></Pressable>}
          {details && !busy && <>
            <Text style={p.label}>Kategori</Text><View style={s.wrap}>{CATEGORIES.map(value => <Chip key={value} label={value} selected={category === value} onPress={() => chooseKind(value)} />)}</View>
            <Text style={p.label}>Ana renk · {color.name}</Text><View style={s.wrap}>{COLORS.map(value => <Pressable key={value.name} accessibilityRole="button" accessibilityLabel={value.name} accessibilityState={{ selected: color.name === value.name }} onPress={() => { own.current.add('color'); setColor(value); rename({ shade: value.name }); }} style={[s.color, { backgroundColor: value.hex }, color.name === value.name && { borderColor: C.coral, borderWidth: 3 }]} />)}</View>
            <View style={{ marginTop: 14 }}>
              <SelectList row label="Ürün türü" options={SUBTYPES[category]} values={SUBTYPES[category].includes(subtype) ? [subtype] : []} onChange={([value]) => { own.current.add('subtype'); setSubtype(value ?? ''); rename({ noun: value?.toLocaleLowerCase('tr') ?? PLAIN[category] }); }} />
              <SelectList row label="Marka" options={BRANDS} values={brand ? [brand] : []} custom onChange={([value]) => { own.current.add('brand'); setBrand(value ?? ''); }} />
              <SelectList row label="Tarz" options={STYLES} values={styles} multiple least={1} onChange={value => { own.current.add('styles'); setStyles(value as Style[]); }} />
              <SelectList row label="Nerede giyersin" options={OCCASIONS} values={occasions} multiple least={1} onChange={value => { own.current.add('occasions'); setOccasions(value as Occasion[]); }} />
              <SelectList row label="Kesim" options={['Dar', 'Düz', 'Bol']} values={[fit]} onChange={([value]) => { own.current.add('fit'); setFit(value as Fit ?? 'Düz'); }} />
              <SelectList row label="Kumaş" options={[...FABRICS]} values={fabric ? [fabric] : []} custom onChange={([value]) => { own.current.add('fabric'); setFabric(value ?? ''); }} />
              <SelectList row label="Mevsimler" options={['İlkbahar', 'Yaz', 'Sonbahar', 'Kış']} values={seasons} multiple onChange={value => { own.current.add('weather'); setSeasons(value); }} />
              <SelectList row label="Sıcak tutma" options={['Bilinmiyor', 'Hafif', 'Orta', 'Sıcak']} values={[warmth ?? 'Bilinmiyor']} onChange={([value]) => { own.current.add('weather'); setWarmth(!value || value === 'Bilinmiyor' ? undefined : value as Garment['warmth']); }} />
              <SelectList row label="Yağmura uygunluk" options={['Bilinmiyor', 'Uygun', 'Uygun değil']} values={[rainReady === undefined ? 'Bilinmiyor' : rainReady ? 'Uygun' : 'Uygun değil']} onChange={([value]) => setRainReady(!value || value === 'Bilinmiyor' ? undefined : value === 'Uygun')} />
              <SelectList row label="Koleksiyon" options={['Kadın', 'Erkek', 'Unisex']} values={[collection]} onChange={([value]) => setCollection(value ?? 'Unisex')} />
              <SelectList row label="Örtücülük" options={['Belirtilmedi', 'Örtücü', 'Açık']} values={[coverage]} onChange={([value]) => setCoverage(value ?? 'Belirtilmedi')} />
              <SelectList row label="Fon" options={['Krem', 'Taş', 'Şeffaf']} values={[backdrop]} onChange={([value]) => setBackdrop(value ?? 'Krem')} />
            </View>
            <View style={[s.row, { minHeight: 56 }]}><Text style={[p.text, { flex: 1 }]}>Kirli sepetinde, önerilerde kullanma</Text><Switch accessibilityLabel="Kirli sepetinde" value={laundry} onValueChange={setLaundry} /></View>
            {!problem && <><Text style={p.label}>{photo ? 'Başka bir görselle değiştir' : 'Görsel ekle'}</Text>{sources}</>}
            {!!original && cutoutAvailable && <View style={{ marginTop: 10 }}><Big secondary label="Görseli yeniden hazırla" icon="refresh-outline" onPress={() => { void prepare(original, part); }} /></View>}
            {!!photo && <View style={{ marginTop: 10 }}><Big secondary label="Kenarları fırçayla düzelt" icon="brush-outline" onPress={() => setBrushOpen(true)} /></View>}
            {category === 'Ayakkabılar' && <View style={s.panel}><Text style={p.lineTitle}>İkinci açı</Text><Text style={p.muted}>İstersen ayakkabını önden çapraz da ekle.</Text><Big secondary label={second.image ? 'İkinci açıyı değiştir' : 'İkinci açı ekle'} onPress={() => { void pick(false, true); }} />{second.image && <><View style={s.wrap}><Chip label="Yan açı" selected={second.angle === 'main'} onPress={() => setSecond(previous => ({ ...previous, angle: 'main' }))} /><Chip label="Çapraz açı" selected={second.angle === 'second'} onPress={() => setSecond(previous => ({ ...previous, angle: 'second' }))} /></View>{cutoutAvailable && !second.cutout && <Big secondary label="Arka planını temizle" onPress={() => { void cleanSecond(); }} />}{second.cutout && <Big secondary label="Orijinaline dön" onPress={() => setSecond(previous => ({ ...previous, image: previous.original, cutout: false }))} />}<Big secondary label="İkinci açıyı kaldır" onPress={() => setSecond({ image: undefined, original: undefined, cutout: false, angle: 'main' })} /></>}</View>}
            {onlineAnalysisAvailable && !!photo && <View style={{ marginTop: 22 }}><SmartAdd photo={photo} settled={fromShop.current ? { category, subtype: subtype || undefined, colorName: color.name, brand: brand || undefined } : undefined} disabled={busy} online={online} onOnline={onOnline} onApply={fields => { fill(fields); if (fields.fit) setFit(fields.fit); if (fields.styles?.length) setStyles(fields.styles); if (fields.occasions?.length) setOccasions(fields.occasions); }} /></View>}
            {complaint}
            <View style={{ marginTop: 18 }}><Big label="Gardırobuma kaydet" icon="checkmark" onPress={save} /></View>
          </>}
          {onDelete && !busy && (confirmDelete ? <View accessibilityLiveRegion="polite" style={s.panel}><Text style={p.lineTitle}>Bu parça kaldırılsın mı?</Text><Text style={p.muted}>Bu parçayı içeren kayıtlı kombinler de kaldırılacak.</Text><Big label="Kaldır" onPress={onDelete} /><Big secondary label="Vazgeç" onPress={() => setConfirmDelete(false)} /></View> : <Pressable accessibilityRole="button" onPress={() => setConfirmDelete(true)} style={[s.more, { justifyContent: 'center' }]}><Text style={p.muted}>Bu parçayı kaldır</Text></Pressable>)}
        </>}
      </>}
    </ScrollView>
    {brushOpen && photo && <PhotoBrush image={photo} initial={brush} onClose={() => setBrushOpen(false)} onSave={next => { setBrush(next); setBrushOpen(false); }} />}
    {link && <LinkPage start={link === true ? undefined : link} onClose={() => setLink(undefined)} onPick={takeProduct} />}
  </KeyboardAvoidingView></SafePage></Modal>;
}
function Source({ icon, label, onPress, disabled }: { icon: IconName; label: string; onPress: () => void; disabled: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [s.source, { opacity: disabled ? .45 : pressed ? .7 : 1 }]}><Ionicons name={icon} size={24} color={C.coral} /><Text numberOfLines={1} adjustsFontSizeToFit style={s.sourceText}>{label}</Text></Pressable>;
}
const s = themed(() => StyleSheet.create({
  canvas: { backgroundColor: C.panel, borderRadius: T.r(22), borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20, minHeight: 240 },
  pair: { flexDirection: 'row', gap: 10 }, source: { flex: 1, minHeight: 84, borderRadius: T.r(16), borderWidth: 1, borderColor: C.line, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 6 }, sourceText: { color: C.ink, fontSize: 13, fontWeight: '500' },
  tip: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginTop: 16 }, row: { flexDirection: 'row', alignItems: 'center', gap: 12 }, wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  panel: { backgroundColor: C.panel, borderRadius: T.r(18), padding: 18, marginTop: 16, gap: 12 }, more: { minHeight: 52, marginTop: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  color: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: C.hairlineStrong }, error: { color: C.warningText, fontSize: 13, lineHeight: 19, marginTop: 12 },
}));
