import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Keyboard, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { TextInput } from './controls';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinkHandle, LinkView } from './link-view';
import { Big, RoundButton, s as p } from './page-ui';
import { bringPicture, findPicture, Found } from './product-finder';
import { findLink, PageFacts, Product, readProduct } from './product-link';
import { ProductRow } from './product-row';
import { SafePage } from './safe-page';
import { ShopFrame } from './shop-frame';
import { C, T, themed } from './theme';

const COPY = 'Sayfadaki ürün görselinin üzerine basılı tut, Kopyala de. Sonra geri dönüp Yapıştır’a dokun.';
const ADD = 'Gardırobuma ekle';
const pathOf = (url: string) => { try { const { host, pathname } = new URL(url); return host + pathname; } catch { return url; } };
/**
 * Opens a product's page in the shop, finds the picture that shows the product alone and hands it over with what the page
 * says. `found` tells more about the picture; it is missing when the person picked one themselves.
 */
export function LinkPage({ start, action = ADD, onClose, onPick }: { start?: string; action?: string; onClose: () => void; onPick: (image: string, product: Product, found?: Found) => void }) {
  const [address, setAddress] = useState(start ?? ''), [url, setUrl] = useState(start), [loading, setLoading] = useState(!!start);
  const [read, setRead] = useState<{ place: string; product: Product }>(), [looked, setLooked] = useState(false), [choosing, setChoosing] = useState(false), [taking, setTaking] = useState(''), [notice, setNotice] = useState('');
  const view = useRef<LinkHandle>(null), alive = useRef(true), product = read?.product;
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  // Shops fill their page in after it has loaded: only when nothing has come for a while is there really no product.
  useEffect(() => { if (!url || loading || looked) return; const timer = setTimeout(() => setLooked(true), 6500); return () => clearTimeout(timer); }, [url, loading, looked]);
  function go(link: string) { Keyboard.dismiss(); setNotice(''); setRead(undefined); setLooked(false); setChoosing(false); setLoading(true); setAddress(link); setUrl(link); }
  function open() {
    const link = findLink(address);
    if (link) go(link); else setNotice('Bu bir ürün linki gibi görünmüyor. Mağazada ürünü açıp adresini kopyala.');
  }
  function take(facts: PageFacts) {
    const found = readProduct(facts), place = pathOf(facts.url);
    if (found || facts.refused) setLooked(true);
    // Later readings of the same page only add to the first one.
    setRead(previous => previous?.place === place ? found && found.images.length >= previous.product.images.length ? { place, product: found } : previous : found && { place, product: found });
    return found;
  }
  async function add(own?: string) {
    if (!product || taking) return;
    setNotice(''); setTaking('Stüdyo fotoğrafı aranıyor…');
    try {
      if (own) { onPick(await bringPicture(own), product); return; }
      const facts = await view.current?.read(), whole = (facts && take(facts)) ?? product;
      if (!alive.current) return;
      const found = await findPicture(whole, () => alive.current);
      if (alive.current) onPick(found.finished ?? found.image, { ...whole, category: whole.category ?? found.category }, found);
    } catch (error) {
      if (!alive.current) return;
      setTaking(''); setNotice(error instanceof Error && /çok küçük/.test(error.message) ? error.message : `Mağaza görsellerin indirilmesine izin vermedi. ${COPY}`);
    }
  }
  const reading = !!url && (loading || !looked), panel = taking ? <View style={s.row}><ActivityIndicator color={C.coral} /><View style={{ flex: 1 }}><Text style={p.lineTitle}>{taking}</Text><Text style={p.muted}>Ürünün tek başına göründüğü görseli seçiyorum.</Text></View></View>
    : product?.offers ? <><Text style={p.lineTitle}>Bu sayfada birden çok ürün var. Hangisi senin?</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>{product.offers.map(offer => <Pressable key={offer.link} accessibilityRole="button" accessibilityLabel={offer.name || 'Ürünü aç'} onPress={() => go(offer.link)} style={{ width: 92, gap: 4 }}><Image source={{ uri: offer.image }} resizeMode="cover" style={s.thumb} />{!!offer.name && <Text numberOfLines={2} style={s.small}>{offer.name}</Text>}</Pressable>)}</ScrollView></>
    : product ? <><ProductRow product={product} picture={product.images[0]} />
      <Big label={action} icon="add" onPress={() => { void add(); }} />
      {product.images.length > 1 && <Pressable accessibilityRole="button" accessibilityState={{ expanded: choosing }} onPress={() => setChoosing(value => !value)} style={s.more}><Text style={p.link}>{choosing ? 'Görselleri gizle' : 'Görseli kendim seçeyim'}</Text></Pressable>}
      {choosing && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>{product.images.map((image, index) => <Pressable key={image} accessibilityRole="button" accessibilityLabel={`${index + 1}. görseli kullan`} onPress={() => { void add(image); }}><Image source={{ uri: image }} resizeMode="contain" style={s.thumb} /></Pressable>)}</ScrollView>}</>
    : reading && !notice ? <View style={s.row}><ActivityIndicator color={C.coral} /><Text style={p.muted}>Ürün sayfası okunuyor…</Text></View>
    : notice ? null : <Text style={p.muted}>Bu sayfada tek bir ürün göremedim. Ürünün kendi sayfasını aç. Yine olmazsa: {COPY}</Text>;
  return <Modal visible animationType="slide" onRequestClose={onClose}><SafePage>
    <View style={s.top}><RoundButton icon="chevron-back" label="Geri dön" onPress={onClose} /><View style={s.address}><Ionicons name="link-outline" size={18} color={C.muted} /><TextInput accessibilityLabel="Ürün linki" value={address} onChangeText={setAddress} onSubmitEditing={open} placeholder="Mağazadaki ürünün linki" placeholderTextColor={C.muted} autoCapitalize="none" autoCorrect={false} keyboardType="url" returnKeyType="go" selectTextOnFocus style={s.input} /></View><RoundButton filled icon="arrow-forward" label="Ürünü getir" onPress={open} /></View>
    {url ? <ShopFrame loading={loading} guide={product && !product.offers && !taking && !choosing ? action === ADD ? 'Ürün bu. Dolabına buradan ekleyebilirsin; en temiz fotoğrafı ben bulurum.' : undefined : undefined}
      page={<LinkView ref={view} key={url} url={url} onLoading={setLoading} onFail={() => { setLoading(false); setLooked(true); setNotice('Sayfa açılamadı. Linki ve internetini kontrol et.'); }} onFacts={take} />}
      panel={<>{panel}{!!notice && <Text style={[p.muted, { color: C.warningText }]}>{notice}</Text>}</>} />
      : <View style={s.empty}><Ionicons name="link-outline" size={34} color={C.green} /><Text style={[p.muted, { textAlign: 'center' }]}>Zara, Boyner, Mavi veya başka bir mağazadaki ürünün linkini yapıştır. Sayfa burada açılır; ürünün adını, rengini, kumaşını ve en temiz fotoğrafını oradan alırım.</Text>{!!notice && <Text accessibilityLiveRegion="polite" style={[p.muted, { color: C.warningText, textAlign: 'center' }]}>{notice}</Text>}</View>}
  </SafePage></Modal>;
}
const s = themed(() => StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingTop: 6, paddingBottom: 12, width: '100%', maxWidth: 700, alignSelf: 'center' },
  address: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46, paddingHorizontal: 14, borderRadius: 23, borderWidth: 1, borderColor: C.line, backgroundColor: C.panel }, input: { flex: 1, minWidth: 0, minHeight: 44, color: C.ink, fontSize: 16 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 34 }, row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }, more: { minHeight: 32, alignItems: 'center', justifyContent: 'center' },
  thumb: { width: 84, height: 108, borderRadius: T.r(12), borderWidth: 1, borderColor: C.line, backgroundColor: '#FFFFFF' }, small: { color: C.ink, fontSize: 12, lineHeight: 16 },
}));
