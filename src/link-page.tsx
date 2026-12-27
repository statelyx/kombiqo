import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Keyboard, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { TextInput } from './controls';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinkHandle, LinkView } from './link-view';
import { Big, IconName, RoundButton, s as p } from './page-ui';
import { bringPicture, findPicture, Found } from './product-finder';
import { PageFacts, Product, readProduct } from './product-link';
import { ProductRow } from './product-row';
import { SafePage } from './safe-page';
import { GOOGLE_HOME, isGoogle, passFor, placeFor, sells, shortAddress } from './shop-browser';
import { ShopFrame } from './shop-frame';
import { SHOPS } from './shops';
import { C, T, themed } from './theme';

const COPY = 'Sayfadaki ürün görselinin üzerine basılı tut, Kopyala de. Sonra geri dönüp Yapıştır’a dokun.';
const ADD = 'Gardırobuma ekle';
const pathOf = (url: string) => { try { const { host, pathname } = new URL(url); return host + pathname; } catch { return url; } };
const siteOf = (url: string) => { try { return new URL(url).hostname; } catch { return ''; } };
const NOT_A_SHOP = 'Burası bir mağazaya benzemiyor. Buradaki tarayıcı yalnızca alışveriş sitelerini gösterir.';
/**
 * A browser for shops: the person walks around in them, or searches them through Google. On a product's page it finds the picture that shows the product alone and hands it over with what the page
 * says. `found` tells more about the picture; it is missing when the person picked one themselves.
 */
export function LinkPage({ start, action = ADD, onClose, onPick }: { start?: string; action?: string; onClose: () => void; onPick: (image: string, product: Product, found?: Found) => void }) {
  const [address, setAddress] = useState(start ?? ''), [url, setUrl] = useState<string>(), [turn, setTurn] = useState(0), [loading, setLoading] = useState(!!start);
  const [read, setRead] = useState<{ place: string; product: Product }>(), [looked, setLooked] = useState(false), [choosing, setChoosing] = useState(false), [taking, setTaking] = useState(''), [notice, setNotice] = useState('');
  // Where the browser is, and the sites met so far that are no known shop: true once they turned out to sell something.
  const [place, setPlace] = useState({ url: '', back: false, forward: false }), [sites, setSites] = useState<Record<string, boolean>>({}), typing = useRef(false);
  const here = place.url || url || '', unknown = !!url && passFor(here) === 'check', hidden = unknown && !sites[siteOf(here)], google = isGoogle(here);
  const view = useRef<LinkHandle>(null), alive = useRef(true), product = hidden ? undefined : read?.product;
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  // Shops fill their page in after it has loaded: only when nothing has come for a while is there really no product.
  useEffect(() => { if (!url || loading || looked) return; const timer = setTimeout(() => setLooked(true), 6500); return () => clearTimeout(timer); }, [url, loading, looked]);
  useEffect(() => { if (start) go(start); }, []);
  function go(link: string) {
    const pass = passFor(link);
    Keyboard.dismiss(); setNotice('');
    if (typeof pass === 'object') { go(pass.to); return; }
    if (pass === 'closed') { setNotice('Bu site burada açılmıyor. Başka bir mağaza açabilir veya ürünün görselini kopyalayıp yapıştırabilirsin.'); return; }
    setRead(undefined); setLooked(false); setChoosing(false); setLoading(true); setAddress(shortAddress(link)); setPlace({ url: link, back: false, forward: false });
    // The same address again has to load again.
    if (link === url) setTurn(value => value + 1); else setUrl(link);
  }
  /** Every step the person takes inside the page. */
  function pass(link: string): boolean {
    const answer = passFor(link);
    // Google may take the limits out of an address on its way; asking for the same search again would never end.
    if (typeof answer === 'object' && answer.to === url) return true;
    if (answer === 'open' || answer === 'check') { setNotice(''); return true; }
    if (answer === 'closed') setNotice('Bu bağlantı burada açılmıyor.'); else setTimeout(() => go(answer.to), 0);
    return false;
  }
  function moved(link: string, back: boolean, forward: boolean) {
    // Google changes some pages without loading, so its searches are looked at here as well.
    const answer = passFor(link);
    if (typeof answer === 'object' && answer.to !== url) { go(answer.to); return; }
    setPlace(previous => { if (previous.url !== link) { setLooked(false); setChoosing(false); if (!typing.current) setAddress(shortAddress(link)); } return { url: link, back, forward }; });
  }
  function open() {
    const link = placeFor(address);
    if (link) go(link); else setNotice('Bir mağaza adı, aradığın ürün veya bir link yaz.');
  }
  function take(facts: PageFacts) {
    const site = siteOf(facts.url), check = passFor(facts.url) === 'check';
    if (check) { const shop = sells(facts); setSites(previous => previous[site] || previous[site] === shop ? previous : { ...previous, [site]: shop }); }
    const found = isGoogle(facts.url) ? undefined : readProduct(facts), place = pathOf(facts.url);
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
  const reading = !!url && (loading || !looked), refused = hidden && !reading, panel = taking ? <View style={s.row}><ActivityIndicator color={C.coral} /><View style={{ flex: 1 }}><Text style={p.lineTitle}>{taking}</Text><Text style={p.muted}>Ürünün tek başına göründüğü görseli seçiyorum.</Text></View></View>
    : product?.offers ? <><Text style={p.lineTitle}>Bu sayfada birden çok ürün var. Hangisi senin?</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>{product.offers.map(offer => <Pressable key={offer.link} accessibilityRole="button" accessibilityLabel={offer.name || 'Ürünü aç'} onPress={() => go(offer.link)} style={{ width: 92, gap: 4 }}><Image source={{ uri: offer.image }} resizeMode="cover" style={s.thumb} />{!!offer.name && <Text numberOfLines={2} style={s.small}>{offer.name}</Text>}</Pressable>)}</ScrollView></>
    : product ? <><ProductRow product={product} picture={product.images[0]} />
      <Big label={action} icon="add" onPress={() => { void add(); }} />
      {product.images.length > 1 && <Pressable accessibilityRole="button" accessibilityState={{ expanded: choosing }} onPress={() => setChoosing(value => !value)} style={s.more}><Text style={p.link}>{choosing ? 'Görselleri gizle' : 'Görseli kendim seçeyim'}</Text></Pressable>}
      {choosing && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>{product.images.map((image, index) => <Pressable key={image} accessibilityRole="button" accessibilityLabel={`${index + 1}. görseli kullan`} onPress={() => { void add(image); }}><Image source={{ uri: image }} resizeMode="contain" style={s.thumb} /></Pressable>)}</ScrollView>}</>
    : refused ? <Text style={p.muted}>Bir mağaza seçebilir veya ürünün görselini kopyalayıp yapıştırabilirsin.</Text>
    : notice ? null : <Text style={p.muted}>{google ? 'Aradığın ürünü yaz, sonuçlardan mağazasına geç.' : `Gez, beğendiğin ürünü aç. “${action}” burada çıkar.`}</Text>;
  return <Modal visible animationType="slide" onRequestClose={onClose}><SafePage>
    <View style={s.top}><RoundButton icon="chevron-back" label="Geri dön" onPress={onClose} /><View style={s.address}><Ionicons name="search-outline" size={18} color={C.muted} /><TextInput accessibilityLabel="Mağaza, ürün veya link" value={address} onChangeText={setAddress} onFocus={() => { typing.current = true; }} onBlur={() => { typing.current = false; }} onSubmitEditing={open} placeholder="Mağaza, ürün veya link" placeholderTextColor={C.muted} autoCapitalize="none" autoCorrect={false} keyboardType="web-search" returnKeyType="go" selectTextOnFocus style={s.input} /></View><RoundButton filled icon="arrow-forward" label="Git" onPress={open} /></View>
    {url ? <>
      <View style={s.bar}>
        <Step icon="chevron-back" label="Önceki sayfa" off={!place.back} onPress={() => view.current?.back()} /><Step icon="chevron-forward" label="Sonraki sayfa" off={!place.forward} onPress={() => view.current?.forward()} />
        <View style={{ flex: 1 }} /><Step icon="logo-google" label="Google’da ara" text="Google" onPress={() => go(GOOGLE_HOME)} /><Step icon="storefront-outline" label="Mağazalar" text="Mağazalar" onPress={() => { setUrl(undefined); setAddress(''); setNotice(''); setRead(undefined); }} />
      </View>
      <ShopFrame loading={loading} guide={product && !product.offers && !taking && !choosing ? action === ADD ? 'Ürün bu. Dolabına buradan ekleyebilirsin; en temiz fotoğrafı ben bulurum.' : undefined : undefined}
        page={<View style={{ flex: 1 }}><LinkView ref={view} key={turn} url={url} pass={pass} onPlace={moved} onLoading={setLoading} onFail={() => { setLoading(false); setLooked(true); setNotice('Sayfa açılamadı. Adresi ve internetini kontrol et.'); }} onFacts={take} />
          {hidden && <View style={s.cover}>{refused ? <Ionicons name="storefront-outline" size={34} color={C.green} /> : <ActivityIndicator color={C.coral} />}<Text style={[p.muted, { textAlign: 'center' }]}>{refused ? NOT_A_SHOP : 'Bu siteyi tanımıyorum, mağaza mı diye bakıyorum…'}</Text></View>}</View>}
        panel={<>{panel}{!!notice && <Text style={[p.muted, { color: C.warningText }]}>{notice}</Text>}</>} />
    </> : <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.home}>
      <Text accessibilityRole="header" style={[T.title(26), { color: C.ink }]}>Nerede gezelim?</Text>
      <Text style={p.muted}>Bir mağaza seç ya da yukarıya aradığını yaz. Beğendiğin ürünü açınca “{action}” çıkar; adını, rengini, kumaşını ve en temiz fotoğrafını oradan alırım.</Text>
      {!!notice && <Text accessibilityLiveRegion="polite" style={[p.muted, { color: C.warningText }]}>{notice}</Text>}
      <Pressable accessibilityRole="button" onPress={() => go(GOOGLE_HOME)} style={({ pressed }) => [s.google, pressed && { opacity: .7 }]}><Ionicons name="logo-google" size={20} color={C.green} /><View style={{ flex: 1 }}><Text style={p.lineTitle}>Google’da ara</Text><Text style={p.muted}>Sonuçlar mağazalardan gelir</Text></View><Ionicons name="chevron-forward" size={18} color={C.muted} /></Pressable>
      <View style={s.shops}>{SHOPS.map(shop => <Pressable key={shop.name} accessibilityRole="button" accessibilityLabel={`${shop.name} mağazasını aç`} onPress={() => go(shop.url)} style={({ pressed }) => [s.shop, pressed && { opacity: .7 }]}><Text numberOfLines={2} style={s.shopName}>{shop.name}</Text></Pressable>)}</View>
    </ScrollView>}
  </SafePage></Modal>;
}
function Step({ icon, label, text, off = false, onPress }: { icon: IconName; label: string; text?: string; off?: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: off }} disabled={off} onPress={onPress} style={[s.step, off && { opacity: .3 }]}><Ionicons name={icon} size={text ? 17 : 22} color={C.ink} />{!!text && <Text style={s.stepText}>{text}</Text>}</Pressable>;
}
const s = themed(() => StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingTop: 6, paddingBottom: 12, width: '100%', maxWidth: 700, alignSelf: 'center' },
  address: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46, paddingHorizontal: 14, borderRadius: 23, borderWidth: 1, borderColor: C.line, backgroundColor: C.panel }, input: { flex: 1, minWidth: 0, minHeight: 44, color: C.ink, fontSize: 16 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingBottom: 8, width: '100%', maxWidth: 700, alignSelf: 'center' }, step: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minWidth: 44, minHeight: 40, paddingHorizontal: 8 }, stepText: { color: C.ink, fontSize: 14, fontWeight: '600' },
  cover: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 34, backgroundColor: C.panel },
  home: { gap: 14, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 40, width: '100%', maxWidth: 700, alignSelf: 'center' }, google: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: T.r(20), borderWidth: 1, borderColor: C.line, backgroundColor: C.panel },
  shops: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, shop: { flexGrow: 1, flexBasis: '30%', minHeight: 62, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, borderRadius: T.r(18), borderWidth: 1, borderColor: C.line, backgroundColor: C.panel }, shopName: { color: C.ink, fontSize: 15, fontWeight: '600', textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }, more: { minHeight: 32, alignItems: 'center', justifyContent: 'center' },
  thumb: { width: 84, height: 108, borderRadius: T.r(12), borderWidth: 1, borderColor: C.line, backgroundColor: '#FFFFFF' }, small: { color: C.ink, fontSize: 12, lineHeight: 16 },
}));
