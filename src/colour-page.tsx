import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { Switch } from './controls';
import * as ImagePicker from 'expo-image-picker';
import Ionicons from '@expo/vector-icons/Ionicons';
import Svg, { Path } from 'react-native-svg';
import { Coloring, EYES, GOOD, HAIRS, PAIRS, SKINS, Shade, chosenCloths, headline, heard, nearFace, paletteFor, readingOf, reasons, shadeOf, suitOf } from './colouring';
import { AppData, Garment } from './domain';
import { tick } from './feel';
import { GarmentArt } from './garment-art';
import { Likeness } from './likeness';
import { Big, FullPage, Line, Section, s } from './page-ui';
import { mix } from './palettes';
import { Rail } from './rail';
import { forgetSelfie } from './selfie';
import { C, STAGE, T } from './theme';

const STUDY = 'https://research-portal.st-andrews.ac.uk/en/publications/eye-color-is-more-important-than-skin-color-for-clothing-color-ae/';
type Props = { data: AppData; onColoring: (value?: Coloring) => void; onOutfits: () => void; onGarment: (item: Garment) => void; onClose: () => void };
type Step = 'you' | 'cloth' | 'result';

/** Skin, hair and eyes, three pairs of cloth, and the colours that come out of them. Works without any photo. */
export function ColourPage({ data, onColoring, onOutfits, onGarment, onClose }: Props) {
  const saved = readingOf(data.profile?.coloring) ? data.profile!.coloring! : undefined, window = useWindowDimensions(), room = Math.min(window.width, 700) - 44;
  const [step, setStep] = useState<Step>(saved ? 'result' : 'you'), [skin, setSkin] = useState(saved?.skin), [hair, setHair] = useState(saved?.hair), [eyes, setEyes] = useState(saved?.eyes), [picks, setPicks] = useState<number[]>([]);
  const [photo, setPhoto] = useState<string>(), [notice, setNotice] = useState(''), [worn, setWorn] = useState<Shade>(), held = useRef<string>(undefined);
  const show = (uri?: string) => { if (held.current) forgetSelfie(held.current); held.current = uri; setPhoto(uri); };
  useEffect(() => () => { if (held.current) forgetSelfie(held.current); }, []);
  const look = { skin: SKINS.find(entry => entry.name === skin)?.hex, hair: HAIRS.find(entry => entry.name === hair)?.hex, covered: hair === 'Örtülü', bald: hair === 'Saçsız', eyes: EYES.find(entry => entry.name === eyes)?.hex, photo };
  const reading = readingOf(saved), palette = useMemo(() => reading && paletteFor(reading, chosenCloths(saved!)), [saved]), own = useMemo(() => reading ? data.items.filter(item => nearFace(item) && !item.wanted && suitOf(item, reading) >= GOOD).sort((a, b) => suitOf(b, reading) - suitOf(a, reading)) : [], [saved, data.items]);

  async function pick(camera: boolean) {
    setNotice('');
    try {
      if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) { setNotice('Kamera izni verilmedi. Galeriden seçebilir veya fotoğrafsız devam edebilirsin.'); return; }
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: .8, cameraType: ImagePicker.CameraType.front };
      const result = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      if (!result.canceled) show(result.assets[0].uri);
    } catch { setNotice('Fotoğraf açılamadı. Fotoğrafsız da devam edebilirsin.'); }
  }
  function answer(pick: number) {
    tick();
    const next = [...picks, pick];
    if (next.length < PAIRS.length) { setPicks(next); return; }
    setPicks([]); setWorn(undefined);
    onColoring({ skin: skin!, hair: hair!, eyes: eyes!, picks: next, ...(saved?.off ? { off: true } : {}) });
    setStep('result');
  }
  const back = () => { if (step === 'cloth') { if (picks.length) setPicks(picks.slice(0, -1)); else setStep('you'); } else if (step === 'you' && saved) setStep('result'); else onClose(); };

  if (step === 'you') return <FullPage key="you" title="Sana yakışan renkler" onClose={back} footer={<Foot><Big label="Kumaşları dene" disabled={!skin || !hair || !eyes} onPress={() => { setPicks([]); setStep('cloth'); }} /></Foot>}>
    <Text style={s.muted}>Sana en yakın olanları seç. Saç için şu anki rengin geçerli.</Text>
    <View style={{ alignItems: 'center', marginTop: 14 }}><Likeness {...look} photo={undefined} width={Math.min(room, 210)} height={230} cloth={STAGE.floor} label="Seçimlerine göre çizilen yüz" /></View>
    <Choice title="Tenin" options={SKINS} value={skin} onChange={setSkin} />
    <Choice title="Gözlerin" options={EYES} value={eyes} onChange={setEyes} />
    <Choice title="Saçın" options={HAIRS} value={hair} onChange={setHair} />
  </FullPage>;

  if (step === 'cloth') {
    const at = picks.length, pair = PAIRS[at], sides = at % 2 ? [[pair.cool, -1], [pair.warm, 1]] as const : [[pair.warm, 1], [pair.cool, -1]] as const, wide = (room - 12) / 2;
    return <FullPage key="cloth" title={`Kumaş ${at + 1} / ${PAIRS.length}`} onClose={back}>
      <Text style={[T.title(25), { color: C.ink }]}>Hangisinde yüzün daha canlı?</Text><Text style={[s.muted, { marginTop: 4 }]}>Kumaşa değil, yüze bak. Beğendiğin tarafa dokun.</Text>
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>{sides.map(([cloth, value]) => <Pressable key={cloth.name} accessibilityRole="button" accessibilityLabel={`${cloth.name} kumaşta yüzüm daha canlı`} onPress={() => answer(value)} style={({ pressed }) => ({ opacity: pressed ? .8 : 1, transform: [{ scale: pressed ? .98 : 1 }] })}><Likeness {...look} width={wide} height={wide * 1.36} cloth={cloth.hex} label={cloth.name} /><Text style={[s.lineTitle, { textAlign: 'center', marginTop: 8 }]}>{cloth.name}</Text></Pressable>)}</View>
      <View style={{ marginTop: 14 }}><Big secondary label="Fark göremedim" onPress={() => answer(0)} /></View>
      <Section title={photo ? 'Kendi yüzünle bakıyorsun' : 'Kendi yüzünle dene'} note="İsteğe bağlı. Pencere önünde, gün ışığında ve mümkünse makyajsız çek; sarı ampul renkleri değiştirir. Fotoğrafın telefonundan çıkmaz, kaydedilmez, bu sayfa kapanınca silinir.">
        <Line icon="camera-outline" title={photo ? 'Yeniden çek' : 'Özçekim yap'} onPress={() => { void pick(true); }} /><Line icon="image-outline" title="Galeriden seç" onPress={() => { void pick(false); }} last={!photo} />{photo && <Line icon="close-outline" title="Fotoğrafı kaldır" onPress={() => show()} last />}
        {!!notice && <Text accessibilityLiveRegion="polite" style={[s.muted, { marginTop: 8 }]}>{notice}</Text>}
      </Section>
    </FullPage>;
  }

  if (!saved || !reading || !palette) return null;
  const cloth = worn && [...palette.best, ...palette.away].includes(worn) ? worn : palette.best[0];
  return <FullPage key="result" title="Sana yakışan renkler" onClose={back}>
    <View style={{ borderRadius: T.r(24), overflow: 'hidden' }}><Likeness {...look} width={room} height={photo ? Math.round(room * 1.1) : 270} cloth={cloth.hex} label={`${cloth.name} kumaşla görünüm`} /><View pointerEvents="none" style={{ position: 'absolute', left: 14, bottom: 14, backgroundColor: C.bg, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7 }}><Text accessibilityLiveRegion="polite" style={s.lineTitle}>{cloth.name}</Text></View></View>
    <Text accessibilityRole="header" style={[T.title(28), { color: C.ink, marginTop: 20 }]}>{headline(reading)}.</Text><Text style={s.muted}>Bir kumaşa dokun, yüzünün yanında gör.</Text>
    <View style={{ marginTop: 14 }}><Swatches shades={palette.best} width={room} chosen={cloth} onPress={setWorn} /></View>
    <View style={{ marginTop: 18 }}><Big label="Bu renklerle kombin gör" icon="sparkles-outline" onPress={onOutfits} /></View>
    <Line icon="color-palette-outline" title="Kombinlerimde gözet" detail="Yalnızca yüzüne yakın parçalarda, küçük bir ağırlıkla" last><Switch accessibilityLabel="Kombinlerimde yakışan renkleri gözet" value={!saved.off} onValueChange={on => onColoring({ ...saved, off: on ? undefined : true })} trackColor={{ true: C.track, false: C.line }} thumbColor={C.thumb} style={{ marginLeft: 12 }} /></Line>
    {own.length > 0 && <Section title="Dolabında bunlar var"><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>{own.slice(0, 12).map(item => <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`${item.name}, parçayı aç`} onPress={() => onGarment(item)} style={{ width: 112 }}><View style={{ borderRadius: T.r(16), backgroundColor: C.tile, alignItems: 'center', paddingVertical: 8 }}><GarmentArt item={item} size={92} /></View><Text numberOfLines={1} style={[s.muted, { marginTop: 6 }]}>{shadeOf(item)?.name}</Text></Pressable>)}</ScrollView></Section>}
    <Section title="Neden bunlar?">{reasons(saved).map(reason => <Text key={reason} style={[s.text, { marginTop: 8 }]}>{reason}</Text>)}</Section>
    {palette.away.length > 0 && <Section title="Bunları yüzünden uzakta dene" note="Pantolonda, ayakkabıda ve çantada rahatça giy. Sevdiğin bir renkse yüzüne yakın da giy; senin zevkin önce gelir."><Swatches shades={palette.away} width={room} chosen={cloth} onPress={setWorn} /></Section>}
    <View style={[s.panel, { marginTop: 28, gap: 8 }]}><Text style={s.lineTitle}>Bu bir ölçüm değil, öneri</Text><Text style={s.muted}>Renk yakışması kesin bir bilim değil. St Andrews Üniversitesi’nin deneylerinde katılımcılar açık renk gözlere maviyi, koyu gözlere turuncu ve kırmızıyı daha çok yakıştırdı; ama bu deneylerde yalnızca beyaz kadın yüzleri vardı. Kontrast önerisi ise stil danışmanlarının deneyimine dayanıyor.</Text><Pressable accessibilityRole="link" onPress={() => { Linking.openURL(STUDY).catch(() => {}); }} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={s.link}>Araştırmayı aç</Text></Pressable></View>
    <View style={{ marginTop: 18 }}><Line icon="refresh-outline" title="Yeniden dene" onPress={() => setStep('you')} /><Line icon="trash-outline" title="Cevaplarımı sil" detail="Kombinlerin renk önerisi olmadan devam eder" onPress={() => { onClose(); onColoring(undefined); }} last /></View>
  </FullPage>;
}
const Foot = ({ children }: { children: React.ReactNode }) => <View style={{ paddingHorizontal: 22, paddingVertical: 10, width: '100%', maxWidth: 700, alignSelf: 'center' }}>{children}</View>;

function Choice({ title, options, value, onChange }: { title: string; options: { name: string; hex: string }[]; value?: string; onChange: (value: string) => void }) {
  return <View style={{ marginTop: 22 }}><Text accessibilityRole="header" style={[T.title(20), { color: C.ink, marginBottom: 10 }]}>{title}</Text><View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 }}>{options.map(({ name, hex }) => { const on = value === name; return <Pressable key={name} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={name} onPress={() => { tick(); onChange(name); }} style={({ pressed }) => ({ width: `${100 / (options.length > 6 ? 5 : 6)}%`, alignItems: 'center', gap: 5, opacity: pressed ? .7 : 1 })}>
    <View style={{ width: 50, height: 50, borderRadius: 25, borderWidth: 2, borderColor: on ? C.ink : 'transparent', padding: 3 }}><View style={{ flex: 1, borderRadius: 22, backgroundColor: hex || C.panel, borderWidth: 1, borderColor: C.hairlineStrong, alignItems: 'center', justifyContent: 'center' }}>{!hex && <Ionicons name={name === 'Örtülü' ? 'flower-outline' : 'remove-outline'} size={20} color={C.muted} />}</View></View>
    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.8} style={{ fontSize: 12, lineHeight: 16, color: C.ink, fontWeight: on ? '700' : '400' }}>{name}</Text></Pressable>; })}</View></View>;
}
const ZIGZAG = Array.from({ length: 8 }, (_, i) => `L${100 - i * 12.5 - 6.25} 126 L${100 - (i + 1) * 12.5} 120`).join(' ');
/** Cloth samples with a pinked edge, hung on the rail of the wardrobe. */
export function Swatches({ shades, width, chosen, onPress }: { shades: Shade[]; width: number; chosen?: Shade; onPress?: (shade: Shade) => void }) {
  const rows = Array.from({ length: Math.ceil(shades.length / 4) }, (_, i) => shades.slice(i * 4, i * 4 + 4)), wide = (width - 24) / 4;
  return <View style={{ gap: 14 }}>{rows.map(row => <View key={row[0].name}><View style={{ position: 'absolute', left: 0, top: 6 }}><Rail bare width={width} color={STAGE.line} thick={4} /></View><View style={{ flexDirection: 'row', gap: 8 }}>{row.map(shade => { const on = chosen === shade, sheet = <><Svg width={wide} height={wide * 1.26} viewBox="0 0 100 126"><Path d={`M0 0 H100 V120 ${ZIGZAG} Z`} fill={shade.hex} /><Path d="M0 0 H100 V13 H0 Z" fill={mix(shade.hex, '#000000', .16)} /><Path d="M28 14 Q24 70 30 119 M66 14 Q72 70 64 119" stroke={mix(shade.hex, '#FFFFFF', .25)} strokeWidth="5" strokeOpacity=".35" fill="none" /></Svg><Text numberOfLines={2} style={{ fontSize: 12, lineHeight: 16, minHeight: 32, marginTop: 6, textAlign: 'center', color: C.ink, fontWeight: on ? '700' : '400' }}>{shade.name}</Text></>;
    return onPress ? <Pressable key={shade.name} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${shade.name}, yüzünün yanında gör`} onPress={() => { tick(); onPress(shade); }} style={({ pressed }) => ({ width: wide, opacity: pressed ? .75 : 1, transform: [{ translateY: on ? 5 : 0 }] })}>{sheet}</Pressable> : <View key={shade.name} style={{ width: wide }}>{sheet}</View>; })}</View></View>)}</View>;
}
/** The profile's own place for these colours: the samples, or the way to find them. */
export function ColourCard({ coloring, onOpen }: { coloring?: Coloring; onOpen: () => void }) {
  const reading = readingOf(coloring), best = reading ? paletteFor(reading, chosenCloths(coloring!)).best.slice(0, 6) : [];
  return <Pressable accessibilityRole="button" accessibilityLabel={reading ? `Sana yakışan renkler: ${best.map(shade => shade.name).join(', ')}` : 'Sana yakışan renkleri bul'} onPress={onOpen} style={({ pressed }) => ({ borderRadius: T.r(18), backgroundColor: C.panel, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14, opacity: pressed ? .75 : 1 })}>
    <View style={{ flex: 1, gap: 10 }}>{reading && <View style={{ flexDirection: 'row' }}>{best.map((shade, i) => <View key={shade.name} style={{ width: 38, height: 38, borderRadius: 19, marginLeft: i ? -8 : 0, backgroundColor: shade.hex, borderWidth: 2, borderColor: C.panel }} />)}</View>}
      <View><Text style={s.lineTitle}>{reading ? headline(reading) : 'Renklerini bul'}</Text><Text style={s.muted}>{reading ? heard({ name: '', gender: '', brands: [], coloring }) ? 'Kombinlerin yüzüne yakın parçalarda bunları gözetiyor.' : 'Kombinlerinde şu an gözetilmiyor.' : 'Ten, saç ve göz rengini seç, üç kumaşı karşılaştır. Fotoğraf gerekmez.'}</Text></View></View>
    <Ionicons name="chevron-forward" size={17} color={C.muted} />
  </Pressable>;
}
