import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { fromEvidence } from './analysis-domain';
import { Advice, adviseOn, candidateOf, cutIn, isComplete, needsType, Thought, THOUGHT, verdict } from './buy-advice';
import { cutoutAvailable, productPicture, removeBackground } from './cutout';
import { partOf } from './cutout-domain';
import { AppData, CATEGORIES, Category, COLORS, Fit, Garment } from './domain';
import { Chip } from './feature-ui';
import { GarmentArt } from './garment-art';
import { LinkPage } from './link-page';
import { linkAvailable } from './link-view';
import { localEvidence } from './local-analysis';
import { OutfitView, partsOf } from './outfit-view';
import { Big, FullPage, Section, s } from './page-ui';
import { Pasted, PasteButton, UNREAD } from './paste-button';
import { readImage } from './photo-input';
import { persistPhoto } from './photos';
import type { Found } from './product-finder';
import { findLink, Product } from './product-link';
import { SelectList } from './profile';
import { C, T } from './theme';
import { isRaw, SUBTYPES } from './wardrobe-tools';

const UNKNOWN = 'Bilmiyorum', SHOWN = 8;
/** Asks the wardrobe about a piece before it is bought: is there one like it, and what does it go with. Nothing is kept unless the person wants the piece. */
export function ShoppingCheck({ data, onClose, onWant }: { data: AppData; onClose: () => void; onWant: (item: Garment) => void }) {
  const [thought, setThought] = useState<Thought>(), [stage, setStage] = useState(''), [notice, setNotice] = useState(''), [link, setLink] = useState<string | true>(), [advice, setAdvice] = useState<Advice>();
  const turn = useRef(0), own = useRef(new Set<keyof Thought>());
  useEffect(() => () => { turn.current++; }, []);
  const change = (next: Partial<Thought>) => { (Object.keys(next) as (keyof Thought)[]).forEach(key => own.current.add(key)); setThought(previous => ({ ...previous, ...next })); };

  /** Reads what the shop did not say from the picture, then takes the product out of its background so it can hang among the clothes. All of it on the phone. */
  async function start(image: string, product?: Product, found?: Found) {
    const mine = ++turn.current, late = () => mine !== turn.current;
    own.current.clear(); setAdvice(undefined); setNotice(''); setStage('Ürüne bakıyorum…');
    const type = product?.category && product.subtype && SUBTYPES[product.category].includes(product.subtype) ? product.subtype : undefined;
    let known: Thought = { name: product?.name, brand: product?.brand, category: product?.category, subtype: type, colorName: product?.colorName, fit: cutIn(product?.name), image, originalImage: found?.image ?? image, ...(found?.finished ? { cutout: true, studio: true } : {}) };
    setThought(known);
    const add = (next: Partial<Thought>) => { known = { ...known, ...next }; setThought(previous => ({ ...previous, ...Object.fromEntries(Object.entries(next).filter(([key]) => !own.current.has(key as keyof Thought))) })); };
    try {
      const evidence = found?.finished ? found.evidence : await localEvidence(image, known.category ? partOf(known.category) : undefined).catch(() => ({} as Awaited<ReturnType<typeof localEvidence>>));
      if (late()) return;
      const seen = fromEvidence(evidence);
      // The shop knows its product better than the photo does; the photo only fills the gaps.
      if (!known.category && seen.category) add({ category: seen.category, subtype: seen.subtype });
      else if (known.category && !known.subtype && seen.category === known.category) add({ subtype: seen.subtype });
      if (!known.colorName && seen.colorName) add({ colorName: seen.colorName });
      if (cutoutAvailable && known.category && !known.studio) {
        const shop = evidence.person ? undefined : await productPicture(image, known.category, product ? 1 : undefined).catch(() => undefined);
        if (late()) return;
        if (shop) add({ image: shop, cutout: true, studio: true });
        else { const cut = await removeBackground(image, known.category === 'Ayakkabılar', partOf(known.category)).catch(() => undefined); if (late()) return; if (cut) add({ image: cut, cutout: true }); }
      }
    } finally { if (!late()) setStage(''); }
  }
  async function pick(camera = false) {
    setNotice('');
    try {
      if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) { setNotice('Kamera izni verilmedi. Galeriden seçebilir veya Ayarlar’dan izin verebilirsin.'); return; }
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: false, quality: .9 }, result = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      if (!result.canceled) await start((await readImage(result.assets[0].uri)).image);
    } catch { setNotice('Fotoğraf açılamadı. Tekrar deneyebilirsin.'); }
  }
  async function paste({ image, text, unread }: Pasted) {
    setNotice('');
    const address = !image && text ? findLink(text) : undefined;
    if (address && linkAvailable) { setLink(address); return; }
    if (!image) { setNotice(unread ? UNREAD : address ? 'Ürün linki yalnızca telefondaki uygulamada açılır.' : 'Kopyalanmış bir ürün linki veya görsel bulamadım. Mağazada Paylaş’a, sonra Kopyala’ya dokun ve buraya dön.'); return; }
    try { await start((await readImage(image)).image); } catch { setNotice('Kopyaladığın görsel açılamadı. Galerine kaydedip oradan seçebilirsin.'); }
  }

  const ready = !!thought && isComplete(thought) && !stage;
  // The picture says nothing the advice depends on, so a new cutout does not start it again.
  const asked = ready ? [thought.name, thought.category, thought.subtype, thought.colorName, thought.fit].join('|') : '';
  useEffect(() => {
    setAdvice(undefined);
    if (!asked) return;
    let active = true;
    // A breath between the steps keeps the page moving on a slow phone. Leaving the page ends the search.
    const pause = () => new Promise<void>((resolve, reject) => setTimeout(() => active ? resolve() : reject(new Error('left')), 0));
    void adviseOn(data, thought!, pause).then(answer => { if (active) setAdvice(answer); }).catch(() => { if (active) setNotice('Şu an bakamadım. Tekrar deneyebilirsin.'); });
    return () => { active = false; };
  }, [asked, data.items]);

  const shown = useMemo(() => {
    if (!advice || !thought) return [];
    const items = advice.items.map(item => item.id === THOUGHT ? { ...item, image: thought.image, cutout: thought.cutout, studio: thought.studio } : item);
    // A photo with its background does not hang on a rail: the other pieces are shown without it.
    return advice.ideas.map(idea => ({ ...idea, parts: partsOf(idea.outfit, items).filter(item => item.id !== THOUGHT || !isRaw(item)) })).filter(idea => !idea.parts.some(isRaw)).slice(0, SHOWN);
  }, [advice, thought]);
  const answer = advice && verdict(advice), hanging = !!thought && !!(thought.cutout || thought.studio);
  function want() {
    if (!thought || !isComplete(thought)) return;
    try { onWant({ ...candidateOf(thought), image: persistPhoto(thought.image), originalImage: thought.cutout ? persistPhoto(thought.originalImage) : undefined, id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, wanted: true }); }
    catch { setNotice('Kaydedilemedi. Cihazındaki boş alanı kontrol edip tekrar dene.'); }
  }
  const sources = <View style={{ gap: 10 }}>
    <PasteButton onPaste={pasted => { void paste(pasted); }} disabled={!!stage} />
    {linkAvailable && <Big secondary label="Ürün linkini yaz" icon="link-outline" disabled={!!stage} onPress={() => setLink(true)} />}
    <View style={{ flexDirection: 'row', gap: 10 }}><Big secondary flex={1} label="Galeriden seç" icon="images-outline" disabled={!!stage} onPress={() => { void pick(); }} />{Platform.OS !== 'web' && <Big secondary flex={1} label="Fotoğraf çek" icon="camera-outline" disabled={!!stage} onPress={() => { void pick(true); }} />}</View>
  </View>;
  const complaint = !!notice && <Text accessibilityLiveRegion="polite" style={[s.muted, { marginTop: 10, color: C.warningText }]}>{notice}</Text>;

  return <FullPage title="Almadan önce sor" onClose={onClose}>
    {!thought ? <>
      <Text style={[T.title(27), { color: C.ink, marginTop: 6 }]}>Beğendiğin bir şey mi var?</Text>
      <Text style={[s.text, { marginTop: 8, marginBottom: 20 }]}>Mağazadaki ürünün linkini kopyalayıp buraya yapıştır. Dolabında benzeri var mı, kaç kombin olur, birlikte bakalım.</Text>
      {sources}{complaint}
      <Text style={[s.muted, { marginTop: 18 }]}>Mağazadaysan etiketini değil, ürünün kendisini çek. Sen istemedikçe hiçbir şey kaydedilmez.</Text>
    </> : <>
      <View style={{ alignItems: 'center', gap: 8, marginTop: 6 }}>
        <GarmentArt raw item={{ ...candidateOf({ ...thought, category: thought.category ?? 'Üstler' }), backdrop: 'Krem' }} size={170} tile={C.tile} hanger={hanging} />
        {!!thought.name && <Text numberOfLines={2} style={[s.lineTitle, { textAlign: 'center' }]}>{[thought.brand, thought.name].filter(Boolean).join(' · ')}</Text>}
      </View>
      {stage ? <Waiting text={stage} /> : <>
        {!isComplete(thought) && <Text accessibilityLiveRegion="polite" style={[s.text, { marginTop: 18 }]}>{thought.category && thought.colorName ? 'Tam olarak ne olduğunu seçer misin? Yanlış bir şey söylemek istemem.' : 'Bunu tam seçemedim. Eksik olanı işaretle, hemen bakayım.'}</Text>}
        {ready && !answer && !notice && <Waiting text="Dolabındakilerle deniyorum…" />}
        {answer && <View accessibilityLiveRegion="polite" style={[s.panel, { marginTop: 20, gap: 6 }]}><Text accessibilityRole="header" style={[T.title(25), { color: C.ink }]}>{answer.title}</Text>{!!answer.text && <Text style={s.text}>{answer.text}</Text>}</View>}
        {!!advice?.alike.length && <Section title={advice.sample ? 'Örnek dolaptaki benzerleri' : 'Dolabındaki benzerleri'} note="Tür, renk ve kumaşa göre buldum. Ne kadar benzediğine sen bak.">{advice.alike.slice(0, 5).map(({ item, note }) => <View key={item.id} style={[s.line, { gap: 14, paddingVertical: 11 }]}><View style={{ width: 62, height: 72, borderRadius: T.r(13), overflow: 'hidden', backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' }}><GarmentArt item={item} size={56} /></View><View style={{ flex: 1 }}><Text style={s.lineTitle}>{item.name}</Text><Text style={s.muted}>{note}</Text>{!advice.sample && !!item.wearCount && <Text style={s.muted}>{item.wearCount} kez giydin</Text>}</View></View>)}</Section>}
        {shown.length > 0 && <Section title="Onunla ne giyersin" note={hanging ? undefined : 'Ürünün yanına dolabından gelecek parçalar.'}><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>{shown.map(idea => <View key={idea.outfit.id} style={{ width: 250 }}><OutfitView parts={idea.parts} height={210} /><Text numberOfLines={2} style={[s.lineTitle, { marginTop: 8 }]}>{idea.outfit.title}</Text><Text style={s.muted}>{idea.season} · {idea.outfit.occasion}</Text></View>)}</ScrollView></Section>}
        {!!advice?.partners.length && <Text style={[s.muted, { marginTop: 14 }]}>En çok şunlarla giyilir: {advice.partners.map(item => item.name).join(', ')}.</Text>}

        <Section title={isComplete(thought) ? 'Doğru anlamış mıyım?' : 'Bu ne?'} note={isComplete(thought) ? 'Yanlışsa düzelt, yeniden bakarım.' : undefined}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6 }}>{CATEGORIES.map(value => <Chip key={value} label={value} selected={thought.category === value} onPress={() => { if (value !== thought.category) change({ category: value, subtype: undefined, name: undefined }); }} />)}</View>
          {thought.category && <SelectList row label={needsType(thought.category) ? 'Türü' : 'Türü (istersen)'} options={SUBTYPES[thought.category as Category]} values={thought.subtype ? [thought.subtype] : []} onChange={([value]) => change({ subtype: value, name: undefined })} />}
          <SelectList row label="Rengi" options={COLORS.map(entry => entry.name)} values={thought.colorName ? [thought.colorName] : []} onChange={([value]) => change({ colorName: value })} />
          {thought.category && ['Üstler', 'Altlar', 'Dış giyim', 'Elbiseler'].includes(thought.category) && <SelectList row label="Kesimi" options={['Dar', 'Düz', 'Bol', UNKNOWN]} values={[thought.fit ?? UNKNOWN]} onChange={([value]) => change({ fit: !value || value === UNKNOWN ? undefined : value as Fit })} />}
        </Section>
        {complaint}
        <View style={{ gap: 10, marginTop: 24 }}>
          {answer && <Big label="Almak istediklerime ekle" icon="bag-outline" onPress={want} />}
          <Big secondary label="Başka bir ürüne bak" icon="refresh-outline" onPress={() => { turn.current++; setThought(undefined); setNotice(''); }} />
        </View>
      </>}
    </>}
    {link && <LinkPage start={link === true ? undefined : link} onClose={() => setLink(undefined)} action="Bunu dolabıma sor" onPick={(image, product, found) => { setLink(undefined); void start(image, product, found); }} />}
  </FullPage>;
}
const Waiting = ({ text }: { text: string }) => <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, minHeight: 64 }}><ActivityIndicator color={C.coral} /><Text style={s.muted}>{text}</Text></View>;
